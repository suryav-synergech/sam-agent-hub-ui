import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { SubmissionDetail, SubmissionItem, SubmissionService } from '../../core/services/submission.service';

type Scalar = 'string' | 'number' | 'boolean' | 'null';
interface Field { label: string; value: string; type: Scalar; }
interface ObjNode { label: string; fields: Field[]; children: ObjNode[]; }

@Component({
  selector: 'app-submissions',
  imports: [DatePipe, NgTemplateOutlet],
  template: `
    <div class="layout">
      <aside class="side" aria-label="Submissions">
        <div class="side-head">
          <h2>Submissions</h2>
          <button class="btn btn-sm" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
        </div>
        <input type="search" placeholder="Search submissions" [value]="query()" (input)="query.set($any($event.target).value)" />
        @if (listError()) {
          <div class="notice error" role="alert">{{ listError() }}</div>
        } @else if (loading()) {
          <p class="muted">Loading submissions...</p>
        } @else {
          <ul>
            @for (s of filtered(); track s.id) {
              <li>
                <button type="button" class="item" [class.active]="s.id === selectedId()" (click)="select(s)"
                        [attr.aria-current]="s.id === selectedId() ? 'true' : null">
                  <strong>{{ title(s.name) }}</strong>
                  <span>{{ s.lastModified | date: 'd MMM y, HH:mm' }} &middot; {{ size(s.size) }}</span>
                </button>
              </li>
            } @empty {
              <li class="muted pad">No submissions found.</li>
            }
          </ul>
        }
      </aside>

      <section class="detail" aria-live="polite">
        @if (!selectedId()) {
          <div class="panel empty"><strong>Select a submission</strong> Pick one from the list to view its details.</div>
        } @else if (detailError()) {
          <div class="notice error" role="alert">{{ detailError() }}</div>
        } @else if (detailLoading()) {
          <p class="muted">Loading submission...</p>
        } @else if (detail(); as d) {
          <header class="d-head">
            <h2>{{ title(selectedName()) }}</h2>
            <div class="tabs" role="tablist">
              <button type="button" role="tab" [attr.aria-selected]="view() === 'formatted'" [class.on]="view() === 'formatted'" (click)="view.set('formatted')">Formatted</button>
              <button type="button" role="tab" [attr.aria-selected]="view() === 'json'" [class.on]="view() === 'json'" (click)="view.set('json')">JSON</button>
            </div>
          </header>
          @if (!d.valid) { <div class="notice error">This file is not valid JSON; showing raw text.</div> }
          @if (view() === 'formatted' && d.valid) {
            <div class="panel doc">
              <ng-container *ngTemplateOutlet="obj; context: { $implicit: tree() }" />
            </div>
          } @else {
            <pre class="raw panel" tabindex="0">{{ pretty() }}</pre>
          }
        }
      </section>
    </div>

    <ng-template #obj let-o>
      @for (f of o.fields; track $index) {
        <div class="kv">
          <span class="k">{{ f.label }}</span>
          @if (f.type === 'null') {
            <span class="v null">&mdash;</span>
          } @else if (f.type === 'boolean') {
            <span class="v" [class.yes]="f.value === 'true'" [class.no]="f.value !== 'true'">{{ f.value === 'true' ? 'Yes' : 'No' }}</span>
          } @else {
            <span class="v" [class.number]="f.type === 'number'">{{ f.value }}</span>
          }
        </div>
      }
      @for (c of o.children; track $index) {
        <div class="group">
          <div class="group-title">{{ c.label }}</div>
          <div class="group-body">
            <ng-container *ngTemplateOutlet="obj; context: { $implicit: c }" />
          </div>
        </div>
      }
    </ng-template>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 20rem minmax(0, 1fr); gap: var(--space-4); align-items: start; }
    .side { position: sticky; top: 1rem; display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-3);
            background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 14px;
            max-height: calc(100vh - 2rem); }
    .side-head { display: flex; justify-content: space-between; align-items: center; }
    h2 { margin: 0; font-size: 1.15rem; }
    ul { list-style: none; margin: 0; padding: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
    .item { width: 100%; text-align: left; display: flex; flex-direction: column; gap: 2px; padding: .6rem .75rem; cursor: pointer;
            background: transparent; border: 1px solid transparent; border-left: 4px solid transparent; border-radius: 8px; color: var(--color-text); }
    .item strong { overflow-wrap: anywhere; font-size: .95rem; }
    .item span { color: var(--color-muted); font-size: .8rem; }
    .item:hover { background: var(--color-bg); }
    .item.active { background: var(--color-primary-soft); border-left-color: var(--color-accent); }
    .pad { padding: .75rem; }
    .d-head { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); margin-bottom: var(--space-3); flex-wrap: wrap; }
    .tabs { display: inline-flex; border: 1px solid var(--color-border); border-radius: 8px; overflow: hidden; }
    .tabs button { padding: .35rem .9rem; border: 0; background: var(--color-surface); color: var(--color-text); cursor: pointer; }
    .tabs button.on { background: var(--color-primary-soft); font-weight: 600; }

    .doc { padding: var(--space-3) var(--space-4); font-size: 1rem; line-height: 1.5; }
    .kv { display: grid; grid-template-columns: minmax(9rem, 14rem) minmax(0, 1fr); gap: var(--space-3); padding: .45rem .6rem; border-radius: 6px; }
    .kv:nth-child(even) { background: var(--color-bg); }
    .kv:hover { background: var(--color-primary-soft); }
    .k { color: var(--color-muted); font-weight: 600; overflow-wrap: anywhere; }
    .k::after { content: ':'; }
    .v { font-weight: 500; overflow-wrap: anywhere; white-space: pre-wrap; }
    .v.number { font-variant-numeric: tabular-nums; }
    .v.null { color: var(--color-muted); font-weight: 400; }
    .v.yes { color: #1f6b2a; } .v.no { color: #8a1f1f; }
    .group { margin-top: var(--space-3); }
    .group-title { padding: .35rem .6rem; font-weight: 700; color: var(--color-primary-dark); background: var(--color-primary-soft);
                   border-left: 4px solid var(--color-accent); border-radius: 4px; }
    .group-body { margin-left: var(--space-3); padding-left: var(--space-2); border-left: 1px solid var(--color-border); }
    .raw { margin: 0; padding: var(--space-4); overflow: auto; font: .9rem/1.55 ui-monospace, 'Cascadia Code', Consolas, monospace; white-space: pre-wrap; }
    @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } .side { position: static; max-height: 20rem; } }
  `,
})
export class Submissions {
  private readonly api = inject(SubmissionService);

  protected readonly items = signal<SubmissionItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly listError = signal('');
  protected readonly query = signal('');
  protected readonly selectedId = signal('');
  protected readonly detail = signal<SubmissionDetail | null>(null);
  protected readonly detailLoading = signal(false);
  protected readonly detailError = signal('');
  protected readonly view = signal<'formatted' | 'json'>('formatted');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? this.items().filter((i) => this.title(i.name).toLowerCase().includes(q)) : this.items();
  });
  protected readonly selectedName = computed(() => this.items().find((i) => i.id === this.selectedId())?.name ?? this.selectedId());
  protected readonly pretty = computed(() => {
    const d = this.detail();
    return !d ? '' : d.valid ? JSON.stringify(d.content, null, 2) : String(d.content);
  });
  protected readonly tree = computed<ObjNode>(() => {
    const d = this.detail();
    return d?.valid ? toObj('', d.content) : { label: '', fields: [], children: [] };
  });

  constructor() { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.listError.set('');
    this.api.list().subscribe({
      next: (items) => { this.items.set(items); this.loading.set(false); },
      error: (e) => { this.listError.set(message(e, 'Submissions could not be loaded.')); this.loading.set(false); },
    });
  }

  protected select(s: SubmissionItem): void {
    this.selectedId.set(s.id);
    this.detail.set(null);
    this.detailError.set('');
    this.detailLoading.set(true);
    this.api.get(s.id).subscribe({
      next: (d) => { if (this.selectedId() === s.id) { this.detail.set(d); this.detailLoading.set(false); } },
      error: (e) => { if (this.selectedId() === s.id) { this.detailError.set(message(e, 'Submission could not be loaded.')); this.detailLoading.set(false); } },
    });
  }

  /** Display name: the blob name without its .json extension. */
  protected title(name: string): string {
    return name.replace(/\.json$/i, '');
  }

  protected size(n: number): string {
    return n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
  }
}

function message(e: unknown, fallback: string): string {
  const detail = e instanceof HttpErrorResponse ? e.error?.detail : null;
  return typeof detail === 'string' ? detail : fallback;
}

/** "irdaiLicense" -> "Irdai License", "sum_insured" -> "Sum Insured". */
function prettyKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';
const isScalar = (v: unknown) => !isObj(v);

function scalar(label: string, v: unknown): Field {
  const type: Scalar = v === null || v === undefined ? 'null' : typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string';
  return { label, value: type === 'null' ? '' : String(v), type };
}

function toObj(label: string, v: unknown): ObjNode {
  const node: ObjNode = { label, fields: [], children: [] };
  if (!isObj(v)) { node.fields.push(scalar('Value', v)); return node; }
  for (const [k, x] of Object.entries(v)) {
    if (isScalar(x)) node.fields.push(scalar(Array.isArray(v) ? `Item ${Number(k) + 1}` : prettyKey(k), x));
    else node.children.push(toObj(Array.isArray(v) ? `Item ${Number(k) + 1}` : prettyKey(k), x));
  }
  return node;
}

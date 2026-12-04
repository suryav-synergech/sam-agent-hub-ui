import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleBar } from '../../layout/title-bar/title-bar';
import { Program } from '../../core/models/program.model';
import { ProgramService } from '../../core/services/program.service';
import { SubmissionDetail, SubmissionItem, SubmissionService } from '../../core/services/submission.service';

type Scalar = 'string' | 'number' | 'boolean' | 'null';
interface Field { label: string; value: string; type: Scalar; }

@Component({
  selector: 'app-submissions',
  imports: [DatePipe, RouterLink, TitleBar],
  template: `
    <app-title-bar />
    <div class="page">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><a routerLink="/submission">Agent Hub</a></li>
        <li><a routerLink="/submission">Submission</a></li>
        <li aria-current="page">{{ program()?.name ?? 'Program' }}</li>
      </ol>
    </nav>
    <div class="page-head">
      <h2 class="page-title">{{ program()?.name ?? 'Program' }}</h2>
      <input #picker type="file" class="sr-only" accept=".json,application/json" tabindex="-1"
             (change)="onFile($any($event.target))" />
      <button class="upload" type="button" (click)="picker.click()" [disabled]="uploading()">
        <svg class="up-ico" viewBox="0 0 48 48" aria-hidden="true">
          <path class="cloud" d="M14 34a8 8 0 0 1-1-15.9A11 11 0 0 1 34.4 16 9 9 0 0 1 35 34z" />
          <g class="arrow"><path d="M24 40V22" /><path d="M17 28l7-7 7 7" /></g>
        </svg>
        <span>{{ uploading() ? 'Uploading...' : 'Upload JSON' }}</span>
      </button>
    </div>
    @if (uploadMsg()) {
      <div class="notice" [class.error]="uploadFailed()" [class.ok-note]="!uploadFailed()" [attr.role]="uploadFailed() ? 'alert' : 'status'">{{ uploadMsg() }}</div>
    }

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
              @for (f of rows(); track $index) {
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
            </div>
          } @else {
            <pre class="raw panel" tabindex="0">{{ pretty() }}</pre>
          }
        }
      </section>
    </div>
    </div>

  `,
  styles: `
    .page { max-width: 96rem; margin: 0 auto; padding: 1.5rem; }
    .crumbs { margin-bottom: var(--space-2); font-size: .9rem; }
    .crumbs ol { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem; margin: 0; padding: 0; list-style: none; }
    .crumbs li + li::before { content: '/'; margin-right: .25rem; color: var(--color-muted); }
    .crumbs a { text-decoration: none; }
    .crumbs a:hover { text-decoration: underline; }
    .crumbs li[aria-current] { color: var(--color-muted); }
    .page-head { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); flex-wrap: wrap; margin-bottom: var(--space-4); }
    .page-title { margin: 0; font-size: 1.5rem; color: var(--color-primary-dark); }
    .upload { display: inline-flex; align-items: center; gap: .6rem; padding: .55rem 1.1rem .55rem .8rem; cursor: pointer; font-weight: 600;
              color: #fff; background: var(--color-primary); border: 0; border-radius: 999px;
              transition: transform .2s ease, box-shadow .2s ease, background-color .2s ease; }
    .upload:hover:not(:disabled) { transform: translateY(-2px); box-shadow: var(--shadow-hover); background: var(--color-primary-dark); }
    .upload:disabled { opacity: .7; cursor: progress; }
    .up-ico { width: 1.9rem; height: 1.9rem; overflow: visible; fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    .up-ico .cloud { fill: rgb(255 255 255 / .18); }
    .up-ico .arrow { animation: float-up 1.6s ease-in-out infinite; }
    .upload:hover .arrow, .upload:disabled .arrow { animation-duration: .7s; }
    @keyframes float-up { 0%, 100% { transform: translateY(2px); opacity: .6; } 50% { transform: translateY(-4px); opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .up-ico .arrow { animation: none; } }
    .ok-note { background: #e3f3e3; color: #1f6b2a; border: 1px solid #bfe0bf; margin-bottom: var(--space-3); }
    .notice.error { margin-bottom: var(--space-3); }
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
    .raw { margin: 0; padding: var(--space-4); overflow: auto; font: .9rem/1.55 ui-monospace, 'Cascadia Code', Consolas, monospace; white-space: pre-wrap; }
    @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } .side { position: static; max-height: 20rem; } }
  `,
})
export class Submissions {
  /** Program id from the route (:id), bound by withComponentInputBinding. */
  readonly id = input.required<string>();

  private readonly api = inject(SubmissionService);
  private readonly programs = inject(ProgramService);

  protected readonly program = signal<Program | null>(null);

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
  /** Every leaf value as one flat key/value row; nested keys are joined with a separator. */
  protected readonly rows = computed<Field[]>(() => {
    const d = this.detail();
    return d?.valid ? flatten(d.content, [], []) : [];
  });

  constructor() {
    this.load();
    // Program name for the breadcrumb and heading; the page still works if this fails.
    effect(() => {
      this.programs.get(this.id()).subscribe({ next: (p) => this.program.set(p), error: () => this.program.set(null) });
    });
  }

  protected readonly uploading = signal(false);
  protected readonly uploadMsg = signal('');
  protected readonly uploadFailed = signal(false);

  /** Validates the chosen file (JSON only), uploads it, then refreshes the list and opens it. */
  protected async onFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = ''; // allow choosing the same file again
    if (!file) return;

    const fail = (msg: string) => { this.uploadFailed.set(true); this.uploadMsg.set(msg); };
    this.uploadMsg.set('');
    if (!/\.json$/i.test(file.name)) return fail('Only .json files can be uploaded.');
    if (file.size > 5 * 1024 * 1024) return fail('File is larger than 5 MB.');
    try {
      JSON.parse((await file.text()).replace(/^﻿/, ''));
    } catch {
      return fail(`"${file.name}" is not valid JSON.`);
    }

    this.uploading.set(true);
    this.api.upload(file, this.id()).subscribe({
      next: (item) => {
        this.uploading.set(false);
        this.uploadFailed.set(false);
        this.uploadMsg.set(`Uploaded ${this.title(item.name)}.`);
        this.api.list().subscribe((items) => {
          this.items.set(items);
          const added = items.find((i) => i.id === item.id);
          if (added) this.select(added);
        });
      },
      error: (e) => {
        this.uploading.set(false);
        fail(message(e, 'Upload failed. Please try again.'));
      },
    });
  }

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

function flatten(v: unknown, path: string[], out: Field[]): Field[] {
  if (isScalar(v)) {
    out.push(scalar(path.join(' › ') || 'Value', v));
  } else if (Object.keys(v as object).length === 0) {
    out.push(scalar(path.join(' › '), null));
  } else {
    const isArr = Array.isArray(v);
    for (const [k, x] of Object.entries(v as object)) {
      flatten(x, [...path, isArr ? `Item ${Number(k) + 1}` : prettyKey(k)], out);
    }
  }
  return out;
}

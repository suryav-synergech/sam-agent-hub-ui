import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleBar } from '../../layout/title-bar/title-bar';
import { AgentFile, Program, SKILL_KINDS, SkillFile, SkillKind } from '../../core/models/program.model';
import { HasUnsavedChanges } from '../../core/guards/unsaved-changes.guard';
import { ProgramService } from '../../core/services/program.service';
import { MarkdownPreview } from '../../shared/components/markdown-preview/markdown-preview';

@Component({
  selector: 'app-program-detail',
  imports: [RouterLink, MarkdownPreview, TitleBar],
  template: `
    <app-title-bar />
    <div class="page">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><a routerLink="/skills">Agent Hub</a></li>
        <li><a routerLink="/skills">Skills</a></li>
        <li><a [routerLink]="['/skills', id(), 'match']">{{ program()?.name ?? 'Program' }}</a></li>
        <li aria-current="page">{{ kindLabel() }}</li>
      </ol>
    </nav>
    <h2 class="title">{{ program()?.name ?? 'Program' }}</h2>

    <div class="layout">
      <nav class="side" aria-label="Skill type">
        @for (k of kinds; track k.key) {
          <a class="side-btn" [routerLink]="['/skills', id(), k.key]" [class.active]="k.key === kind()"
             [attr.aria-current]="k.key === kind() ? 'page' : null">
            <strong>{{ k.label }}</strong>
            <span>{{ k.hint }}</span>
          </a>
        }
        <a class="side-btn" [routerLink]="['/skills', id(), 'agent']" [class.active]="isAgent()"
           [attr.aria-current]="isAgent() ? 'page' : null">
          <strong class="agent-title">
            <svg class="agent-ico" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="8" width="14" height="11" rx="3" />
              <path d="M12 8V4" /><circle class="antenna" cx="12" cy="3.5" r="1.4" />
              <circle class="eye" cx="9.5" cy="13" r="1.2" /><circle class="eye" cx="14.5" cy="13" r="1.2" />
            </svg>
            Agent
          </strong>
          <span>The agent definition (.yaml) for this program</span>
        </a>
      </nav>

      @if (isAgent()) {
      <section class="work" aria-label="Agent file">
        <div class="bar">
          <span class="file">{{ agent()?.fileName ?? '...' }}</span>
          <span class="pill ro">Read only</span>
          <span class="spacer"></span>
          <button class="btn" type="button" (click)="copyAgent()" [disabled]="!agent()">{{ copied() ? 'Copied' : 'Copy' }}</button>
        </div>
        @if (agentError()) {
          <div class="notice error" role="alert">{{ agentError() }}</div>
        } @else if (agentLoading()) {
          <p class="muted" aria-live="polite">Loading agent file...</p>
        } @else if (agent(); as a) {
          <div class="pane yaml">
            <pre class="raw" tabindex="0"><code>@for (l of agentLines(); track $index) {<span class="ln">{{ $index + 1 }}</span>{{ l }}
}</code></pre>
          </div>
        }
      </section>
      } @else {
      <section class="work" aria-label="Skill file">
        <div class="bar">
          <span class="file">{{ file()?.fileName ?? '...' }}</span>
          @if (dirty()) { <span class="pill">Unsaved changes</span> }
          @if (saved()) {
            <span class="ok" role="status">Saved@if (file()?.commit) { and committed ({{ file()!.commit }}) }</span>
          }
          <span class="spacer"></span>
          @if (editing()) {
            <button class="btn" type="button" (click)="cancel()">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="saving() || !dirty()">
              {{ saving() ? 'Saving...' : 'Save' }}
            </button>
          } @else {
            <button class="btn btn-primary" type="button" (click)="edit()" [disabled]="!file()">Edit</button>
          }
        </div>

        @if (error()) {
          <div class="notice error" role="alert">
            {{ error() }}
            @if (problems().length) {
              <ul class="problems">
                @for (p of problems(); track p) { <li>{{ p }}</li> }
              </ul>
            }
            @if (conflict()) {
              <div class="conflict-actions">
                <button class="btn btn-sm" type="button" (click)="loadLatest()">Discard my changes and load the latest</button>
                <small>Copy your text first if you want to keep it.</small>
              </div>
            }
          </div>
        }

        @if (loading()) {
          <p class="muted" aria-live="polite">Loading skill file...</p>
        } @else if (file()) {
          <div class="split">
            <div class="pane">
              <h3>
                <svg class="ico md-logo" viewBox="0 0 208 128" aria-hidden="true">
                  <rect x="6" y="6" width="196" height="116" rx="16" fill="none" stroke="currentColor" stroke-width="12" />
                  <path fill="currentColor" d="M30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0-30-33h20V30h20v35h20z" />
                </svg>
                Markdown
              </h3>
              @if (editing()) {
                <textarea class="editor" spellcheck="false" aria-label="Edit markdown" [value]="draft()"
                          (input)="draft.set($any($event.target).value)"></textarea>
              } @else {
                <pre class="raw" tabindex="0">{{ file()!.content }}</pre>
              }
            </div>
            <div class="pane">
              <h3>
                <svg class="ico preview-logo" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
                     stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
                  <circle class="pupil" cx="12" cy="12" r="3" />
                </svg>
                Preview
              </h3>
              <div class="preview"><app-markdown-preview [source]="editing() ? draft() : file()!.content" /></div>
            </div>
          </div>
        }
      </section>
      }
    </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .page { max-width: 96rem; margin: 0 auto; padding: 1.5rem; }
    .crumbs { margin-bottom: var(--space-2); font-size: .9rem; }
    .crumbs ol { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem; margin: 0; padding: 0; list-style: none; }
    .crumbs li + li::before { content: '/'; margin-right: .25rem; color: var(--color-muted); }
    .crumbs a { text-decoration: none; }
    .crumbs a:hover { text-decoration: underline; }
    .crumbs li[aria-current] { color: var(--color-muted); }
    .title { margin: 0 0 var(--space-4); font-size: 1.5rem; color: var(--color-primary-dark); }
    .layout { display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: var(--space-5); align-items: start; }
    .side { display: flex; flex-direction: column; gap: var(--space-2); position: sticky; top: var(--space-4); }
    .side-btn { display: flex; flex-direction: column; gap: 2px; padding: .75rem .9rem; text-decoration: none; color: var(--color-text);
                background: var(--color-surface); border: 1px solid var(--color-border); border-left: 4px solid transparent;
                border-radius: var(--radius); transition: background-color .15s ease, border-color .15s ease; }
    .side-btn span { font-size: .8rem; color: var(--color-muted); }
    .side-btn:hover { border-color: var(--color-accent); }
    .side-btn.active { background: var(--color-primary-soft); border-left-color: var(--color-accent); }

    .agent-title { display: inline-flex; align-items: center; gap: .45rem; }
    .agent-ico { width: 1.2rem; height: 1.2rem; fill: none; stroke: var(--color-accent); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; overflow: visible; }
    .agent-ico .antenna { fill: var(--color-accent); animation: blink 1.8s ease-in-out infinite; }
    .agent-ico .eye { fill: var(--color-accent); transform-origin: center; transform-box: fill-box; animation: eyes 3.2s ease-in-out infinite; }
    @keyframes blink { 50% { opacity: .25; } }
    @keyframes eyes { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    @media (prefers-reduced-motion: reduce) { .agent-ico * { animation: none; } }
    .pill.ro { background: var(--color-primary-soft); color: var(--color-muted); }
    .yaml .raw { height: 70vh; white-space: pre; overflow-wrap: normal; }
    .ln { display: inline-block; min-width: 2.6rem; margin-right: .9rem; padding-right: .5rem; text-align: right; user-select: none;
          color: var(--color-muted); border-right: 1px solid var(--color-border); }

    .work { min-width: 0; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin-bottom: var(--space-3); }
    .file { font-family: var(--font-mono); font-size: .85rem; color: var(--color-muted); overflow-wrap: anywhere; }
    .spacer { flex: 1; }
    .problems { margin: .4rem 0 0; padding-left: 1.2rem; }
    .conflict-actions { display: flex; align-items: center; gap: var(--space-3); margin-top: .6rem; }
    .ok { color: var(--color-success); font-weight: 600; font-size: .9rem; }

    .split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
    .pane { min-width: 0; display: flex; flex-direction: column; background: var(--color-surface);
            border: 1px solid var(--color-border); border-radius: var(--radius); overflow: hidden; }
    .pane h3 { display: flex; align-items: center; gap: .5rem; margin: 0; padding: .55rem .9rem; font-size: .8rem; letter-spacing: .06em; text-transform: uppercase;
               color: var(--color-muted); background: var(--color-primary-soft); }
    .ico { height: 1.1rem; width: auto; flex: none; color: var(--color-primary); }
    .md-logo { width: 1.7rem; }
    .preview-logo { width: 1.2rem; }
    .preview-logo .pupil { transform-origin: 12px 12px; animation: look 3s ease-in-out infinite; }
    @keyframes look { 0%, 100% { transform: scale(1); } 50% { transform: scale(.6); } }
    .raw, .editor, .preview { height: 70vh; margin: 0; padding: .9rem 1rem; overflow: auto; }
    .raw, .editor { font-family: var(--font-mono); font-size: .82rem; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
    .editor { width: 100%; border: 0; border-radius: 0; resize: none; background: var(--color-surface); color: var(--color-text); }
    .editor:focus-visible { outline-offset: -3px; }

    @media (max-width: 900px) {
      .layout { grid-template-columns: 1fr; }
      .side { position: static; flex-direction: row; }
      .side-btn { flex: 1; }
      .split { grid-template-columns: 1fr; }
      .raw, .editor, .preview { height: 50vh; }
    }
  `,
})
export class ProgramDetail implements HasUnsavedChanges {
  /** Route params, bound by withComponentInputBinding. */
  readonly id = input.required<string>();
  readonly kindParam = input<string>('match', { alias: 'kind' });

  private readonly svc = inject(ProgramService);

  protected readonly kinds = (Object.keys(SKILL_KINDS) as SkillKind[]).map((key) => ({ key, ...SKILL_KINDS[key] }));
  protected readonly isAgent = computed(() => this.kindParam() === 'agent');
  protected readonly kindLabel = computed(() => (this.isAgent() ? 'Agent' : SKILL_KINDS[this.kind()]?.label ?? ''));
  protected readonly kind = computed<SkillKind>(() => (this.kindParam() === 'score' ? 'score' : 'match'));

  protected readonly program = signal<Program | null>(null);
  protected readonly agent = signal<AgentFile | null>(null);
  protected readonly agentLoading = signal(false);
  protected readonly agentError = signal('');
  protected readonly copied = signal(false);
  protected readonly agentLines = computed(() => (this.agent()?.content ?? '').replace(/\n$/, '').split('\n'));
  protected readonly file = signal<SkillFile | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  /** Specific things the API says are wrong with the file (shown as a list). */
  protected readonly problems = signal<string[]>([]);
  /** True when the file was changed by someone else after this editor loaded it. */
  protected readonly conflict = signal(false);
  protected readonly editing = signal(false);
  protected readonly draft = signal('');
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);

  protected readonly dirty = computed(() => this.editing() && this.draft() !== this.file()?.content);

  hasUnsavedChanges(): boolean {
    return this.dirty();
  }

  /** Browser tab close / refresh while an edit is unsaved. */
  @HostListener('window:beforeunload', ['$event'])
  protected onBeforeUnload(e: BeforeUnloadEvent): void {
    if (this.dirty()) e.preventDefault();
  }

  constructor() {
    effect(() => {
      const id = this.id();
      this.svc.get(id).subscribe({
        next: (p) => this.program.set(p),
        error: () => this.program.set(null),
      });
    });

    effect(() => {
      const id = this.id();
      const kind = this.kind();
      if (this.isAgent()) return; // the agent tab has its own loader below
      this.editing.set(false);
      this.saved.set(false);
      this.clearErrors();
      this.loading.set(true);
      this.file.set(null);
      this.svc.getSkill(id, kind).subscribe({
        next: (f) => {
          this.file.set(f);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('The skill file could not be loaded. Please try again.');
          this.loading.set(false);
        },
      });
    });

    effect(() => {
      const id = this.id();
      if (!this.isAgent()) return;
      this.agent.set(null);
      this.agentError.set('');
      this.agentLoading.set(true);
      this.svc.getAgent(id).subscribe({
        next: (a) => { this.agent.set(a); this.agentLoading.set(false); },
        error: (e: HttpErrorResponse) => {
          this.agentError.set(e.status === 404 ? 'No agent file has been deployed for this program yet.' : 'The agent file could not be loaded. Please try again.');
          this.agentLoading.set(false);
        },
      });
    });
  }

  protected copyAgent(): void {
    const text = this.agent()?.content;
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    }).catch(() => undefined);
  }

  protected edit(): void {
    this.draft.set(this.file()?.content ?? '');
    this.saved.set(false);
    this.editing.set(true);
  }

  protected cancel(): void {
    this.editing.set(false);
  }

  protected save(): void {
    const base = this.file();
    if (!base) return;
    this.saving.set(true);
    this.clearErrors();
    this.svc.saveSkill(this.id(), this.kind(), this.draft(), base.etag).subscribe({
      next: (f) => {
        this.file.set(f);
        this.editing.set(false);
        this.saving.set(false);
        this.saved.set(true);
      },
      error: (e: HttpErrorResponse) => {
        this.showSaveError(e);
        this.saving.set(false);
      },
    });
  }

  /** Throws away the draft and reloads the file as it is now (after a conflict). */
  protected loadLatest(): void {
    this.clearErrors();
    this.svc.getSkill(this.id(), this.kind()).subscribe({
      next: (f) => {
        this.file.set(f);
        this.editing.set(false);
      },
      error: () => this.error.set('The latest version could not be loaded. Please try again.'),
    });
  }

  private clearErrors(): void {
    this.error.set('');
    this.problems.set([]);
    this.conflict.set(false);
  }

  private showSaveError(e: HttpErrorResponse): void {
    const detail = e.error?.detail;
    switch (e.status) {
      case 409:
        this.conflict.set(true);
        this.error.set('Someone else changed this skill after you opened it, so your changes were not saved. They are still in the editor.');
        break;
      case 422:
        if (detail?.code === 'invalid' && Array.isArray(detail.errors)) {
          this.problems.set(detail.errors);
          this.error.set('This skill cannot be saved until the following is fixed:');
        } else {
          this.error.set('The skill file is not valid. Your changes are still in the editor.');
        }
        break;
      case 502:
        this.error.set(detail?.message ?? 'The change could not be committed to git, so it was not saved. Your changes are still in the editor.');
        break;
      case 401:
      case 403:
        this.error.set('You are not allowed to save changes (sign-in missing or expired). Your changes are still in the editor.');
        break;
      case 0:
        this.error.set('The server could not be reached. Check your connection and try again. Your changes are still in the editor.');
        break;
      default:
        this.error.set('Your changes could not be saved. They are still in the editor.');
    }
  }
}

import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleBar } from '../../layout/title-bar/title-bar';
import { Program, SKILL_KINDS, SkillFile, SkillKind } from '../../core/models/program.model';
import { ProgramService } from '../../core/services/program.service';
import { MarkdownPreview } from '../../shared/components/markdown-preview/markdown-preview';

@Component({
  selector: 'app-program-detail',
  imports: [RouterLink, MarkdownPreview, TitleBar],
  template: `
    <app-title-bar />
    <div class="page">
    <a class="back" routerLink="/skills">&larr; Back to Agent Hub</a>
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
      </nav>

      <section class="work" aria-label="Skill file">
        <div class="bar">
          <span class="file">{{ file()?.fileName ?? '...' }}</span>
          @if (dirty()) { <span class="pill">Unsaved changes</span> }
          @if (saved()) { <span class="ok" role="status">Saved</span> }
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

        @if (error()) { <div class="notice error" role="alert">{{ error() }}</div> }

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
    </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .page { max-width: 96rem; margin: 0 auto; padding: 1.5rem; }
    .back { display: inline-block; margin-bottom: var(--space-2); font-size: .9rem; text-decoration: none; }
    .back:hover { text-decoration: underline; }
    .title { margin: 0 0 var(--space-4); font-size: 1.5rem; color: var(--color-primary-dark); }
    .layout { display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: var(--space-5); align-items: start; }
    .side { display: flex; flex-direction: column; gap: var(--space-2); position: sticky; top: var(--space-4); }
    .side-btn { display: flex; flex-direction: column; gap: 2px; padding: .75rem .9rem; text-decoration: none; color: var(--color-text);
                background: var(--color-surface); border: 1px solid var(--color-border); border-left: 4px solid transparent;
                border-radius: var(--radius); transition: background-color .15s ease, border-color .15s ease; }
    .side-btn span { font-size: .8rem; color: var(--color-muted); }
    .side-btn:hover { border-color: var(--color-accent); }
    .side-btn.active { background: var(--color-primary-soft); border-left-color: var(--color-accent); }

    .work { min-width: 0; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin-bottom: var(--space-3); }
    .file { font-family: var(--font-mono); font-size: .85rem; color: var(--color-muted); overflow-wrap: anywhere; }
    .spacer { flex: 1; }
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
export class ProgramDetail {
  /** Route params, bound by withComponentInputBinding. */
  readonly id = input.required<string>();
  readonly kindParam = input<string>('match', { alias: 'kind' });

  private readonly svc = inject(ProgramService);

  protected readonly kinds = (Object.keys(SKILL_KINDS) as SkillKind[]).map((key) => ({ key, ...SKILL_KINDS[key] }));
  protected readonly kind = computed<SkillKind>(() => (this.kindParam() === 'score' ? 'score' : 'match'));

  protected readonly program = signal<Program | null>(null);
  protected readonly file = signal<SkillFile | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly editing = signal(false);
  protected readonly draft = signal('');
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);

  protected readonly dirty = computed(() => this.editing() && this.draft() !== this.file()?.content);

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
      this.editing.set(false);
      this.saved.set(false);
      this.error.set('');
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
    this.saving.set(true);
    this.error.set('');
    this.svc.saveSkill(this.id(), this.kind(), this.draft()).subscribe({
      next: (f) => {
        this.file.set(f);
        this.editing.set(false);
        this.saving.set(false);
        this.saved.set(true);
      },
      error: () => {
        this.error.set('Your changes could not be saved. They are still in the editor.');
        this.saving.set(false);
      },
    });
  }
}

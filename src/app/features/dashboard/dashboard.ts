import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FOLDERS, FolderKey } from '../../core/models/hub.model';
import { HubStore } from '../../core/services/hub.store';
import { PageHeader } from '../../shared/components/page-header/page-header';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, PageHeader],
  template: `
    <app-page-header title="Agent Hub" subtitle="Everything your agents work from, in five folders." />

    <nav class="folders" aria-label="Hub folders">
      @for (f of folders(); track f.path) {
        <a class="folder" [routerLink]="f.path">
          <span class="count">{{ f.count }}</span>
          <strong>{{ f.title }}</strong>
          <span class="muted">{{ f.hint }}</span>
        </a>
      }
    </nav>

    <section class="panel">
      <h2>Recently updated</h2>
      @for (i of recent(); track i.id) {
        <div class="row">
          <a [routerLink]="'/' + i.folder">{{ i.name }}</a>
          <span class="muted">{{ folderTitle(i.folder) }}, {{ i.group }}</span>
          <span class="muted">{{ i.updatedAt | date: 'd MMM y, HH:mm' }}</span>
        </div>
      } @empty {
        <p class="empty"><strong>Nothing here yet</strong> Add a guideline, agent or skill to see it listed.</p>
      }
    </section>
  `,
  styles: `
    .folders { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: var(--space-4); margin-bottom: var(--space-6); }
    .folder { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-4) var(--space-4) var(--space-5); text-decoration: none;
              color: var(--color-text); background: var(--color-surface); border: 1px solid var(--color-border);
              border-radius: var(--radius);
              transition: border-color .2s var(--ease-out), background-color .2s var(--ease-out), transform .2s var(--ease-out); }
    .folder:hover { background: var(--color-primary-soft); border-color: var(--color-primary); transform: translateY(-2px); }
    .count { font-size: 2.25rem; font-weight: 750; letter-spacing: -.03em; line-height: 1.1; color: var(--color-primary); }
    .folder strong { font-size: 1rem; margin-top: var(--space-2); }
    h2 { margin: 0; padding: 0.9rem 1.1rem; font-size: 1.05rem; color: var(--color-primary-dark); background: var(--color-bg); border-bottom: 1px solid var(--color-border); }
    .row { display: grid; grid-template-columns: 1.5fr 1.5fr 1fr; gap: var(--space-3); padding: 0.75rem 1.1rem; font-variant-numeric: tabular-nums; border-bottom: 1px solid var(--color-border); }
    .row:last-child { border-bottom: 0; }
    .empty { margin: 0; }
    @media (max-width: 640px) { .row { grid-template-columns: 1fr; gap: 0; } }
  `,
})
export class Dashboard {
  private readonly store = inject(HubStore);

  protected readonly folders = computed(() => {
    const items = this.store.items();
    const n = (k: FolderKey) => items.filter((i) => i.folder === k).length;
    return [
      { path: '/guidelines', title: 'Insurance provider guidelines', count: n('guidelines'), hint: 'Documents by provider' },
      { path: '/agents', title: 'Agents', count: n('agents'), hint: 'Agent definitions by type' },
      { path: '/skills', title: 'Skills', count: n('skills'), hint: 'Skills by type' },
      { path: '/analytics', title: 'Analytics', count: this.store.evaluations().length, hint: 'Hard and soft constraint results' },
      { path: '/key-values', title: 'Key-value data', count: this.store.pairs().length, hint: 'Uploaded pairs' },
    ];
  });

  protected readonly recent = computed(() =>
    [...this.store.items()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6),
  );

  protected folderTitle(k: FolderKey): string {
    return FOLDERS[k].title;
  }
}

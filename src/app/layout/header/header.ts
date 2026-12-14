import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header>
      <div class="inner">
        <nav class="tiles" aria-label="Hub sections">
          <a class="tile" routerLink="/skills" routerLinkActive="active">
            <span class="icon">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
                <path d="M19 16l.7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" />
              </svg>
            </span>
            <span class="label">
              <strong>Skills</strong>
              <span>Reusable abilities</span>
            </span>
          </a>

          <a class="tile" routerLink="/submission" routerLinkActive="active">
            <span class="icon">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 5h16v11H8l-4 4z" />
                <path d="M8.5 10l2 2 4-4" />
              </svg>
            </span>
            <span class="label">
              <strong>Submission</strong>
              <span>Agent submissions</span>
            </span>
          </a>
        </nav>
      </div>
    </header>
  `,
  styles: `
    header { background: var(--color-surface); border-bottom: 1px solid var(--color-border); }
    .inner { max-width: 96rem; margin: 0 auto; padding: 1rem 1.5rem; }

    .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-3); }
    .tile { display: flex; align-items: center; gap: var(--space-3); padding: .7rem var(--space-4); text-decoration: none;
            color: var(--color-text); background: var(--color-bg); border: 1px solid var(--color-border);
            border-radius: var(--radius);
            transition: border-color .2s var(--ease-out), background-color .2s var(--ease-out), box-shadow .2s var(--ease-out); }
    .tile:hover { border-color: var(--color-accent); box-shadow: var(--shadow-raised); }
    .tile.active { border-color: var(--color-primary); background: var(--color-primary-soft); }
    .icon { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; flex: none; border-radius: var(--radius-sm);
            background: var(--color-accent-soft); color: var(--color-primary);
            transition: background-color .2s var(--ease-out), color .2s var(--ease-out); }
    .icon svg { width: 1.35rem; height: 1.35rem; }
    .tile.active .icon { background: var(--color-primary); color: var(--color-on-primary); }
    .label { display: flex; flex-direction: column; min-width: 0; }
    .label strong { font-size: 1rem; letter-spacing: -.01em; }
    .label span { color: var(--color-muted); font-size: .85rem; }

    @media (max-width: 520px) { .tiles { grid-template-columns: 1fr; } }
  `,
})
export class Header {}

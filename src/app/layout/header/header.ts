import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { HubStore } from '../../core/services/hub.store';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header>
      <div class="inner">
        <h1>Agent Hub</h1>
        <nav class="tiles" aria-label="Hub sections">
          <a class="tile" routerLink="/skills" routerLinkActive="active">
            <svg class="logo skill-logo" viewBox="0 0 48 48" aria-hidden="true">
              <circle class="orbit" cx="24" cy="24" r="21" />
              <path class="spark main" d="M24 8 L28 20 L40 24 L28 28 L24 40 L20 28 L8 24 L20 20 Z" />
              <path class="spark mini" d="M38 8 L39.6 12.4 L44 14 L39.6 15.6 L38 20 L36.4 15.6 L32 14 L36.4 12.4 Z" />
            </svg>
            <span class="label">
              <strong>Skills</strong>
              <span>Reusable abilities</span>
            </span>
          </a>

          <a class="tile" routerLink="/agents" routerLinkActive="active">
            <svg class="logo claude-logo" viewBox="0 0 48 48" aria-hidden="true">
              <g class="rays">
                @for (a of rays; track a) {
                  <rect x="22" y="3" width="4" height="15" rx="2" [attr.transform]="'rotate(' + a + ' 24 24)'" />
                }
              </g>
            </svg>
            <span class="label">
              <strong>Agents</strong>
              <span>{{ agentCount() }} defined</span>
            </span>
          </a>
        </nav>
      </div>
    </header>
  `,
  styles: `
    header { background: var(--color-surface); border-bottom: 1px solid var(--color-border); }
    .inner { max-width: 96rem; margin: 0 auto; padding: 1.25rem 1.5rem 1.5rem; }
    h1 { margin: 0 0 1rem; font-size: 1.75rem; letter-spacing: -0.01em; color: var(--color-primary-dark); }

    .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
    .tile { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-4); text-decoration: none;
            color: var(--color-text); background: var(--color-bg); border: 1px solid var(--color-border);
            border-radius: 14px; transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
    .tile:hover { transform: translateY(-2px); border-color: var(--color-accent); box-shadow: 0 6px 18px rgb(31 30 29 / .08); }
    .tile.active { border-color: var(--color-accent); background: var(--color-primary-soft); box-shadow: inset 0 -3px 0 var(--color-accent); }
    .label { display: flex; flex-direction: column; min-width: 0; }
    .label strong { font-size: 1.15rem; }
    .label span { color: var(--color-muted); font-size: .85rem; }

    .logo { width: 3.25rem; height: 3.25rem; flex: none; overflow: visible; }

    /* Skill logo: twinkling sparkle inside a slowly turning dashed orbit */
    .skill-logo .orbit { fill: none; stroke: var(--color-accent); stroke-width: 1.5; stroke-dasharray: 3 5;
                         transform-origin: 24px 24px; animation: spin 14s linear infinite; }
    .skill-logo .spark { fill: var(--color-accent); }
    .skill-logo .main { transform-origin: 24px 24px; animation: pulse 2.6s ease-in-out infinite; }
    .skill-logo .mini { fill: var(--color-primary-dark); transform-origin: 38px 14px; animation: twinkle 2.6s ease-in-out infinite .6s; }

    /* Claude logo: starburst that turns slowly and breathes */
    .claude-logo { animation: breathe 3.2s ease-in-out infinite; }
    .claude-logo .rays { fill: #d97757; transform-origin: 24px 24px; animation: spin 18s linear infinite; }

    .tile:hover .main, .tile:hover .rays { animation-duration: 1.6s; }

    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes pulse { 50% { transform: scale(.82) rotate(12deg); } }
    @keyframes twinkle { 0%, 100% { transform: scale(.4); opacity: .3; } 50% { transform: scale(1); opacity: 1; } }
    @keyframes breathe { 50% { transform: scale(1.08); } }

    @media (max-width: 520px) { .tiles { grid-template-columns: 1fr; } }
  `,
})
export class Header {
  private readonly store = inject(HubStore);

  protected readonly rays = Array.from({ length: 12 }, (_, i) => i * 30);
  
  protected readonly agentCount = computed(() => this.store.items().filter((i) => i.folder === 'agents').length);
}

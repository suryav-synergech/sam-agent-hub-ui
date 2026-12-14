import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';

/** Standalone application title shown at the very top of every page. */
@Component({
  selector: 'app-title-bar',
  imports: [RouterLink],
  template: `
    <div class="bar">
      <div class="inner">
        <a class="brand" routerLink="/" aria-label="Agent Hub home">
          <svg class="mark" viewBox="0 0 48 48" aria-hidden="true">
            <rect class="tile" width="48" height="48" rx="12" />
            <path class="spokes" d="M24 24 24 10.5M24 24 12.3 30.8M24 24 35.7 30.8" />
            <circle class="node n1" cx="24" cy="10.5" r="3.6" />
            <circle class="node n2" cx="12.3" cy="30.8" r="3.6" />
            <circle class="node n3" cx="35.7" cy="30.8" r="3.6" />
            <circle class="core" cx="24" cy="24" r="6.4" />
            <circle class="eye" cx="24" cy="24" r="2.2" />
          </svg>
          <span class="word"><span class="agent">Agent</span><span class="hub">Hub</span></span>
        </a>
        <button class="mode" type="button" (click)="theme.toggle()" [attr.aria-pressed]="theme.theme() === 'dark'"
                [attr.aria-label]="theme.theme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'">
          @if (theme.theme() === 'dark') {
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
            Light
          } @else {
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
            Dark
          }
        </button>
      </div>
    </div>
  `,
  styles: `
    .bar { background: var(--color-banner); border-bottom: 1px solid rgb(255 255 255 / .08); }
    .inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; max-width: 96rem; margin: 0 auto; padding: .75rem 1.5rem; }
    .brand { display: flex; align-items: center; gap: .75rem; text-decoration: none; border-radius: .5rem; }
    .mark { width: 2.5rem; height: 2.5rem; flex: none; overflow: visible; }
    .tile { fill: #3a2c25; stroke: rgb(255 255 255 / .12); stroke-width: 1; }
    .spokes { fill: none; stroke: var(--color-accent); stroke-width: 2.4; stroke-linecap: round;
              stroke-dasharray: 14; stroke-dashoffset: 14; animation: draw .7s var(--ease-out) .15s forwards; }
    .node { fill: #f6ebe4; transform-box: fill-box; transform-origin: center; transform: scale(0); animation: pop .45s var(--ease-out) forwards; }
    .n1 { animation-delay: .5s; } .n2 { animation-delay: .6s; } .n3 { animation-delay: .7s; }
    .core { fill: var(--color-accent); transition: transform .3s var(--ease-out); transform-box: fill-box; transform-origin: center; }
    .eye { fill: #2b211c; }
    .brand:hover .core { transform: scale(1.12); }
    .word { font-size: 1.45rem; font-weight: 750; letter-spacing: -.025em; line-height: 1; color: var(--color-banner-text); }
    .hub { color: var(--color-accent); margin-left: .22em; }
    .brand:focus-visible, .mode:focus-visible { outline-color: var(--color-accent); }

    .mode { display: inline-flex; align-items: center; gap: .45rem; font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer;
            padding: .45rem .85rem; border-radius: 999px; color: var(--color-banner-text);
            background: rgb(255 255 255 / .06); border: 1px solid rgb(255 255 255 / .2);
            transition: background-color .15s var(--ease-out), border-color .15s var(--ease-out); }
    .mode:hover { background: rgb(255 255 255 / .14); border-color: rgb(255 255 255 / .35); }
    .mode svg { width: 1.1rem; height: 1.1rem; }

    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes pop { to { transform: scale(1); } }
    @media (prefers-reduced-motion: reduce) {
      .spokes { stroke-dashoffset: 0; } .node { transform: scale(1); }
    }
  `,
})
export class TitleBar {
  protected readonly theme = inject(ThemeService);
}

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
          <span class="agent">Agent</span>
          <span class="hub">Hub</span>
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
    .bar { background: var(--color-banner); border-bottom: 4px solid var(--color-accent); }
    .inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; max-width: 96rem; margin: 0 auto; padding: .9rem 1.5rem; }
    .brand { display: flex; align-items: center; gap: .6rem; text-decoration: none; font-size: 2rem; font-weight: 800;
             letter-spacing: -.02em; line-height: 1.1; }
    .agent { color: var(--color-banner-text); }
    .hub { position: relative; overflow: hidden; padding: .05em .45em .1em; border-radius: .3em;
           background: var(--color-accent); color: var(--color-on-accent); animation: glow 3.5s ease-in-out infinite; }
    .hub::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .55) 50%, transparent 65%);
                  transform: translateX(-120%); animation: shine 3.5s ease-in-out infinite; }
    .brand:focus-visible, .mode:focus-visible { outline-color: var(--color-accent); }

    .mode { display: inline-flex; align-items: center; gap: .45rem; font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer;
            padding: .45rem .8rem; border-radius: 999px; color: var(--color-banner-text);
            background: rgb(255 255 255 / .08); border: 1px solid rgb(255 255 255 / .25); transition: background-color .15s ease; }
    .mode:hover { background: rgb(255 255 255 / .18); }
    .mode svg { width: 1.1rem; height: 1.1rem; }

    @keyframes shine { 55%, 100% { transform: translateX(120%); } }
    @keyframes glow { 50% { box-shadow: 0 0 18px 2px rgb(217 119 87 / .5); } }
    @media (max-width: 520px) { .brand { font-size: 1.6rem; } }
  `,
})
export class TitleBar {
  protected readonly theme = inject(ThemeService);
}

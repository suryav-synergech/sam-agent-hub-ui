import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Standalone application title shown at the very top of every page. */
@Component({
  selector: 'app-title-bar',
  imports: [RouterLink],
  template: `
    <div class="bar">
      <a class="brand" routerLink="/" aria-label="Agent Hub home">
        <span class="agent">Agent</span>
        <span class="hub">Hub</span>
      </a>
    </div>
  `,
  styles: `
    .bar { background: var(--color-primary-dark); border-bottom: 4px solid var(--color-accent); }
    .brand { display: flex; align-items: center; gap: .6rem; max-width: 96rem; margin: 0 auto; padding: .9rem 1.5rem;
             text-decoration: none; font-size: 2rem; font-weight: 800; letter-spacing: -.02em; line-height: 1.1; }
    .agent { color: #fff; }
    .hub { position: relative; overflow: hidden; padding: .05em .45em .1em; border-radius: .3em;
           background: var(--color-accent); color: var(--color-primary-dark); box-shadow: 0 0 0 0 rgb(217 119 87 / .5);
           animation: glow 3.5s ease-in-out infinite; }
    .hub::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .55) 50%, transparent 65%);
                  transform: translateX(-120%); animation: shine 3.5s ease-in-out infinite; }
    .brand:focus-visible { outline-color: var(--color-accent); }
    @keyframes shine { 55%, 100% { transform: translateX(120%); } }
    @keyframes glow { 50% { box-shadow: 0 0 18px 2px rgb(217 119 87 / .55); } }
    @media (max-width: 520px) { .brand { font-size: 1.6rem; } }
  `,
})
export class TitleBar {}

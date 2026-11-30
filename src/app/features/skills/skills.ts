import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Program } from '../../core/models/program.model';
import { ProgramService } from '../../core/services/program.service';

@Component({
  selector: 'app-skills',
  imports: [RouterLink],
  template: `
    <h2 class="title">Programs</h2>
    <p class="muted intro">Choose a program to view and edit its match and score skills.</p>

    @if (error()) {
      <div class="notice error" role="alert">{{ error() }}</div>
    } @else if (loading()) {
      <p class="muted" aria-live="polite">Loading programs...</p>
    } @else {
      <div class="grid">
        @for (p of programs(); track p.id; let i = $index) {
          <a class="card" [routerLink]="['/skills', p.id]" [style.--i]="i">
            <span class="badge" aria-hidden="true">{{ initials(p) }}</span>
            <strong>{{ p.name }}</strong>
            @if (p.description) { <span class="muted">{{ p.description }}</span> }
            @if (p.sample) { <span class="pill">Sample</span> }
          </a>
        } @empty {
          <div class="panel empty"><strong>No programs yet</strong> Programs will appear here once they are added.</div>
        }
      </div>
    }
  `,
  styles: `
    .title { margin: 0 0 .25rem; font-size: 1.3rem; }
    .intro { margin: 0 0 var(--space-4); font-size: .95rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: var(--space-4); }
    .card { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2); padding: var(--space-4);
            text-decoration: none; color: var(--color-text); background: var(--color-surface);
            border: 1px solid var(--color-border); border-radius: 14px;
            transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
            animation: rise .4s ease both; animation-delay: calc(var(--i) * 50ms); }
    .card:hover { transform: translateY(-3px); border-color: var(--color-accent); box-shadow: 0 8px 20px rgb(31 30 29 / .09); }
    .badge { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 10px; font-weight: 700;
             background: var(--color-accent-soft); color: var(--color-primary); }
    @keyframes rise { from { opacity: 0; transform: translateY(8px); } }
  `,
})
export class Skills {
  private readonly svc = inject(ProgramService);

  protected readonly programs = signal<Program[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    this.svc.list().subscribe({
      next: (list) => {
        this.programs.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Programs could not be loaded. Please try again.');
        this.loading.set(false);
      },
    });
  }

  protected initials(p: Program): string {
    return p.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
}

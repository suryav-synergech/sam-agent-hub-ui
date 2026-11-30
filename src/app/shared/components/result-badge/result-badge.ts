import { Component, input } from '@angular/core';
import { EvaluationResult } from '../../../core/models/hub.model';

const LABELS: Record<EvaluationResult, string> = {
  pass: 'Pass',
  fail: 'Fail',
  indeterminate: 'Indeterminate',
};

@Component({
  selector: 'app-result-badge',
  template: `<span class="badge" [class]="result()">{{ label() }}</span>`,
  styles: `
    .badge { display: inline-block; padding: 0.1rem 0.65rem; border-radius: 999px; font-size: 0.8rem; font-weight: 600;
             border: 1px solid transparent; }
    .pass { background: var(--color-success-soft); color: var(--color-success); border-color: var(--color-success); }
    .fail { background: var(--color-danger-soft); color: var(--color-danger); border-color: var(--color-danger); }
    .indeterminate { background: var(--color-warning-soft); color: var(--color-warning); border-color: var(--color-warning);
                     border-style: dashed; }
  `,
})
export class ResultBadge {
  readonly result = input.required<EvaluationResult>();
  protected label = () => LABELS[this.result()];
}

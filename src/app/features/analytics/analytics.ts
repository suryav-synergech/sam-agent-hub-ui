import { Component, computed, inject, signal } from '@angular/core';
import { ConstraintKind, Evaluation, EvaluationResult } from '../../core/models/hub.model';
import { HubStore } from '../../core/services/hub.store';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { ResultBadge } from '../../shared/components/result-badge/result-badge';

const KINDS: ConstraintKind[] = ['hard', 'soft'];
const RESULTS: EvaluationResult[] = ['pass', 'fail', 'indeterminate'];
const RESULT_LABEL: Record<EvaluationResult, string> = { pass: 'Pass', fail: 'Fail', indeterminate: 'Indeterminate' };

const SAMPLE: Omit<Evaluation, 'id'>[] = [
  { subject: 'Sample record A', rule: 'Policy number present', constraint: 'hard', result: 'pass' },
  { subject: 'Sample record A', rule: 'Claim within coverage period', constraint: 'hard', result: 'pass' },
  { subject: 'Sample record A', rule: 'Preferred network provider', constraint: 'soft', result: 'fail', detail: 'Provider is out of network.' },
  { subject: 'Sample record B', rule: 'Policy number present', constraint: 'hard', result: 'fail', detail: 'Field is missing.' },
  { subject: 'Sample record B', rule: 'Itemised bill attached', constraint: 'soft', result: 'indeterminate', detail: 'Attachment could not be read.' },
  { subject: 'Sample record C', rule: 'Claim within coverage period', constraint: 'hard', result: 'indeterminate', detail: 'Coverage dates conflict.' },
  { subject: 'Sample record C', rule: 'Diagnosis code is valid', constraint: 'soft', result: 'pass' },
];

@Component({
  selector: 'app-analytics',
  imports: [PageHeader, ResultBadge],
  template: `
    <app-page-header title="Analytics" subtitle="Constraint evaluation results, split into hard and soft constraints.">
      <div class="header-actions">
        <label class="btn">
          Import results
          <input class="sr-only" type="file" accept=".json" (change)="onImport($event)" />
        </label>
        @if (rows().length === 0) {
          <button class="btn" type="button" (click)="loadSample()">Load sample data</button>
        } @else {
          <button class="btn btn-danger" type="button" (click)="clear()">Clear results</button>
        }
      </div>
    </app-page-header>

    @if (message(); as m) { <p class="notice" [class.error]="isError()" role="status">{{ m }}</p> }

    <section class="legend" aria-label="How to read the results">
      <p><strong>Hard constraints</strong> must pass. A fail blocks the record.</p>
      <p><strong>Soft constraints</strong> are preferences. A fail is a warning.</p>
      <p><strong>Indeterminate</strong> means the check could not be decided and needs a person to review it.</p>
    </section>

    <div class="panel table-wrap matrix">
      <table>
        <caption class="sr-only">Count of evaluations by constraint type and result</caption>
        <thead>
          <tr>
            <th scope="col">Constraint</th>
            @for (r of results; track r) { <th scope="col">{{ label(r) }}</th> }
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          @for (k of kinds; track k) {
            <tr>
              <th scope="row">{{ k === 'hard' ? 'Hard' : 'Soft' }}</th>
              @for (r of results; track r) {
                <td>
                  <button class="cell" type="button" [class]="'cell ' + r" [attr.aria-pressed]="kind() === k && result() === r"
                          (click)="pick(k, r)">
                    {{ count(k, r) }}
                  </button>
                </td>
              }
              <td>{{ countKind(k) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    <div class="toolbar">
      <label class="field">
        <span>Constraint</span>
        <select [value]="kind()" (change)="kind.set($any($event.target).value)">
          <option value="">All</option>
          <option value="hard">Hard</option>
          <option value="soft">Soft</option>
        </select>
      </label>
      <label class="field">
        <span>Result</span>
        <select [value]="result()" (change)="result.set($any($event.target).value)">
          <option value="">All</option>
          <option value="pass">Pass</option>
          <option value="fail">Fail</option>
          <option value="indeterminate">Indeterminate</option>
        </select>
      </label>
      <label class="field">
        <span>Search</span>
        <input type="search" [value]="query()" (input)="query.set($any($event.target).value)" placeholder="Subject or rule" />
      </label>
    </div>

    <div class="panel table-wrap">
      <table>
        <thead><tr><th>Subject</th><th>Rule</th><th>Constraint</th><th>Result</th><th>Detail</th></tr></thead>
        <tbody>
          @for (e of visible(); track e.id) {
            <tr>
              <td>{{ e.subject }}</td>
              <td>{{ e.rule }}</td>
              <td>{{ e.constraint === 'hard' ? 'Hard' : 'Soft' }}</td>
              <td><app-result-badge [result]="e.result" /></td>
              <td class="muted">{{ e.detail ?? '' }}</td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="empty">
                @if (rows().length === 0) {
                  <strong>No results yet</strong>
                  Import a JSON file of evaluations to see them here. Each entry needs subject, rule, constraint (hard or soft) and result (pass, fail or indeterminate).
                } @else {
                  <strong>No matches</strong> Change the filters to see more results.
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .header-actions { display: flex; gap: var(--space-2); align-items: center; }
    label.btn { position: relative; }
    label.btn:focus-within { outline: 3px solid var(--color-primary); outline-offset: 2px; }
    .legend { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: var(--space-4); margin-bottom: var(--space-4); }
    .legend p { margin: 0; color: var(--color-muted); }
    .legend strong { color: var(--color-text); }
    .matrix { margin-bottom: var(--space-5); }
    .cell { font: inherit; font-weight: 700; min-width: 3.5rem; padding: 0.3rem 0.8rem; border-radius: var(--radius-sm);
            border: 1px solid transparent; cursor: pointer; transition: border-color 0.15s ease; }
    .cell:hover, .cell[aria-pressed='true'] { border-color: var(--color-primary-dark); }
    .cell.pass { background: var(--color-success-soft); color: var(--color-success); }
    .cell.fail { background: var(--color-danger-soft); color: var(--color-danger); }
    .cell.indeterminate { background: var(--color-warning-soft); color: var(--color-warning); }
    .toolbar .field { max-width: 14rem; }
  `,
})
export class Analytics {
  private readonly store = inject(HubStore);

  protected readonly kinds = KINDS;
  protected readonly results = RESULTS;
  protected readonly rows = this.store.evaluations;

  protected readonly kind = signal<ConstraintKind | ''>('');
  protected readonly result = signal<EvaluationResult | ''>('');
  protected readonly query = signal('');
  protected readonly message = signal('');
  protected readonly isError = signal(false);

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.rows().filter(
      (e) =>
        (!this.kind() || e.constraint === this.kind()) &&
        (!this.result() || e.result === this.result()) &&
        (!q || `${e.subject} ${e.rule}`.toLowerCase().includes(q)),
    );
  });

  protected label(r: EvaluationResult): string {
    return RESULT_LABEL[r];
  }

  protected count(k: ConstraintKind, r: EvaluationResult): number {
    return this.rows().filter((e) => e.constraint === k && e.result === r).length;
  }

  protected countKind(k: ConstraintKind): number {
    return this.rows().filter((e) => e.constraint === k).length;
  }

  protected pick(k: ConstraintKind, r: EvaluationResult): void {
    const same = this.kind() === k && this.result() === r;
    this.kind.set(same ? '' : k);
    this.result.set(same ? '' : r);
  }

  protected loadSample(): void {
    this.store.setEvaluations(SAMPLE.map((e) => ({ ...e, id: crypto.randomUUID() })));
    this.notify('Loaded sample data. These are placeholder records, not real results.', false);
  }

  protected clear(): void {
    this.store.setEvaluations([]);
    this.kind.set('');
    this.result.set('');
    this.notify('Results cleared.', false);
  }

  protected async onImport(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const data: unknown = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : (data as { results?: unknown })?.results;
      if (!Array.isArray(list)) throw new Error('Expected a JSON array of evaluations.');
      const parsed = list.map((row, i) => toEvaluation(row, i));
      this.store.setEvaluations(parsed);
      this.notify(`Imported ${parsed.length} results from ${file.name}.`, false);
    } catch (err) {
      this.notify(err instanceof SyntaxError ? 'The file is not valid JSON.' : (err as Error).message, true);
    }
  }

  private notify(text: string, error: boolean): void {
    this.message.set(text);
    this.isError.set(error);
  }
}

function toEvaluation(row: unknown, index: number): Evaluation {
  const r = (row ?? {}) as Record<string, unknown>;
  const constraint = String(r['constraint'] ?? '').toLowerCase();
  const result = String(r['result'] ?? '').toLowerCase();
  if (constraint !== 'hard' && constraint !== 'soft') {
    throw new Error(`Entry ${index + 1}: constraint must be "hard" or "soft".`);
  }
  if (result !== 'pass' && result !== 'fail' && result !== 'indeterminate') {
    throw new Error(`Entry ${index + 1}: result must be "pass", "fail" or "indeterminate".`);
  }
  return {
    id: crypto.randomUUID(),
    subject: String(r['subject'] ?? ''),
    rule: String(r['rule'] ?? ''),
    constraint,
    result,
    detail: r['detail'] ? String(r['detail']) : undefined,
  };
}

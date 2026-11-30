import { DatePipe } from '@angular/common';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { KeyValuePair } from '../../core/models/hub.model';
import { HubStore } from '../../core/services/hub.store';
import { parseKeyValues } from '../../core/utils/kv-parser';
import { PageHeader } from '../../shared/components/page-header/page-header';

@Component({
  selector: 'app-key-values',
  imports: [ReactiveFormsModule, DatePipe, PageHeader],
  template: `
    <app-page-header title="Key-value data" subtitle="Upload a file of key-value pairs, or add and edit pairs by hand.">
      <button class="btn btn-primary" type="button" (click)="openAdd()">Add pair</button>
    </app-page-header>

    <div class="drop panel" [class.over]="dragging()"
         (dragover)="$event.preventDefault(); dragging.set(true)" (dragleave)="dragging.set(false)" (drop)="onDrop($event)">
      <div>
        <strong>Upload a key-value file</strong>
        <p class="muted">Drop a file here. Supports JSON, CSV, TSV, and key=value or key: value lines. Existing keys are overwritten.</p>
      </div>
      <label class="btn btn-primary">
        Choose file
        <input class="sr-only" type="file" accept=".json,.csv,.tsv,.env,.properties,.ini,.yaml,.yml,.txt" (change)="onPick($event)" />
      </label>
    </div>

    @if (message(); as m) { <p class="notice" [class.error]="isError()" role="status">{{ m }}</p> }

    <div class="toolbar">
      <label class="field">
        <span>Search pairs</span>
        <input type="search" [value]="query()" (input)="query.set($any($event.target).value)" placeholder="Key or value" />
      </label>
      <button class="btn" type="button" (click)="exportJson()" [disabled]="pairs().length === 0">Export JSON</button>
      <button class="btn btn-danger" type="button" (click)="clearDlg.showModal()" [disabled]="pairs().length === 0">Remove all</button>
      <span class="muted">{{ pairs().length }} {{ pairs().length === 1 ? 'pair' : 'pairs' }}</span>
    </div>

    <div class="panel table-wrap">
      <table>
        <thead><tr><th>Key</th><th>Value</th><th>Source</th><th>Updated</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>
          @for (p of visible(); track p.id) {
            <tr>
              <td class="mono">{{ p.key }}</td>
              <td class="mono value">{{ p.value }}</td>
              <td class="muted">{{ p.source }}</td>
              <td>{{ p.updatedAt | date: 'd MMM y, HH:mm' }}</td>
              <td class="row-actions">
                <button class="btn btn-sm" type="button" (click)="openEdit(p)" [attr.aria-label]="'Edit ' + p.key">Edit</button>
                <button class="btn btn-sm btn-danger" type="button" (click)="remove(p)" [attr.aria-label]="'Delete ' + p.key">Delete</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="empty">
                @if (pairs().length === 0) {
                  <strong>No key-value pairs yet</strong> Upload a file or add a pair to get started.
                } @else {
                  <strong>No matches</strong> Nothing matches "{{ query() }}".
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    <dialog #pairDlg>
      <form [formGroup]="form" (ngSubmit)="save()">
        <h2>{{ editing() ? 'Edit pair' : 'Add pair' }}</h2>
        <label class="field">
          <span>Key</span>
          <input type="text" formControlName="key" autocomplete="off" />
          @if (form.controls.key.touched && form.controls.key.invalid) { <span class="field-error">Enter a key.</span> }
          @if (duplicate()) { <span class="field-error">That key already exists. Edit the existing pair instead.</span> }
        </label>
        <label class="field">
          <span>Value</span>
          <textarea formControlName="value"></textarea>
        </label>
        <div class="dialog-actions">
          <button class="btn" type="button" (click)="pairDlg.close()">Cancel</button>
          <button class="btn btn-primary" type="submit">{{ editing() ? 'Save changes' : 'Add pair' }}</button>
        </div>
      </form>
    </dialog>

    <dialog #clearDlg>
      <form method="dialog" (submit)="$event.preventDefault(); clearAll()">
        <h2>Remove all pairs?</h2>
        <p class="plain">All {{ pairs().length }} key-value pairs will be deleted. This cannot be undone.</p>
        <div class="dialog-actions">
          <button class="btn" type="button" (click)="clearDlg.close()">Keep them</button>
          <button class="btn btn-danger-solid" type="submit">Remove all</button>
        </div>
      </form>
    </dialog>
  `,
  styles: `
    .drop { display: flex; flex-wrap: wrap; gap: var(--space-4); align-items: center; justify-content: space-between;
            padding: var(--space-5); margin-bottom: var(--space-4); border-style: dashed; border-width: 2px; }
    .drop.over { border-color: var(--color-primary); background: var(--color-primary-soft); }
    .drop p { margin: var(--space-1) 0 0; }
    label.btn:focus-within { outline: 3px solid var(--color-primary); outline-offset: 2px; }
    .mono { font-family: var(--font-mono); font-size: 0.85rem; }
    .value { overflow-wrap: anywhere; max-width: 32rem; }
    .plain { margin: 0; }
  `,
})
export class KeyValues {
  private readonly store = inject(HubStore);
  private readonly pairDialog = viewChild.required<ElementRef<HTMLDialogElement>>('pairDlg');
  protected readonly clearDialog = viewChild.required<ElementRef<HTMLDialogElement>>('clearDlg');

  protected readonly pairs = this.store.pairs;
  protected readonly query = signal('');
  protected readonly dragging = signal(false);
  protected readonly message = signal('');
  protected readonly isError = signal(false);
  protected readonly editing = signal<KeyValuePair | null>(null);
  protected readonly duplicate = signal(false);

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.pairs().filter((p) => !q || `${p.key} ${p.value}`.toLowerCase().includes(q));
  });

  protected readonly form = new FormGroup({
    key: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    value: new FormControl('', { nonNullable: true }),
  });

  protected onPick(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.importFile(file);
  }

  protected onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) void this.importFile(file);
  }

  private async importFile(file: File): Promise<void> {
    try {
      const parsed = parseKeyValues(await file.text(), file.name);
      const { added, updated } = this.store.upsertPairs(parsed, file.name);
      this.notify(`Imported ${parsed.length} pairs from ${file.name}: ${added} new, ${updated} updated.`, false);
    } catch (err) {
      this.notify((err as Error).message, true);
    }
  }

  protected openAdd(): void {
    this.editing.set(null);
    this.duplicate.set(false);
    this.form.reset({ key: '', value: '' });
    this.pairDialog().nativeElement.showModal();
  }

  protected openEdit(p: KeyValuePair): void {
    this.editing.set(p);
    this.duplicate.set(false);
    this.form.reset({ key: p.key, value: p.value });
    this.pairDialog().nativeElement.showModal();
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { key, value } = this.form.getRawValue();
    const ok = this.store.savePair(this.editing()?.id ?? null, key, value);
    this.duplicate.set(!ok);
    if (ok) this.pairDialog().nativeElement.close();
  }

  protected remove(p: KeyValuePair): void {
    this.store.removePair(p.id);
    this.notify(`Deleted "${p.key}".`, false);
  }

  protected clearAll(): void {
    this.store.clearPairs();
    this.clearDialog().nativeElement.close();
    this.notify('All pairs removed.', false);
  }

  protected exportJson(): void {
    const obj = Object.fromEntries(this.pairs().map((p) => [p.key, p.value]));
    const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'key-values.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  private notify(text: string, error: boolean): void {
    this.message.set(text);
    this.isError.set(error);
  }
}

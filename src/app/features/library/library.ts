import { DatePipe } from '@angular/common';
import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FOLDERS, FolderKey, LibraryItem } from '../../core/models/hub.model';
import { HubStore } from '../../core/services/hub.store';
import { PageHeader } from '../../shared/components/page-header/page-header';

@Component({
  selector: 'app-library',
  imports: [ReactiveFormsModule, DatePipe, PageHeader],
  template: `
    <app-page-header [title]="cfg().title" [subtitle]="cfg().subtitle">
      <button class="btn btn-primary" type="button" (click)="openAdd()">Add {{ cfg().singular }}</button>
    </app-page-header>

    <div class="toolbar">
      <label class="field">
        <span>Search {{ cfg().title.toLowerCase() }}</span>
        <input type="search" [value]="query()" (input)="query.set($any($event.target).value)" placeholder="Name or description" />
      </label>
      <span class="muted">{{ all().length }} in {{ groups().length }} {{ groups().length === 1 ? 'folder' : 'folders' }}</span>
    </div>

    @for (g of grouped(); track g.name) {
      <details class="folder panel" open>
        <summary>
          <span class="folder-name">{{ g.name }}</span>
          <span class="pill">{{ g.items.length }}</span>
        </summary>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Version</th><th>File</th><th>Last updated</th><th><span class="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              @for (i of g.items; track i.id) {
                <tr>
                  <td>
                    <strong>{{ i.name }}</strong>
                    @if (i.description) { <div class="muted">{{ i.description }}</div> }
                  </td>
                  <td>{{ i.version }}<div class="muted">Revision {{ i.revision }}</div></td>
                  <td>{{ i.fileName ?? 'No file' }}@if (i.fileSize) { <div class="muted">{{ size(i.fileSize) }}</div> }</td>
                  <td>{{ i.updatedAt | date: 'd MMM y, HH:mm' }}</td>
                  <td class="row-actions">
                    <button class="btn btn-sm" type="button" (click)="openEdit(i)" [attr.aria-label]="'Update ' + i.name">Update</button>
                    <button class="btn btn-sm btn-danger" type="button" (click)="askDelete(i)" [attr.aria-label]="'Delete ' + i.name">Delete</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </details>
    } @empty {
      <div class="panel empty">
        @if (all().length === 0) {
          <strong>This folder is empty</strong>
          Add the first {{ cfg().singular }} to start filing by {{ cfg().groupLabel.toLowerCase() }}.
        } @else {
          <strong>No matches</strong>
          Nothing in this folder matches "{{ query() }}".
        }
      </div>
    }

    <dialog #editDlg (close)="editing.set(null)">
      <form [formGroup]="form" (ngSubmit)="save()">
        <h2>{{ editing() ? 'Update ' + cfg().singular : 'Add ' + cfg().singular }}</h2>

        <label class="field">
          <span>{{ cfg().groupLabel }}</span>
          <input type="text" formControlName="group" list="group-options" autocomplete="off" />
          <datalist id="group-options">
            @for (s of suggestions(); track s) { <option [value]="s"></option> }
          </datalist>
          <small>{{ cfg().groupHint }}</small>
          @if (showError('group')) { <span class="field-error">Enter a {{ cfg().groupLabel.toLowerCase() }}.</span> }
        </label>

        <label class="field">
          <span>Name</span>
          <input type="text" formControlName="name" autocomplete="off" />
          @if (showError('name')) { <span class="field-error">Enter a name.</span> }
        </label>

        <label class="field">
          <span>Version</span>
          <input type="text" formControlName="version" autocomplete="off" />
          @if (showError('version')) { <span class="field-error">Enter a version.</span> }
        </label>

        <label class="field">
          <span>Description</span>
          <textarea formControlName="description"></textarea>
        </label>

        <label class="field">
          <span>File</span>
          <input type="file" [accept]="cfg().accept" (change)="onFile($event)" />
          @if (editing()?.fileName) {
            <small>Current file: {{ editing()!.fileName }}. Choose a file only to replace it.</small>
          } @else {
            <small>{{ cfg().fileRequired ? 'Required.' : 'Optional.' }} Accepted: {{ cfg().accept }}</small>
          }
          @if (fileMissing()) { <span class="field-error">Choose a file to upload.</span> }
        </label>

        <div class="dialog-actions">
          <button class="btn" type="button" (click)="closeEdit()">Cancel</button>
          <button class="btn btn-primary" type="submit">{{ editing() ? 'Save update' : 'Add ' + cfg().singular }}</button>
        </div>
      </form>
    </dialog>

    <dialog #deleteDlg (close)="pendingDelete.set(null)">
      <form method="dialog" (submit)="$event.preventDefault(); confirmDelete()">
        <h2>Delete {{ cfg().singular }}?</h2>
        <p>"{{ pendingDelete()?.name }}" will be removed from {{ pendingDelete()?.group }}. This cannot be undone.</p>
        <div class="dialog-actions">
          <button class="btn" type="button" (click)="deleteDlg.close()">Keep it</button>
          <button class="btn btn-danger-solid" type="submit">Delete</button>
        </div>
      </form>
    </dialog>
  `,
  styles: `
    .folder { margin-bottom: var(--space-4); }
    summary { display: flex; align-items: center; gap: var(--space-3); padding: 0.8rem 1.1rem; cursor: pointer;
              background: var(--color-surface); font-weight: 700; color: var(--color-primary-dark); }
    .folder[open] > summary { border-bottom: 1px solid var(--color-border); }
    p { margin: 0; }
  `,
})
export class Library {
  /** Bound from the route's data (withComponentInputBinding). */
  readonly folder = input.required<FolderKey>();

  private readonly store = inject(HubStore);
  private readonly editDialog = viewChild.required<ElementRef<HTMLDialogElement>>('editDlg');
  protected readonly deleteDialog = viewChild.required<ElementRef<HTMLDialogElement>>('deleteDlg');

  protected readonly cfg = computed(() => FOLDERS[this.folder()]);
  protected readonly query = signal('');
  protected readonly editing = signal<LibraryItem | null>(null);
  protected readonly pendingDelete = signal<LibraryItem | null>(null);
  protected readonly fileMissing = signal(false);
  private file: File | null = null;

  protected readonly all = computed(() => this.store.items().filter((i) => i.folder === this.folder()));
  protected readonly groups = computed(() => [...new Set(this.all().map((i) => i.group))]);
  protected readonly suggestions = computed(() => [...new Set([...this.cfg().suggestions, ...this.groups()])]);

  protected readonly grouped = computed(() => {
    const q = this.query().trim().toLowerCase();
    const items = this.all().filter((i) => !q || `${i.name} ${i.description}`.toLowerCase().includes(q));
    const byGroup = new Map<string, LibraryItem[]>();
    for (const i of items) byGroup.set(i.group, [...(byGroup.get(i.group) ?? []), i]);
    return [...byGroup.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, list]) => ({ name, items: list }));
  });

  protected readonly form = new FormGroup({
    group: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    version: new FormControl('1.0', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    description: new FormControl('', { nonNullable: true }),
  });

  protected openAdd(): void {
    this.editing.set(null);
    this.file = null;
    this.fileMissing.set(false);
    this.form.reset({ group: '', name: '', version: '1.0', description: '' });
    this.editDialog().nativeElement.showModal();
  }

  protected openEdit(item: LibraryItem): void {
    this.editing.set(item);
    this.file = null;
    this.fileMissing.set(false);
    this.form.reset({ group: item.group, name: item.name, version: item.version, description: item.description });
    this.editDialog().nativeElement.showModal();
  }

  protected closeEdit(): void {
    this.editDialog().nativeElement.close();
  }

  protected onFile(e: Event): void {
    this.file = (e.target as HTMLInputElement).files?.[0] ?? null;
    if (this.file) this.fileMissing.set(false);
  }

  protected showError(name: 'group' | 'name' | 'version'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected save(): void {
    this.form.markAllAsTouched();
    const current = this.editing();
    const needsFile = this.cfg().fileRequired && !current?.fileName && !this.file;
    this.fileMissing.set(needsFile);
    if (this.form.invalid || needsFile) return;

    const v = this.form.getRawValue();
    const input = { ...v, file: this.file ? { name: this.file.name, size: this.file.size } : null };
    if (current) this.store.updateItem(current.id, input);
    else this.store.addItem(this.folder(), input);
    this.closeEdit();
  }

  protected askDelete(item: LibraryItem): void {
    this.pendingDelete.set(item);
    this.deleteDialog().nativeElement.showModal();
  }

  protected confirmDelete(): void {
    const item = this.pendingDelete();
    if (item) this.store.removeItem(item.id);
    this.deleteDialog().nativeElement.close();
  }

  protected size(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
}

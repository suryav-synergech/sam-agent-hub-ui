import { Injectable, effect, signal } from '@angular/core';
import { Evaluation, FolderKey, KeyValuePair, LibraryItem } from '../models/hub.model';
import { ParsedPair } from '../utils/kv-parser';

const STORAGE_KEY = 'sam-agent-hub.v1';

interface Persisted {
  items: LibraryItem[];
  pairs: KeyValuePair[];
  evaluations: Evaluation[];
}

export interface ItemInput {
  group: string;
  name: string;
  version: string;
  description: string;
  file?: { name: string; size: number } | null;
}

/**
 * Client-side store for the hub folders. Data is kept in localStorage until
 * the backend endpoints are available; swap the bodies of these methods for
 * HttpClient calls and the pages keep working unchanged.
 */
@Injectable({ providedIn: 'root' })
export class HubStore {
  readonly items = signal<LibraryItem[]>([]);
  readonly pairs = signal<KeyValuePair[]>([]);
  readonly evaluations = signal<Evaluation[]>([]);

  constructor() {
    const saved = this.load();
    if (saved) {
      this.items.set(saved.items ?? []);
      this.pairs.set(saved.pairs ?? []);
      this.evaluations.set(saved.evaluations ?? []);
    }
    effect(() => {
      const data: Persisted = { items: this.items(), pairs: this.pairs(), evaluations: this.evaluations() };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        /* storage unavailable or full: keep working in memory */
      }
    });
  }

  // Library folders
  addItem(folder: FolderKey, input: ItemInput): void {
    const now = new Date().toISOString();
    const item: LibraryItem = {
      id: crypto.randomUUID(),
      folder,
      group: input.group.trim(),
      name: input.name.trim(),
      version: input.version.trim(),
      description: input.description.trim(),
      fileName: input.file?.name,
      fileSize: input.file?.size,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.items.update((list) => [item, ...list]);
  }

  updateItem(id: string, input: ItemInput): void {
    this.items.update((list) =>
      list.map((i) =>
        i.id !== id
          ? i
          : {
              ...i,
              group: input.group.trim(),
              name: input.name.trim(),
              version: input.version.trim(),
              description: input.description.trim(),
              fileName: input.file ? input.file.name : i.fileName,
              fileSize: input.file ? input.file.size : i.fileSize,
              revision: i.revision + 1,
              updatedAt: new Date().toISOString(),
            },
      ),
    );
  }

  removeItem(id: string): void {
    this.items.update((list) => list.filter((i) => i.id !== id));
  }

  // Key-value data
  /** Adds new keys and overwrites existing ones. Returns how many of each. */
  upsertPairs(parsed: ParsedPair[], source: string): { added: number; updated: number } {
    const now = new Date().toISOString();
    const next = [...this.pairs()];
    let added = 0;
    let updated = 0;
    for (const p of parsed) {
      const idx = next.findIndex((x) => x.key === p.key);
      if (idx >= 0) {
        next[idx] = { ...next[idx], value: p.value, source, updatedAt: now };
        updated++;
      } else {
        next.push({ id: crypto.randomUUID(), key: p.key, value: p.value, source, updatedAt: now });
        added++;
      }
    }
    this.pairs.set(next);
    return { added, updated };
  }

  /** Returns false when the new key collides with a different pair. */
  savePair(id: string | null, key: string, value: string): boolean {
    const k = key.trim();
    if (this.pairs().some((p) => p.key === k && p.id !== id)) return false;
    const now = new Date().toISOString();
    if (id) {
      this.pairs.update((l) => l.map((p) => (p.id === id ? { ...p, key: k, value, source: 'manual', updatedAt: now } : p)));
    } else {
      this.pairs.update((l) => [...l, { id: crypto.randomUUID(), key: k, value, source: 'manual', updatedAt: now }]);
    }
    return true;
  }

  removePair(id: string): void {
    this.pairs.update((l) => l.filter((p) => p.id !== id));
  }

  clearPairs(): void {
    this.pairs.set([]);
  }

  // Analytics
  setEvaluations(list: Evaluation[]): void {
    this.evaluations.set(list);
  }

  private load(): Persisted | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Persisted) : null;
    } catch {
      return null;
    }
  }
}

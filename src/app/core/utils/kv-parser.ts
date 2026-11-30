export interface ParsedPair {
  key: string;
  value: string;
}

/**
 * Reads key-value pairs from a JSON object, a JSON array of {key, value},
 * CSV/TSV, or key=value / key: value lines (.env, .properties, .ini, .yaml).
 * Throws an Error with a user-readable message when nothing usable is found.
 */
export function parseKeyValues(text: string, fileName: string): ParsedPair[] {
  const body = text.replace(/^﻿/, '').trim();
  const ext = fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : '';
  if (!body) throw new Error('The file is empty.');

  let pairs: ParsedPair[] = [];
  if (ext === 'json' || body.startsWith('{') || body.startsWith('[')) {
    try {
      pairs = fromJson(JSON.parse(body));
    } catch (e) {
      if (ext === 'json') throw new Error('The file is not valid JSON.');
      pairs = fromLines(body, ext);
    }
  } else {
    pairs = fromLines(body, ext);
  }

  pairs = pairs.filter((p) => p.key.length > 0);
  if (pairs.length === 0) throw new Error('No key-value pairs were found in the file.');
  return pairs;
}

function fromJson(data: unknown): ParsedPair[] {
  if (Array.isArray(data)) {
    return data.flatMap((row): ParsedPair[] => {
      if (Array.isArray(row) && row.length >= 2) return [{ key: String(row[0]).trim(), value: stringify(row[1]) }];
      if (row && typeof row === 'object' && 'key' in row) {
        const r = row as { key: unknown; value?: unknown };
        return [{ key: String(r.key).trim(), value: stringify(r.value) }];
      }
      return [];
    });
  }
  if (data && typeof data === 'object') return flatten(data as Record<string, unknown>, '');
  return [];
}

function flatten(obj: Record<string, unknown>, prefix: string): ParsedPair[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' && !Array.isArray(v)
      ? flatten(v as Record<string, unknown>, key)
      : [{ key, value: stringify(v) }];
  });
}

function stringify(v: unknown): string {
  if (v === null || v === undefined) return '';
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
}

function fromLines(body: string, ext: string): ParsedPair[] {
  const out: ParsedPair[] = [];
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('//') || line.startsWith(';')) continue;
    const parts = splitLine(line, ext);
    if (!parts) continue;
    const key = unquote(parts[0]);
    const value = unquote(parts[1]);
    if (out.length === 0 && key.toLowerCase() === 'key' && value.toLowerCase() === 'value') continue; // header row
    out.push({ key, value });
  }
  return out;
}

function splitLine(line: string, ext: string): [string, string] | null {
  if (ext === 'csv') return splitCsv(line);
  if (ext === 'tsv') {
    const i = line.indexOf('\t');
    return i < 0 ? null : [line.slice(0, i).trim(), line.slice(i + 1).trim()];
  }
  const m = /^([^=:\t,]+?)\s*[=:\t,]\s*(.*)$/.exec(line);
  return m ? [m[1].trim(), m[2].trim()] : null;
}

function splitCsv(line: string): [string, string] | null {
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQuotes = !inQuotes;
    else if (c === ',' && !inQuotes) return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
  }
  return null;
}

function unquote(s: string): string {
  const t = s.trim();
  if (t.length >= 2 && ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")))) {
    return t.slice(1, -1).replace(/""/g, '"');
  }
  return t;
}

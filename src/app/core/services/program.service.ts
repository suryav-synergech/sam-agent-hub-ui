import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_BASE_URL } from '../config/api.config';
import { Program, SkillFile, SkillKind } from '../models/program.model';

/**
 * Programs and their skill files.
 *
 * API contract (used when environment.useMockApi is false):
 *   GET  {api}/programs                       -> Program[]
 *   GET  {api}/programs/{id}                  -> Program
 *   GET  {api}/programs/{id}/skills/{kind}    -> SkillFile            kind = 'match' | 'score'
 *   PUT  {api}/programs/{id}/skills/{kind}    body { content }  -> SkillFile
 *
 * While useMockApi is true, files come from /mock-skills and edits live in
 * memory only (they reset on reload).
 */
@Injectable({ providedIn: 'root' })
export class ProgramService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/programs`;
  private readonly mockEdits = new Map<string, SkillFile>();

  list(): Observable<Program[]> {
    return environment.useMockApi ? of(MOCK_PROGRAMS) : this.http.get<Program[]>(this.url);
  }

  get(id: string): Observable<Program> {
    if (!environment.useMockApi) return this.http.get<Program>(`${this.url}/${encodeURIComponent(id)}`);
    const p = MOCK_PROGRAMS.find((x) => x.id === id);
    return p ? of(p) : throwError(() => new Error('Program not found'));
  }

  getSkill(id: string, kind: SkillKind): Observable<SkillFile> {
    if (!environment.useMockApi) {
      return this.http.get<SkillFile>(`${this.url}/${encodeURIComponent(id)}/skills/${kind}`);
    }
    const edited = this.mockEdits.get(`${id}/${kind}`);
    if (edited) return of(edited);
    const program = MOCK_PROGRAMS.find((p) => p.id === id);
    if (!program) return throwError(() => new Error('Program not found'));
    if (program.sample) return of({ programId: id, kind, fileName: `${id}-${kind}/SKILL.md`, content: sampleSkill(program, kind) });
    return this.http.get(`/mock-skills/${id}/${kind}.md`, { responseType: 'text' }).pipe(
      map((content) => ({ programId: id, kind, fileName: `${id}-${kind}/SKILL.md`, content })),
      catchError(() => throwError(() => new Error('Skill file could not be loaded'))),
    );
  }

  saveSkill(id: string, kind: SkillKind, content: string): Observable<SkillFile> {
    if (!environment.useMockApi) {
      return this.http.put<SkillFile>(`${this.url}/${encodeURIComponent(id)}/skills/${kind}`, { content });
    }
    const saved: SkillFile = {
      programId: id,
      kind,
      fileName: `${id}-${kind}/SKILL.md`,
      content,
      updatedAt: new Date().toISOString(),
    };
    this.mockEdits.set(`${id}/${kind}`, saved);
    return of(saved);
  }
}

// Mock data: remove together with environment.useMockApi once the API is connected.
const MOCK_PROGRAMS: Program[] = [
  {
    id: 'texas-fair-plan-poa',
    name: 'Texas FAIR Plan POA',
    description: 'Commercial Property Owners Association Program (TFPA)',
  },
  {
    id: 'westcor-title-underwriting',
    name: 'Westcor Title Underwriting',
    description: 'Title underwriting program guidelines',
  },
  ...[1, 2, 3, 4].map((n) => ({
    id: `sample-program-${n}`,
    name: `Sample Program ${n}`,
    description: 'Placeholder program for layout review',
    sample: true,
  })),
];

function sampleSkill(p: Program, kind: SkillKind): string {
  return `---
name: ${p.id}-${kind}
description: Placeholder ${kind} skill for ${p.name}.
---

# ${p.name} - ${kind === 'match' ? 'Match' : 'Score'} Skill

This is a **sample** file. Edit it to try the editor and the live preview.

## Example

| Item | Value |
|---|---|
| Program | ${p.name} |
| Kind | ${kind} |

- Rule one
- Rule two
`;
}

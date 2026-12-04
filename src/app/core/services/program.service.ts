import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { AgentFile, Program, SkillFile, SkillKind } from '../models/program.model';

/**
 * Programs and their skill files, served by sam-agent-hub-api.
 *
 *   GET  {api}/programs                       -> Program[]
 *   GET  {api}/programs/{id}                  -> Program
 *   GET  {api}/programs/{id}/skills/{kind}    -> SkillFile            kind = 'match' | 'score'
 *   PUT  {api}/programs/{id}/skills/{kind}    body { content, baseEtag }  -> SkillFile   (409 changed by someone else, 422 invalid file)
 */
@Injectable({ providedIn: 'root' })
export class ProgramService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/programs`;

  list(): Observable<Program[]> {
    return this.http.get<Program[]>(this.url);
  }

  get(id: string): Observable<Program> {
    return this.http.get<Program>(`${this.url}/${encodeURIComponent(id)}`);
  }

  getSkill(id: string, kind: SkillKind): Observable<SkillFile> {
    return this.http.get<SkillFile>(`${this.url}/${encodeURIComponent(id)}/skills/${kind}`);
  }

  getAgent(id: string): Observable<AgentFile> {
    return this.http.get<AgentFile>(`${this.url}/${encodeURIComponent(id)}/agent`);
  }

  saveSkill(id: string, kind: SkillKind, content: string, baseEtag: string): Observable<SkillFile> {
    return this.http.put<SkillFile>(`${this.url}/${encodeURIComponent(id)}/skills/${kind}`, { content, baseEtag });
  }
}

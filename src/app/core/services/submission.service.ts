import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface SubmissionItem {
  id: string;
  name: string;
  size: number;
  lastModified: string | null;
}

export interface SubmissionDetail {
  id: string;
  content: unknown;
  valid: boolean;
}

/** Agent submissions (JSON blobs in Azure Blob Storage), served by sam-agent-hub-api. */
@Injectable({ providedIn: 'root' })
export class SubmissionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/submissions`;

  list(): Observable<SubmissionItem[]> {
    return this.http.get<SubmissionItem[]>(this.url);
  }

  get(id: string): Observable<SubmissionDetail> {
    return this.http.get<SubmissionDetail>(`${this.url}/${id.split('/').map(encodeURIComponent).join('/')}`);
  }
}

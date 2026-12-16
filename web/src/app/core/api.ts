import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../env';
import { AuditEntry, ChatReply, Doc, Member, Role, Stats } from './models';

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);
  private get<T>(p: string) { return firstValueFrom(this.http.get<T>(API_URL + p)); }

  stats = () => this.get<Stats>('/org/stats');
  docs = () => this.get<Doc[]>('/docs');
  createDoc = (d: Partial<Doc>) => firstValueFrom(this.http.post<Doc>(`${API_URL}/docs`, d));
  updateDoc = (id: string, d: Partial<Doc>) => firstValueFrom(this.http.patch<Doc>(`${API_URL}/docs/${id}`, d));
  deleteDoc = (id: string) => firstValueFrom(this.http.delete(`${API_URL}/docs/${id}`));
  members = () => this.get<Member[]>('/members');
  invite = (b: { email: string; name: string; role: Role; password?: string }) => firstValueFrom(this.http.post(`${API_URL}/members`, b));
  setRole = (id: string, role: Role) => firstValueFrom(this.http.patch(`${API_URL}/members/${id}`, { role }));
  removeMember = (id: string) => firstValueFrom(this.http.delete(`${API_URL}/members/${id}`));
  audit = () => this.get<AuditEntry[]>('/audit?limit=100');
  chat = (question: string, history: { role: 'user' | 'assistant'; content: string }[]) =>
    firstValueFrom(this.http.post<ChatReply>(`${API_URL}/ai/chat`, { question, history }));
}

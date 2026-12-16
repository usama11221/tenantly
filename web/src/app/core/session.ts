import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../env';
import { Me, Permission } from './models';

const KEY = 'tenantly.token';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

@Injectable({ providedIn: 'root' })
export class Session {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly token = signal<string | null>(read());
  readonly me = signal<Me | null>(null);
  readonly loggedIn = computed(() => !!this.token());

  can = (p: Permission) => this.me()?.permissions.includes(p) ?? false;

  private setToken(t: string | null) {
    this.token.set(t);
    try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch {}
  }

  async login(email: string, password: string) {
    const r = await firstValueFrom(this.http.post<{ token: string }>(`${API_URL}/auth/login`, { email, password }));
    this.setToken(r.token);
    await this.load();
  }

  async register(body: { name: string; email: string; password: string; orgName: string }) {
    const r = await firstValueFrom(this.http.post<{ token: string }>(`${API_URL}/auth/register`, body));
    this.setToken(r.token);
    await this.load();
  }

  async load() {
    this.me.set(await firstValueFrom(this.http.get<Me>(`${API_URL}/auth/me`)));
  }

  /** Switching org returns a new token scoped to that tenant; the whole UI re-renders for it. */
  async switchOrg(orgId: string) {
    const r = await firstValueFrom(this.http.post<{ token: string }>(`${API_URL}/auth/switch`, { orgId }));
    this.setToken(r.token);
    await this.load();
    this.router.navigateByUrl('/app/dashboard');
  }

  logout() {
    this.setToken(null);
    this.me.set(null);
    this.router.navigateByUrl('/login');
  }
}

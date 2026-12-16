import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { errorText } from '../core/http';
import { Session } from '../core/session';
import { HEALTH_URL } from '../env';

const DEMOS = [
  { email: 'owner@acme.test', name: 'Ava', org: 'Acme Corp', role: 'owner', can: 'Everything, incl. audit log' },
  { email: 'admin@acme.test', name: 'Adam', org: 'Acme Corp', role: 'admin', can: 'Manage members & docs' },
  { email: 'member@acme.test', name: 'Mia', org: 'Acme Corp', role: 'member', can: 'Write docs, use AI' },
  { email: 'viewer@acme.test', name: 'Victor', org: 'Acme Corp', role: 'viewer', can: 'Read-only + AI' },
  { email: 'owner@globex.test', name: 'Grace', org: 'Globex Inc', role: 'owner', can: 'A different tenant' },
  { email: 'consultant@demo.test', name: 'Casey', org: 'Acme + Globex', role: 'member', can: 'Switch between orgs' },
];

@Component({
  selector: 'login-page',
  imports: [FormsModule],
  template: `
<div class="wrap">
  <aside class="pitch">
    <div class="brand"><span class="logo">T</span>Tenantly</div>
    <div>
      <h1>Multi-tenant AI workspaces, done right.</h1>
      <p class="lede">An open-source SaaS starter: every organization gets its own knowledge base and AI assistant, with strict data isolation and role-based access.</p>
      <ul>
        <li><b>Tenant isolation</b> enforced on every query, AI retrieval included</li>
        <li><b>RBAC</b> with four roles, checked against the database on each request</li>
        <li><b>AI assistant</b> that answers only from your workspace's documents, with sources</li>
        <li><b>Audit log</b>, AI usage quotas, rate limits and OpenAPI docs</li>
      </ul>
    </div>
    <div class="by">Angular 20 · NestJS 11 · TypeORM · Gemini / Groq<br>Built by <a href="https://usama11221.github.io" target="_blank" rel="noopener">Usama Ijaz</a> · <a href="https://github.com/usama11221/tenantly" target="_blank" rel="noopener">Source on GitHub</a></div>
  </aside>

  <main class="panel">
    <div class="status" [class.up]="up() === true" [class.down]="up() === false">
      <span class="dot"></span>
      @if (up() === null) { Waking up the free demo server. The first load can take up to 50 seconds… }
      @else if (up()) { Demo server is online }
      @else { Server not reachable yet. Retrying… }
    </div>

    @if (mode() === 'demo') {
      <h2>Try it as anyone</h2>
      <p class="muted">Pick a demo account. Each role sees and can do different things, and the two companies never see each other's data.</p>
      <div class="demos">
        @for (d of demos; track d.email) {
          <button class="demo" (click)="quick(d.email)" [disabled]="busy()">
            <span class="av">{{ d.name[0] }}</span>
            <span class="who"><b>{{ d.name }}</b> <span class="pill role-{{ d.role }}">{{ d.role }}</span><small>{{ d.org }} · {{ d.can }}</small></span>
            @if (busy() === d.email) { <span class="spin"></span> }
          </button>
        }
      </div>
      <div class="alt"><button class="link" (click)="mode.set('login')">Sign in with email</button> · <button class="link" (click)="mode.set('register')">Create your own workspace</button></div>
    } @else if (mode() === 'login') {
      <h2>Sign in</h2>
      <form (ngSubmit)="submitLogin()" class="form">
        <label class="field">Email<input class="input" name="email" type="email" [(ngModel)]="email" required autocomplete="username"></label>
        <label class="field">Password<input class="input" name="pw" type="password" [(ngModel)]="password" required autocomplete="current-password"></label>
        <button class="btn p" [disabled]="!!busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
      </form>
      <p class="sample">Demo password for all sample accounts: demo1234</p>
      <div class="alt"><button class="link" (click)="mode.set('demo')">← Demo accounts</button></div>
    } @else {
      <h2>Create a workspace</h2>
      <p class="muted">You become the owner of a brand-new, empty organization. Demo data resets when the server restarts.</p>
      <form (ngSubmit)="submitRegister()" class="form">
        <label class="field">Your name<input class="input" name="n" [(ngModel)]="reg.name" required></label>
        <label class="field">Organization name<input class="input" name="o" [(ngModel)]="reg.orgName" required></label>
        <label class="field">Email<input class="input" name="e" type="email" [(ngModel)]="reg.email" required autocomplete="email"></label>
        <label class="field">Password (8+ characters)<input class="input" name="p" type="password" [(ngModel)]="reg.password" required autocomplete="new-password"></label>
        <button class="btn p" [disabled]="!!busy()">{{ busy() ? 'Creating…' : 'Create workspace' }}</button>
      </form>
      <div class="alt"><button class="link" (click)="mode.set('demo')">← Demo accounts</button></div>
    }
    @if (error()) { <div class="err" role="alert">{{ error() }}</div> }
  </main>
</div>`,
  styles: `
.wrap { min-height: 100vh; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); }
.pitch { background: #0b0b0b; color: #f2f2f2; padding: clamp(28px, 5vw, 64px); display: flex; flex-direction: column; justify-content: space-between; gap: 40px; position: relative; overflow: hidden; }
.pitch::after { content: ''; position: absolute; width: 520px; height: 520px; border-radius: 50%; background: radial-gradient(#b8f5d044, transparent 65%); right: -200px; top: -160px; pointer-events: none; }
.brand { display: flex; align-items: center; gap: 12px; font: 700 22px 'Space Grotesk', sans-serif; }
.logo { width: 38px; height: 38px; border-radius: 10px; background: #b8f5d0; color: #0b0b0b; display: grid; place-items: center; font-size: 20px; }
.pitch h1 { font-size: clamp(34px, 4.6vw, 56px); margin-bottom: 18px; }
.lede { font-size: 18px; opacity: .8; max-width: 520px; margin: 0 0 26px; }
ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
li { padding-left: 28px; position: relative; opacity: .9; }
li::before { content: ''; position: absolute; left: 0; top: .45em; width: 12px; height: 12px; border-radius: 4px; background: #b8f5d0; }
li b { color: #b8f5d0; font-weight: 600; }
.by { font-size: 13px; opacity: .65; line-height: 1.7; }
.panel { padding: clamp(24px, 5vw, 64px); display: flex; flex-direction: column; gap: 16px; justify-content: center; max-width: 720px; width: 100%; }
.panel h2 { font-size: 28px; }
.panel > p { margin: 0; }
.status { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--mute); background: var(--panel); border: 1px solid var(--line); padding: 10px 14px; border-radius: 12px; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: #f5a524; flex: none; animation: pulse 1.2s infinite; }
.status.up .dot { background: var(--go); animation: none; } .status.down .dot { background: var(--bad); }
@keyframes pulse { 50% { opacity: .3; } }
.demos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.demo { display: flex; align-items: center; gap: 12px; text-align: left; padding: 14px; border-radius: 16px; border: 1.5px solid var(--line); background: var(--panel); cursor: pointer; transition: border-color .2s, transform .2s; min-height: 72px; }
.demo:hover:not(:disabled) { border-color: var(--go); transform: translateY(-2px); }
.demo:disabled { opacity: .6; cursor: wait; }
.av { width: 40px; height: 40px; flex: none; border-radius: 50%; background: var(--mint); color: #0b0b0b; display: grid; place-items: center; font: 700 17px 'Space Grotesk', sans-serif; }
.who { display: grid; gap: 2px; flex: 1; } .who b { font-size: 15px; } .who small { color: var(--mute); font-size: 12px; } .who .pill { justify-self: start; }
.spin { width: 18px; height: 18px; border: 2px solid var(--line); border-top-color: var(--go); border-radius: 50%; animation: sp .7s linear infinite; flex: none; }
@keyframes sp { to { transform: rotate(360deg); } }
.alt { font-size: 14px; color: var(--mute); } .link { background: none; border: 0; padding: 4px 0; color: var(--ink); font-weight: 600; text-decoration: underline; cursor: pointer; min-height: 32px; }
.form { display: grid; gap: 14px; max-width: 420px; }
@media (max-width: 900px) { .wrap { grid-template-columns: 1fr; } .pitch { gap: 24px; } .demos { grid-template-columns: 1fr; } }
`,
})
export class LoginPage implements OnInit {
  private s = inject(Session);
  private router = inject(Router);
  demos = DEMOS;
  mode = signal<'demo' | 'login' | 'register'>('demo');
  busy = signal<string | null>(null);
  error = signal('');
  up = signal<boolean | null>(null);
  email = '';
  password = '';
  reg = { name: '', orgName: '', email: '', password: '' };

  ngOnInit() {
    if (this.s.token()) this.router.navigateByUrl('/app/dashboard');
    this.ping(0);
  }

  /** Render's free tier sleeps when idle; poll /health so visitors know it's waking up. */
  private async ping(n: number) {
    try {
      const r = await fetch(HEALTH_URL, { cache: 'no-store' });
      this.up.set(r.ok);
      if (r.ok) return;
    } catch {
      if (n > 3) this.up.set(false);
    }
    if (n < 30) setTimeout(() => this.ping(n + 1), 3000);
  }

  private async run(key: string, fn: () => Promise<void>) {
    this.error.set('');
    this.busy.set(key);
    try {
      await fn();
      this.router.navigateByUrl('/app/dashboard');
    } catch (e) {
      this.error.set(errorText(e));
    } finally {
      this.busy.set(null);
    }
  }

  quick(email: string) { return this.run(email, () => this.s.login(email, 'demo1234')); }
  submitLogin() { return this.run('login', () => this.s.login(this.email, this.password)); }
  submitRegister() { return this.run('register', () => this.s.register(this.reg)); }
}

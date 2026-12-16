import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { AuditEntry, Stats } from '../core/models';
import { Session } from '../core/session';

@Component({
  selector: 'dashboard-page',
  imports: [RouterLink],
  template: `
<div class="hero" [style.--org]="me()?.org?.color">
  <div>
    <span class="pill role-{{ me()?.role }}">You are {{ me()?.role === 'admin' || me()?.role === 'owner' ? 'an' : 'a' }} {{ me()?.role }}</span>
    <h1>Welcome back, {{ me()?.user?.name?.split(' ')?.[0] }}</h1>
    <p>This is <b>{{ me()?.org?.name }}</b>'s workspace. Everything you see here is scoped to this organization only.</p>
    <div class="cta">
      @if (s.can('ai:chat')) { <a class="btn p" routerLink="../assistant">Ask the AI assistant →</a> }
      <a class="btn ghost" routerLink="../security">How isolation works</a>
    </div>
  </div>
  <div class="ring" aria-label="AI usage this month">
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="bg"/><circle cx="60" cy="60" r="50" class="fg" [attr.stroke-dasharray]="314" [attr.stroke-dashoffset]="314 - 314 * pct()"/></svg>
    <div><b>{{ stats()?.ai?.used ?? '–' }}</b><small>of {{ stats()?.ai?.quota ?? '–' }} AI requests<br>this month</small></div>
  </div>
</div>

<div class="kpis">
  <div class="card k"><small>Documents</small><b>{{ stats()?.docs ?? '–' }}</b><a routerLink="../knowledge">Open knowledge base →</a></div>
  <div class="card k"><small>Members</small><b>{{ stats()?.members ?? '–' }}</b><a routerLink="../members">See the team →</a></div>
  <div class="card k"><small>AI provider</small><b class="prov">{{ provName() }}</b><span class="muted">{{ stats()?.ai?.provider === 'demo' ? 'Answers are extracted from your docs' : 'Live LLM, grounded in your docs' }}</span></div>
</div>

<div class="grid2">
  <div class="card">
    <h3>What your role can do</h3>
    <ul class="perms">
      @for (p of allPerms; track p.key) {
        <li [class.no]="!s.can(p.key)"><span>{{ s.can(p.key) ? '✓' : '✕' }}</span>{{ p.label }}</li>
      }
    </ul>
    <p class="muted small">Sign out and try another demo role to see the UI and API change.</p>
  </div>
  <div class="card">
    <h3>Recent activity</h3>
    @if (!s.can('audit:read')) {
      <p class="muted">🔒 The audit log is visible to owners and admins only.</p>
    } @else {
      <ul class="feed">
        @for (a of activity(); track a.id) {
          <li><b>{{ a.actorName }}</b> <code>{{ a.action }}</code> <span class="muted">{{ a.target }}</span><time>{{ ago(a.createdAt) }}</time></li>
        } @empty { <li class="muted">No activity yet.</li> }
      </ul>
    }
  </div>
</div>`,
  styles: `
.hero { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px; align-items: center; background: #0b0b0b; color: #f2f2f2; border-radius: 24px; padding: clamp(22px, 4vw, 40px); margin-bottom: 18px; position: relative; overflow: hidden; }
.hero::before { content: ''; position: absolute; inset: auto -80px -120px auto; width: 360px; height: 360px; border-radius: 50%; background: radial-gradient(color-mix(in srgb, var(--org, #b8f5d0) 45%, transparent), transparent 65%); }
.hero h1 { font-size: clamp(28px, 4vw, 44px); margin: 12px 0 8px; }
.hero p { margin: 0 0 20px; opacity: .8; max-width: 560px; }
.hero .btn.p { background: #b8f5d0; color: #0b0b0b; border-color: #b8f5d0; } .hero .btn.ghost { color: #f2f2f2; border-color: #333; }
.cta { display: flex; gap: 10px; flex-wrap: wrap; }
.ring { position: relative; width: 170px; height: 170px; display: grid; place-items: center; text-align: center; }
.ring svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.ring circle { fill: none; stroke-width: 10; } .ring .bg { stroke: #232323; } .ring .fg { stroke: #b8f5d0; stroke-linecap: round; transition: stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1); }
.ring b { font: 700 34px 'Space Grotesk', sans-serif; display: block; } .ring small { font-size: 11px; opacity: .7; }
.kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
.k { display: grid; gap: 4px; } .k small { color: var(--mute); font-weight: 600; font-size: 13px; }
.k b { font: 700 40px/1.1 'Space Grotesk', sans-serif; } .k b.prov { font-size: 26px; text-transform: capitalize; }
.k a { font-size: 13px; font-weight: 600; color: var(--go); text-decoration: none; }
.grid2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 14px; }
h3 { font-size: 18px; margin-bottom: 12px; }
.perms { list-style: none; padding: 0; margin: 0 0 10px; display: grid; gap: 6px; }
.perms li { display: flex; gap: 10px; align-items: center; } .perms span { width: 22px; height: 22px; border-radius: 7px; display: grid; place-items: center; font-size: 12px; background: #e6f7ee; color: #0f5132; flex: none; }
.perms li.no { color: var(--mute); } .perms li.no span { background: var(--soft); color: var(--mute); }
.small { font-size: 13px; margin: 0; }
.feed { list-style: none; padding: 0; margin: 0; display: grid; } .feed li { padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 14px; display: flex; flex-wrap: wrap; gap: 6px; align-items: baseline; }
.feed code { font-size: 12px; background: var(--soft); padding: 2px 6px; border-radius: 6px; } .feed time { margin-left: auto; font-size: 12px; color: var(--mute); }
@media (max-width: 900px) { .hero { grid-template-columns: 1fr; } .ring { justify-self: start; } .kpis, .grid2 { grid-template-columns: 1fr; } }
`,
})
export class DashboardPage implements OnInit {
  s = inject(Session);
  private api = inject(Api);
  me = this.s.me;
  stats = signal<Stats | null>(null);
  activity = signal<AuditEntry[]>([]);
  pct = () => { const a = this.stats()?.ai; return a ? Math.min(1, a.used / a.quota) : 0; };
  provName = () => ({ gemini: 'Google Gemini', groq: 'Groq · Llama 3.3', demo: 'Demo mode' } as Record<string, string>)[this.stats()?.ai?.provider ?? ''] ?? '–';
  allPerms = [
    { key: 'docs:read' as const, label: 'Read the knowledge base' },
    { key: 'ai:chat' as const, label: 'Ask the AI assistant' },
    { key: 'docs:write' as const, label: 'Create and edit documents' },
    { key: 'docs:delete' as const, label: 'Delete documents' },
    { key: 'members:manage' as const, label: 'Invite and manage members' },
    { key: 'audit:read' as const, label: 'View the audit log' },
  ];

  async ngOnInit() {
    this.stats.set(await this.api.stats());
    if (this.s.can('audit:read')) this.activity.set((await this.api.audit()).slice(0, 7));
  }

  ago(iso: string) {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  }
}

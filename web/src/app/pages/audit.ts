import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Api } from '../core/api';
import { AuditEntry } from '../core/models';

@Component({
  selector: 'audit-page',
  template: `
<div class="page-head"><div><h1>Audit log</h1><p>Every sign-in, document change, member change and AI request in this workspace. Owners and admins only.</p></div>
<button class="btn ghost" (click)="load()">Refresh</button></div>
<div class="filters">
  @for (f of filters; track f) { <button class="btn sm" [class.p]="filter() === f" [class.ghost]="filter() !== f" (click)="filter.set(f)">{{ f }}</button> }
</div>
<div class="card tl">
  @for (a of shown(); track a.id) {
    <div class="row"><span class="dot {{ a.action.split('.')[0] }}"></span>
      <div><b>{{ a.actorName }}</b> <code>{{ a.action }}</code> <span class="muted">{{ a.target }}</span></div>
      <time>{{ a.createdAt.replace('T', ' ').slice(0, 16) }}</time></div>
  } @empty { <p class="muted">Nothing here yet.</p> }
</div>`,
  styles: `
.filters { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
.tl { padding: 8px 22px; }
.row { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
.row:last-child { border: 0; } .row > div { flex: 1; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: var(--mute); flex: none; }
.dot.doc { background: #3b82f6; } .dot.member { background: #f5a524; } .dot.ai { background: var(--go); } .dot.auth { background: #a855f7; } .dot.org { background: #0b0b0b; }
code { font-size: 12px; background: var(--soft); padding: 2px 6px; border-radius: 6px; }
time { font-size: 12px; color: var(--mute); }
`,
})
export class AuditPage implements OnInit {
  private api = inject(Api);
  logs = signal<AuditEntry[]>([]);
  filter = signal('all');
  filters = ['all', 'doc', 'member', 'ai', 'auth', 'org'];
  shown = computed(() => this.logs().filter((l) => this.filter() === 'all' || l.action.startsWith(this.filter() + '.')));
  async ngOnInit() { await this.load(); }
  async load() { this.logs.set(await this.api.audit()); }
}

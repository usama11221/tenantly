import { Component, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Permission } from '../core/models';
import { Session } from '../core/session';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
<div class="layout" [class.open]="menu()">
  <aside>
    <div class="brand"><span class="logo">T</span>Tenantly <span class="demo">demo</span></div>

    <div class="org">
      <button class="orgbtn" (click)="pick.set(!pick())" [attr.aria-expanded]="pick()">
        <span class="sw" [style.background]="me()?.org?.color"></span>
        <span class="on"><small>Organization</small><b>{{ me()?.org?.name }}</b></span>
        @if ((me()?.memberships?.length ?? 0) > 1) { <span class="chev">⇅</span> }
      </button>
      @if (pick() && (me()?.memberships?.length ?? 0) > 1) {
        <div class="menu">
          @for (m of me()!.memberships; track m.orgId) {
            <button (click)="switch(m.orgId)" [class.cur]="m.orgId === me()!.org.id">
              <span class="sw" [style.background]="m.color"></span>{{ m.name }}<span class="pill role-{{ m.role }}">{{ m.role }}</span>
            </button>
          }
        </div>
      }
    </div>

    <nav>
      @for (n of nav; track n.path) {
        @if (!n.need || s.can(n.need)) {
          <a [routerLink]="n.path" routerLinkActive="act" (click)="menu.set(false)"><span class="ic" [innerHTML]="n.icon"></span>{{ n.label }}</a>
        } @else {
          <span class="locked" title="Your role cannot access this"><span class="ic" [innerHTML]="n.icon"></span>{{ n.label }}<span class="lk">🔒</span></span>
        }
      }
    </nav>

    <div class="me">
      <span class="av">{{ me()?.user?.name?.[0] }}</span>
      <span class="who"><b>{{ me()?.user?.name }}</b><span class="pill role-{{ me()?.role }}">{{ me()?.role }}</span></span>
      <button class="out" (click)="s.logout()" title="Sign out" aria-label="Sign out"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3"/><path d="M10 17l5-5-5-5"/><path d="M15 12H4"/></svg></button>
    </div>
  </aside>

  <div class="main">
    <header class="top">
      <button class="hamb" (click)="menu.set(!menu())" aria-label="Menu">☰</button>
      <span class="crumb"><span class="sw" [style.background]="me()?.org?.color"></span>{{ me()?.org?.name }}</span>
      <a class="src" href="https://github.com/usama11221/tenantly" target="_blank" rel="noopener">View source ↗</a>
    </header>
    @if (switching()) { <div class="switching">Switching workspace…</div> }
    <div class="content"><router-outlet /></div>
  </div>
</div>`,
  styles: `
.layout { display: grid; grid-template-columns: 264px minmax(0, 1fr); min-height: 100vh; }
aside { background: var(--side); color: #e9e9e9; padding: 20px 14px; display: flex; flex-direction: column; gap: 18px; position: sticky; top: 0; height: 100vh; }
.brand { display: flex; align-items: center; gap: 10px; font: 700 19px 'Space Grotesk', sans-serif; padding: 0 8px; }
.logo { width: 32px; height: 32px; border-radius: 9px; background: #b8f5d0; color: #0b0b0b; display: grid; place-items: center; }
.demo { font: 600 11px Inter, sans-serif; background: #1d1d1d; color: #b8f5d0; padding: 2px 8px; border-radius: 999px; }
.org { position: relative; }
.orgbtn { width: 100%; display: flex; align-items: center; gap: 10px; background: #161616; border: 1px solid #262626; border-radius: 14px; padding: 10px 12px; cursor: pointer; text-align: left; color: inherit; min-height: 56px; }
.sw { width: 14px; height: 14px; border-radius: 5px; flex: none; display: inline-block; }
.on { flex: 1; display: grid; } .on small { font-size: 11px; opacity: .55; } .on b { font-size: 14px; }
.chev { opacity: .6; }
.menu { position: absolute; left: 0; right: 0; top: calc(100% + 6px); background: #161616; border: 1px solid #2a2a2a; border-radius: 14px; padding: 6px; z-index: 10; display: grid; gap: 2px; box-shadow: 0 20px 40px #0008; }
.menu button { display: flex; align-items: center; gap: 10px; background: none; border: 0; color: inherit; padding: 10px; border-radius: 10px; cursor: pointer; text-align: left; min-height: 44px; }
.menu button:hover, .menu .cur { background: #232323; } .menu .pill { margin-left: auto; }
nav { display: grid; gap: 2px; }
nav a, .locked { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; text-decoration: none; font-weight: 500; color: #bdbdbd; min-height: 44px; transition: background .2s, color .2s; }
nav a:hover { background: #161616; color: #fff; }
nav a.act { background: #b8f5d0; color: #0b0b0b; }
.locked { opacity: .4; cursor: not-allowed; } .lk { margin-left: auto; font-size: 12px; }
.ic { width: 18px; height: 18px; display: grid; place-items: center; }
.ic ::ng-deep svg { width: 18px; height: 18px; }
.me { margin-top: auto; display: flex; align-items: center; gap: 10px; padding: 12px; border-top: 1px solid #222; }
.av { width: 36px; height: 36px; border-radius: 50%; background: #b8f5d0; color: #0b0b0b; display: grid; place-items: center; font: 700 15px 'Space Grotesk', sans-serif; flex: none; }
.who { flex: 1; display: grid; gap: 3px; } .who b { font-size: 14px; } .who .pill { justify-self: start; }
.out { background: none; border: 1px solid #333; color: inherit; border-radius: 10px; width: 40px; height: 40px; cursor: pointer; display: grid; place-items: center; flex: none; }
.main { display: flex; flex-direction: column; min-width: 0; }
.top { display: flex; align-items: center; gap: 12px; padding: 14px clamp(16px, 3vw, 36px); border-bottom: 1px solid var(--line); background: var(--panel); position: sticky; top: 0; z-index: 5; }
.hamb { display: none; background: none; border: 1px solid var(--line); border-radius: 10px; width: 42px; height: 42px; cursor: pointer; }
.crumb { display: flex; align-items: center; gap: 8px; font-weight: 600; }
.src { margin-left: auto; font-size: 13px; font-weight: 600; text-decoration: none; padding: 8px 12px; border-radius: 999px; border: 1px solid var(--line); }
.switching { background: var(--mint); color: #0b0b0b; text-align: center; padding: 8px; font-weight: 600; font-size: 13px; }
.content { padding: clamp(18px, 3vw, 36px); max-width: 1200px; width: 100%; }
@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; }
  aside { position: fixed; inset: 0 auto 0 0; width: 280px; z-index: 20; transform: translateX(-100%); transition: transform .25s; }
  .open aside { transform: none; box-shadow: 0 0 0 100vmax #0006; }
  .hamb { display: block; }
}`,
})
export class Shell {
  s = inject(Session);
  me = this.s.me;
  menu = signal(false);
  pick = signal(false);
  switching = signal(false);

  private san = inject(DomSanitizer);
  /** Static, trusted icon markup only. */
  private ico = (p: string): SafeHtml => this.san.bypassSecurityTrustHtml(ico(p));
  nav: { path: string; label: string; icon: SafeHtml; need?: Permission }[] = [
    { path: 'dashboard', label: 'Dashboard', icon: this.ico('<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>') },
    { path: 'assistant', label: 'AI assistant', icon: this.ico('<path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'), need: 'ai:chat' },
    { path: 'knowledge', label: 'Knowledge base', icon: this.ico('<path d="M4 4h11a3 3 0 013 3v13H7a3 3 0 01-3-3z"/><path d="M8 9h6M8 13h6"/>'), need: 'docs:read' },
    { path: 'members', label: 'Members', icon: this.ico('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 015.5 5"/>'), need: 'members:read' },
    { path: 'audit', label: 'Audit log', icon: this.ico('<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>'), need: 'audit:read' },
    { path: 'security', label: 'How it works', icon: this.ico('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>') },
  ];

  async switch(orgId: string) {
    this.pick.set(false);
    if (orgId === this.me()?.org.id) return;
    this.switching.set(true);
    try { await this.s.switchOrg(orgId); } finally { this.switching.set(false); }
  }
}

function ico(paths: string) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

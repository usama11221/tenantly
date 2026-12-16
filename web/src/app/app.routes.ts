import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Session } from './core/session';

const authed: CanActivateFn = async () => {
  const s = inject(Session);
  const r = inject(Router);
  if (!s.token()) return r.parseUrl('/login');
  if (!s.me()) {
    try { await s.load(); } catch { s.logout(); return false; }
  }
  return true;
};

const allow = (p: Parameters<Session['can']>[0]): CanActivateFn => () => inject(Session).can(p) || inject(Router).parseUrl('/app/dashboard');

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', loadComponent: () => import('./pages/login').then((m) => m.LoginPage) },
  {
    path: 'app',
    canActivate: [authed],
    loadComponent: () => import('./pages/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage) },
      { path: 'knowledge', loadComponent: () => import('./pages/knowledge').then((m) => m.KnowledgePage) },
      { path: 'assistant', loadComponent: () => import('./pages/assistant').then((m) => m.AssistantPage) },
      { path: 'members', loadComponent: () => import('./pages/members').then((m) => m.MembersPage) },
      { path: 'audit', canActivate: [allow('audit:read')], loadComponent: () => import('./pages/audit').then((m) => m.AuditPage) },
      { path: 'security', loadComponent: () => import('./pages/security').then((m) => m.SecurityPage) },
    ],
  },
  { path: '**', redirectTo: 'login' },
];

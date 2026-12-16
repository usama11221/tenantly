import { Component } from '@angular/core';

@Component({
  selector: 'security-page',
  template: `
<div class="page-head"><div><h1>How it works</h1><p>The architecture behind this demo, and how it keeps every tenant's data separate.</p></div>
<a class="btn p" href="https://github.com/usama11221/tenantly" target="_blank" rel="noopener">Read the code ↗</a></div>

<div class="flow card">
  @for (s of steps; track s[0]; let i = $index) {
    <div class="st" [style.animation-delay]="i * 120 + 'ms'"><span class="n">{{ i + 1 }}</span><div><b>{{ s[0] }}</b><p>{{ s[1] }}</p></div></div>
  }
</div>

<div class="grid">
  @for (c of cards; track c[0]) { <div class="card"><h3>{{ c[0] }}</h3><p>{{ c[1] }}</p></div> }
</div>

<div class="card stack">
  <h3>Stack</h3>
  <div class="chips">@for (t of stack; track t) { <span class="pill">{{ t }}</span> }</div>
  <p class="muted">The demo runs on Render's free tier with an in-memory database that reseeds on restart. Set <code>DATABASE_URL</code> to switch to PostgreSQL with no code changes.</p>
</div>`,
  styles: `
.flow { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; background: #0b0b0b; color: #f2f2f2; border: 0; }
.st { display: grid; gap: 10px; align-content: start; padding: 6px; animation: up .5s both cubic-bezier(.2,.7,.2,1); }
@keyframes up { from { opacity: 0; transform: translateY(10px); } }
.n { width: 32px; height: 32px; border-radius: 50%; background: #b8f5d0; color: #0b0b0b; display: grid; place-items: center; font-weight: 700; }
.st b { display: block; margin-bottom: 4px; } .st p { margin: 0; font-size: 13px; opacity: .75; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
h3 { font-size: 18px; margin-bottom: 8px; } .grid p { margin: 0; color: var(--mute); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
code { background: var(--soft); padding: 1px 6px; border-radius: 6px; font-size: 13px; }
@media (max-width: 900px) { .flow { grid-template-columns: 1fr; } .grid { grid-template-columns: 1fr; } }
`,
})
export class SecurityPage {
  steps = [
    ['Request', 'The Angular app sends a JWT that names the user and their current organization.'],
    ['Verify', 'A global guard verifies the token and rate limits the request.'],
    ['Resolve tenant', 'The guard loads the live membership from the database. Removed users are rejected even with a valid token.'],
    ['Authorize', 'The route\'s permission is checked against the current role, so role changes apply instantly.'],
    ['Scoped query', 'Every service query filters by orgId. AI retrieval only searches this org\'s documents.'],
  ];
  cards = [
    ['Tenant isolation, tested', 'End-to-end tests prove that one tenant gets a 404 for another tenant\'s document IDs, and that the AI never cites another tenant\'s documents.'],
    ['RBAC from one source', 'Permissions live in one map on the server. The UI reads them from /auth/me to show or lock features, and the API enforces them on every route.'],
    ['Grounded AI with sources', 'Keyword retrieval (BM25-style) picks the top documents, and the LLM is told to answer only from them and cite [1], [2]. With no API key it falls back to extractive answers.'],
    ['Guardrails for cost', 'Per-workspace monthly AI quotas, per-route rate limits, input validation and length caps on every request.'],
  ];
  stack = ['Angular 20 · signals · zoneless', 'NestJS 11', 'TypeORM', 'PostgreSQL / SQLite', 'JWT', 'class-validator', 'Swagger / OpenAPI', 'Jest + Supertest', 'Gemini / Groq', 'GitHub Actions', 'GitHub Pages', 'Render'];
}

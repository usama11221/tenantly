import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { errorText } from '../core/http';
import { Doc } from '../core/models';
import { Session } from '../core/session';

@Component({
  selector: 'knowledge-page',
  imports: [FormsModule],
  template: `
<div class="page-head">
  <div><h1>Knowledge base</h1><p>Documents the AI assistant answers from. Only people in {{ s.me()?.org?.name }} can see them.</p></div>
  @if (s.can('docs:write')) { <button class="btn p" (click)="edit(null)">+ New document</button> }
  @else { <span class="lock">🔒 Viewers can read but not create documents</span> }
</div>

<div class="bar">
  <input class="input" placeholder="Search documents…" [(ngModel)]="q" aria-label="Search documents">
  <div class="cats">
    @for (c of cats(); track c) { <button class="btn sm" [class.p]="cat() === c" [class.ghost]="cat() !== c" (click)="cat.set(c)">{{ c }}</button> }
  </div>
</div>
@if (seed()) { <p class="sample">Sample company documents for the demo.</p> }

<div class="docs">
  @for (d of shown(); track d.id) {
    <button class="card doc" (click)="edit(d)">
      <span class="pill">{{ d.category }}</span>
      <h3>{{ d.title }}</h3>
      <p>{{ d.body.slice(0, 150) }}{{ d.body.length > 150 ? '…' : '' }}</p>
      <small>{{ d.authorName }} · updated {{ d.updatedAt.slice(0, 10) }}</small>
    </button>
  } @empty {
    <div class="card empty">
      <h3>No documents yet</h3>
      <p class="muted">Add your first document, for example a refund policy or an onboarding guide, then ask the AI assistant about it.</p>
      @if (s.can('docs:write')) { <button class="btn p" (click)="edit(null)">+ New document</button> }
    </div>
  }
</div>

@if (open()) {
  <div class="scrim" (click)="close()"></div>
  <aside class="drawer" role="dialog" aria-label="Document editor">
    <div class="dh"><h2>{{ draft.id ? (canWrite() ? 'Edit document' : draft.title) : 'New document' }}</h2><button class="btn sm ghost" (click)="close()">Close</button></div>
    @if (canWrite()) {
      <label class="field">Title<input class="input" [(ngModel)]="draft.title"></label>
      <label class="field">Category<input class="input" [(ngModel)]="draft.category" list="cats"></label>
      <datalist id="cats">@for (c of cats().slice(1); track c) { <option [value]="c"></option> }</datalist>
      <label class="field">Content<textarea class="input" [(ngModel)]="draft.body"></textarea></label>
    } @else {
      <span class="pill">{{ draft.category }}</span>
      <p class="read">{{ draft.body }}</p>
      <p class="lock">🔒 Read-only for your role</p>
    }
    @if (err()) { <div class="err">{{ err() }}</div> }
    <div class="acts">
      @if (canWrite()) { <button class="btn p" (click)="save()" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save' }}</button> }
      @if (draft.id && s.can('docs:delete')) { <button class="btn danger" (click)="remove()" [disabled]="busy()">{{ confirm() ? 'Click again to delete' : 'Delete' }}</button> }
      @else if (draft.id && canWrite()) { <span class="lock">🔒 Only admins can delete</span> }
    </div>
  </aside>
}`,
  styles: `
.bar { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 8px; } .bar .input { max-width: 340px; }
.cats { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.docs { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 14px; margin-top: 12px; }
.doc { text-align: left; cursor: pointer; display: grid; gap: 8px; align-content: start; transition: transform .2s, border-color .2s; }
.doc:hover { transform: translateY(-3px); border-color: var(--go); }
.doc h3 { font-size: 19px; } .doc p { margin: 0; color: var(--mute); font-size: 14px; } .doc small { color: var(--mute); font-size: 12px; } .doc .pill { justify-self: start; }
.empty { grid-column: 1 / -1; text-align: center; display: grid; gap: 10px; justify-items: center; padding: 40px; }
.scrim { position: fixed; inset: 0; background: #0006; z-index: 30; animation: fade .2s; }
.drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(560px, 100%); background: var(--panel); z-index: 31; padding: 24px; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; animation: slide .25s cubic-bezier(.2,.7,.2,1); }
.dh { display: flex; justify-content: space-between; align-items: center; gap: 12px; } .dh h2 { font-size: 22px; }
.read { white-space: pre-wrap; line-height: 1.7; margin: 0; }
.acts { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: auto; }
@keyframes slide { from { transform: translateX(40px); opacity: 0; } } @keyframes fade { from { opacity: 0; } }
`,
})
export class KnowledgePage implements OnInit {
  s = inject(Session);
  private api = inject(Api);
  docs = signal<Doc[]>([]);
  q = '';
  cat = signal('All');
  open = signal(false);
  busy = signal(false);
  confirm = signal(false);
  err = signal('');
  draft: Partial<Doc> = {};

  cats = computed(() => ['All', ...new Set(this.docs().map((d) => d.category))]);
  seed = computed(() => this.docs().some((d) => d.authorName && ['Ava Owner', 'Grace Owner'].includes(d.authorName)));
  shown = () => {
    const q = this.q.toLowerCase();
    return this.docs().filter((d) => (this.cat() === 'All' || d.category === this.cat()) && (!q || (d.title + ' ' + d.body).toLowerCase().includes(q)));
  };
  canWrite = () => this.s.can('docs:write');

  async ngOnInit() { await this.reload(); }
  async reload() { this.docs.set(await this.api.docs()); }

  edit(d: Doc | null) {
    this.draft = d ? { ...d } : { title: '', category: 'General', body: '' };
    this.err.set(''); this.confirm.set(false); this.open.set(true);
  }
  close() { this.open.set(false); }

  async save() {
    this.busy.set(true); this.err.set('');
    try {
      const { title, category, body } = this.draft;
      this.draft.id ? await this.api.updateDoc(this.draft.id, { title, category, body }) : await this.api.createDoc({ title, category, body });
      await this.reload(); this.close();
    } catch (e) { this.err.set(errorText(e)); } finally { this.busy.set(false); }
  }

  async remove() {
    if (!this.confirm()) { this.confirm.set(true); return; }
    this.busy.set(true);
    try { await this.api.deleteDoc(this.draft.id!); await this.reload(); this.close(); }
    catch (e) { this.err.set(errorText(e)); } finally { this.busy.set(false); }
  }
}

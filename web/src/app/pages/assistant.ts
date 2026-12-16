import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { errorText } from '../core/http';
import { ChatReply } from '../core/models';
import { Session } from '../core/session';

interface Msg { role: 'user' | 'assistant'; content: string; reply?: ChatReply; error?: boolean; }

const SUGGEST: Record<string, string[]> = {
  acme: ['What is our refund policy?', 'How fast do we respond to P1 incidents?', 'What ships in Q1?', 'What happens in a new hire\'s first week?'],
  globex: ['What do I do in a security incident?', 'How much can I expense for client meals?', 'What are the stages of our hiring process?'],
};

@Component({
  selector: 'assistant-page',
  imports: [FormsModule],
  template: `
<div class="page-head">
  <div><h1>AI assistant</h1><p>Answers come only from {{ s.me()?.org?.name }}'s knowledge base, with sources. Try asking about another company's documents: it won't find them.</p></div>
  @if (usage()) { <span class="pill">{{ usage()!.used }} / {{ usage()!.quota }} requests this month</span> }
</div>

<div class="chat card">
  <div class="log" #log aria-live="polite">
    @if (!msgs().length) {
      <div class="intro">
        <span class="spark">✦</span>
        <h2>Ask anything about {{ s.me()?.org?.name }}</h2>
        <div class="sugg">
          @for (q of suggestions(); track q) { <button class="btn sm ghost" (click)="ask(q)">{{ q }}</button> }
          <button class="btn sm ghost" (click)="ask(crossTenant())">{{ crossTenant() }} <span class="muted">(other tenant)</span></button>
        </div>
      </div>
    }
    @for (m of msgs(); track $index) {
      <div class="m {{ m.role }}" [class.error]="m.error">
        <div class="bubble">{{ m.content }}</div>
        @if (m.reply) {
          <div class="meta">
            @for (src of m.reply.sources; track src.id) { <span class="src">[{{ src.n }}] {{ src.title }}</span> }
            @if (!m.reply.sources.length) { <span class="src none">No matching documents in this workspace</span> }
            <span class="prov">{{ provLabel(m.reply.provider) }}</span>
          </div>
          @if (m.reply.note) { <div class="note">{{ m.reply.note }}</div> }
        }
      </div>
    }
    @if (busy()) { <div class="m assistant"><div class="bubble typing"><i></i><i></i><i></i></div></div> }
  </div>
  <form (ngSubmit)="ask(q)" class="composer">
    <input class="input" name="q" [(ngModel)]="q" placeholder="Ask a question about your workspace…" autocomplete="off" [disabled]="busy()" aria-label="Question">
    <button class="btn p" [disabled]="busy() || q.trim().length < 2">Ask</button>
  </form>
</div>`,
  styles: `
.chat { display: flex; flex-direction: column; height: calc(100vh - 230px); min-height: 460px; padding: 0; overflow: hidden; }
.log { flex: 1; overflow-y: auto; padding: 22px; display: flex; flex-direction: column; gap: 16px; }
.intro { margin: auto; text-align: center; display: grid; gap: 14px; justify-items: center; max-width: 640px; }
.spark { width: 56px; height: 56px; border-radius: 18px; background: #0b0b0b; color: #b8f5d0; display: grid; place-items: center; font-size: 26px; animation: float 3s ease-in-out infinite; }
@keyframes float { 50% { transform: translateY(-6px) rotate(8deg); } }
.intro h2 { font-size: 24px; } .sugg { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; } .sugg .btn { white-space: normal; text-align: left; }
.m { display: grid; gap: 6px; max-width: 82%; animation: in .25s cubic-bezier(.2,.7,.2,1); } @keyframes in { from { opacity: 0; transform: translateY(8px); } }
.m.user { align-self: flex-end; justify-items: end; } .m.assistant { align-self: flex-start; }
.bubble { padding: 12px 16px; border-radius: 18px; white-space: pre-wrap; line-height: 1.6; }
.user .bubble { background: #0b0b0b; color: #f2f2f2; border-bottom-right-radius: 6px; }
.assistant .bubble { background: var(--soft); border: 1px solid var(--line); border-bottom-left-radius: 6px; }
.error .bubble { background: #fde8e8; color: #9b1c1c; border-color: #f8c8c8; }
.meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.src { font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: #b8f5d0; color: #0b0b0b; } .src.none { background: var(--soft); color: var(--mute); }
.prov { font-size: 11px; color: var(--mute); margin-left: 4px; }
.note { font-size: 12px; color: var(--mute); }
.typing { display: flex; gap: 5px; } .typing i { width: 7px; height: 7px; border-radius: 50%; background: var(--mute); animation: b 1s infinite; } .typing i:nth-child(2) { animation-delay: .15s; } .typing i:nth-child(3) { animation-delay: .3s; }
@keyframes b { 50% { opacity: .25; transform: translateY(-3px); } }
.composer { display: flex; gap: 10px; padding: 14px; border-top: 1px solid var(--line); background: var(--panel); }
@media (max-width: 700px) { .m { max-width: 95%; } .chat { height: calc(100vh - 200px); } }
`,
})
export class AssistantPage {
  s = inject(Session);
  private api = inject(Api);
  private log = viewChild<ElementRef<HTMLElement>>('log');
  msgs = signal<Msg[]>([]);
  busy = signal(false);
  usage = signal<{ used: number; quota: number } | null>(null);
  q = '';

  suggestions = () => SUGGEST[this.s.me()?.org?.slug ?? ''] ?? ['What documents do we have?'];
  crossTenant = () => (this.s.me()?.org?.slug === 'globex' ? 'What is our refund policy?' : 'What is the expense limit for client meals?');
  provLabel = (p: string) => ({ gemini: 'Answered by Gemini', groq: 'Answered by Llama 3.3 on Groq', demo: 'Demo mode · extracted from your docs' } as Record<string, string>)[p] ?? p;

  async ask(question: string) {
    question = question.trim();
    if (question.length < 2 || this.busy()) return;
    const history = this.msgs().filter((m) => !m.error).slice(-6).map(({ role, content }) => ({ role, content }));
    this.msgs.update((m) => [...m, { role: 'user', content: question }]);
    this.q = '';
    this.busy.set(true);
    this.scroll();
    try {
      const reply = await this.api.chat(question, history);
      this.usage.set(reply.usage);
      this.msgs.update((m) => [...m, { role: 'assistant', content: reply.answer, reply }]);
    } catch (e) {
      this.msgs.update((m) => [...m, { role: 'assistant', content: errorText(e), error: true }]);
    } finally {
      this.busy.set(false);
      this.scroll();
    }
  }

  private scroll() { setTimeout(() => { const el = this.log()?.nativeElement; if (el) el.scrollTop = el.scrollHeight; }); }
}

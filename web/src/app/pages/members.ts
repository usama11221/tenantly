import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { errorText } from '../core/http';
import { Member, Role } from '../core/models';
import { Session } from '../core/session';

@Component({
  selector: 'members-page',
  imports: [FormsModule],
  template: `
<div class="page-head">
  <div><h1>Members</h1><p>People in {{ s.me()?.org?.name }} and their roles. Role changes apply instantly, even to people who are signed in.</p></div>
  @if (manage()) { <button class="btn p" (click)="inviting.set(!inviting())">{{ inviting() ? 'Cancel' : '+ Invite member' }}</button> }
  @else { <span class="lock">🔒 Only owners and admins can manage members</span> }
</div>

@if (inviting()) {
  <form class="card invite" (ngSubmit)="invite()">
    <label class="field">Name<input class="input" name="n" [(ngModel)]="form.name" required></label>
    <label class="field">Email<input class="input" name="e" type="email" [(ngModel)]="form.email" required></label>
    <label class="field">Role<select class="input" name="r" [(ngModel)]="form.role">@for (r of roles; track r) { <option [value]="r">{{ r }}</option> }</select></label>
    <label class="field">Initial password<input class="input" name="p" type="password" [(ngModel)]="form.password" autocomplete="new-password" placeholder="8+ characters"></label>
    <button class="btn p" [disabled]="busy()">Add member</button>
    <p class="sample full">In production this would send an email invite link. The demo sets a password directly.</p>
  </form>
}
@if (msg()) { <div [class]="msgOk() ? 'ok' : 'err'">{{ msg() }}</div> }

<div class="card list">
  <table>
    <thead><tr><th>Member</th><th>Role</th><th>Joined</th>@if (manage()) { <th></th> }</tr></thead>
    <tbody>
      @for (m of members(); track m.id) {
        <tr>
          <td><div class="mem"><span class="av">{{ m.name[0] }}</span><span class="nm"><b>{{ m.name }}@if (m.userId === s.me()?.user?.id) { <span class="you">you</span> }</b><small>{{ m.email }}</small></span></div></td>
          <td>
            @if (manage() && m.role !== 'owner' && m.userId !== s.me()?.user?.id) {
              <select class="input sel" [ngModel]="m.role" (ngModelChange)="setRole(m, $event)" [attr.aria-label]="'Role for ' + m.name">
                @for (r of roles; track r) { <option [value]="r">{{ r }}</option> }
              </select>
            } @else { <span class="pill role-{{ m.role }}">{{ m.role }}</span> }
          </td>
          <td class="muted">{{ m.joinedAt.slice(0, 10) }}</td>
          @if (manage()) {
            <td class="r">@if (m.role !== 'owner' && m.userId !== s.me()?.user?.id) { <button class="btn sm danger" (click)="remove(m)">{{ confirmId() === m.id ? 'Confirm' : 'Remove' }}</button> }</td>
          }
        </tr>
      }
    </tbody>
  </table>
</div>

<div class="card matrix">
  <h3>Role permissions</h3>
  <div class="scroll"><table>
    <thead><tr><th></th>@for (r of allRoles; track r) { <th><span class="pill role-{{ r }}">{{ r }}</span></th> }</tr></thead>
    <tbody>@for (row of matrix; track row[0]) { <tr><td>{{ row[0] }}</td>@for (v of row.slice(1); track $index) { <td class="c">{{ v ? '✓' : '–' }}</td> }</tr> }</tbody>
  </table></div>
</div>`,
  styles: `
.invite { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) auto; gap: 12px; align-items: end; margin-bottom: 14px; }
.invite .full { grid-column: 1 / -1; margin: 0; }
.ok, .err { margin-bottom: 14px; }
.list { padding: 6px 0; margin-bottom: 14px; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: 12px; color: var(--mute); font-weight: 600; padding: 10px 18px; }
td { padding: 12px 18px; border-top: 1px solid var(--line); vertical-align: middle; }
.mem { display: flex; align-items: center; gap: 12px; }
.av { width: 36px; height: 36px; border-radius: 50%; background: var(--mint); color: #0b0b0b; display: grid; place-items: center; font: 700 15px 'Space Grotesk', sans-serif; flex: none; }
.nm { display: grid; } .nm small { color: var(--mute); font-size: 13px; }
.you { font-size: 11px; background: var(--soft); border-radius: 999px; padding: 1px 8px; margin-left: 6px; font-weight: 600; }
.sel { min-height: 36px; padding: 4px 10px; width: auto; font-size: 14px; }
.r { text-align: right; }
.matrix h3 { font-size: 18px; margin-bottom: 10px; } .matrix td, .matrix th { padding: 8px 12px; } .c { text-align: center; font-weight: 600; }
.scroll { overflow-x: auto; }
@media (max-width: 800px) { .invite { grid-template-columns: 1fr; } thead { display: none; } tr { display: grid; padding: 8px 0; } td { border: 0; padding: 6px 18px; } tbody tr { border-top: 1px solid var(--line); } .matrix thead { display: table-header-group; } .matrix tr { display: table-row; } .matrix td { padding: 8px 12px; } }
`,
})
export class MembersPage implements OnInit {
  s = inject(Session);
  private api = inject(Api);
  members = signal<Member[]>([]);
  inviting = signal(false);
  busy = signal(false);
  msg = signal('');
  msgOk = signal(true);
  confirmId = signal<string | null>(null);
  roles: Role[] = ['admin', 'member', 'viewer'];
  allRoles: Role[] = ['owner', 'admin', 'member', 'viewer'];
  form = { name: '', email: '', role: 'member' as Role, password: '' };
  manage = () => this.s.can('members:manage');
  matrix: [string, ...boolean[]][] = [
    ['Read documents', true, true, true, true],
    ['Ask the AI assistant', true, true, true, true],
    ['Create & edit documents', true, true, true, false],
    ['Delete documents', true, true, false, false],
    ['Manage members', true, true, false, false],
    ['View audit log', true, true, false, false],
    ['Organization settings', true, false, false, false],
  ];

  async ngOnInit() { await this.reload(); }
  async reload() { this.members.set(await this.api.members()); }
  private say(t: string, ok = true) { this.msg.set(t); this.msgOk.set(ok); setTimeout(() => this.msg.set(''), 4000); }

  async invite() {
    this.busy.set(true);
    try {
      await this.api.invite({ ...this.form, password: this.form.password || undefined });
      this.say(`${this.form.name} added as ${this.form.role}.`);
      this.form = { name: '', email: '', role: 'member', password: '' };
      this.inviting.set(false);
      await this.reload();
    } catch (e) { this.say(errorText(e), false); } finally { this.busy.set(false); }
  }

  async setRole(m: Member, role: Role) {
    try { await this.api.setRole(m.id, role); this.say(`${m.name} is now ${role}.`); await this.reload(); }
    catch (e) { this.say(errorText(e), false); await this.reload(); }
  }

  async remove(m: Member) {
    if (this.confirmId() !== m.id) { this.confirmId.set(m.id); return; }
    try { await this.api.removeMember(m.id); this.say(`${m.name} removed.`); this.confirmId.set(null); await this.reload(); }
    catch (e) { this.say(errorText(e), false); }
  }
}

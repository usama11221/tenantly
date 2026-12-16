import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configure } from '../src/bootstrap';

process.env.AI_PROVIDER = 'demo';

describe('Tenantly API (e2e)', () => {
  let app: INestApplication;
  const tokens: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const login = async (email: string) => (await http().post('/api/auth/login').send({ email, password: 'demo1234' }).expect(200)).body.token as string;
  const as = (who: string) => ({ Authorization: `Bearer ${tokens[who]}` });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configure(mod.createNestApplication());
    await app.init();
    for (const who of ['owner@acme.test', 'admin@acme.test', 'member@acme.test', 'viewer@acme.test', 'owner@globex.test', 'consultant@demo.test']) tokens[who] = await login(who);
  });
  afterAll(() => app.close());

  describe('authentication', () => {
    it('rejects wrong passwords', () => http().post('/api/auth/login').send({ email: 'owner@acme.test', password: 'nope1234' }).expect(401));
    it('rejects requests without a token', () => http().get('/api/docs').expect(401));
    it('returns role and permissions for the current org', async () => {
      const me = (await http().get('/api/auth/me').set(as('viewer@acme.test')).expect(200)).body;
      expect(me.org.name).toBe('Acme Corp');
      expect(me.role).toBe('viewer');
      expect(me.permissions).not.toContain('docs:write');
    });
  });

  describe('tenant isolation', () => {
    it('only lists documents from your own organization', async () => {
      const acme = (await http().get('/api/docs').set(as('owner@acme.test'))).body.map((d: any) => d.title);
      const globex = (await http().get('/api/docs').set(as('owner@globex.test'))).body.map((d: any) => d.title);
      expect(acme).toContain('Refund policy');
      expect(acme).not.toContain('Expense policy');
      expect(globex).toContain('Expense policy');
      expect(globex).not.toContain('Refund policy');
    });

    it('returns 404 for another tenant\'s document id, even if you know it', async () => {
      const globexDoc = (await http().get('/api/docs').set(as('owner@globex.test'))).body[0];
      await http().get(`/api/docs/${globexDoc.id}`).set(as('owner@acme.test')).expect(404);
      await http().patch(`/api/docs/${globexDoc.id}`).set(as('owner@acme.test')).send({ title: 'pwned' }).expect(404);
      await http().delete(`/api/docs/${globexDoc.id}`).set(as('owner@acme.test')).expect(404);
    });

    it('the AI assistant never cites another tenant\'s documents', async () => {
      const r = (await http().post('/api/ai/chat').set(as('owner@acme.test')).send({ question: 'What is the expense policy for client meals?' }).expect(200)).body;
      expect(r.sources.map((s: any) => s.title)).not.toContain('Expense policy');
      expect(r.answer).toMatch(/couldn't find/i);
    });

    it('blocks switching into an organization you do not belong to', async () => {
      const globexId = (await http().get('/api/auth/me').set(as('owner@globex.test'))).body.org.id;
      await http().post('/api/auth/switch').set(as('owner@acme.test')).send({ orgId: globexId }).expect(403);
    });

    it('lets a multi-org user switch and see the other tenant', async () => {
      const me = (await http().get('/api/auth/me').set(as('consultant@demo.test'))).body;
      expect(me.memberships).toHaveLength(2);
      const other = me.memberships.find((m: any) => m.orgId !== me.org.id);
      const { token } = (await http().post('/api/auth/switch').set(as('consultant@demo.test')).send({ orgId: other.orgId }).expect(200)).body;
      const me2 = (await http().get('/api/auth/me').set({ Authorization: `Bearer ${token}` })).body;
      expect(me2.org.id).toBe(other.orgId);
      expect(me2.role).toBe(other.role);
    });
  });

  describe('RBAC', () => {
    it('viewers cannot create documents', () =>
      http().post('/api/docs').set(as('viewer@acme.test')).send({ title: 'Nope', body: 'Viewers are read only.' }).expect(403));

    it('members can create but not delete documents', async () => {
      const d = (await http().post('/api/docs').set(as('member@acme.test')).send({ title: 'Team notes', body: 'Weekly sync is on Mondays.' }).expect(201)).body;
      await http().delete(`/api/docs/${d.id}`).set(as('member@acme.test')).expect(403);
      await http().delete(`/api/docs/${d.id}`).set(as('owner@acme.test')).expect(200);
    });

    it('members cannot manage members or read the audit log', async () => {
      await http().post('/api/members').set(as('member@acme.test')).send({ email: 'x@acme.test', name: 'X', role: 'viewer', password: 'password1' }).expect(403);
      await http().get('/api/audit').set(as('member@acme.test')).expect(403);
    });

    it('role changes apply immediately, without a new token', async () => {
      const members = (await http().get('/api/members').set(as('owner@acme.test'))).body;
      const viewer = members.find((m: any) => m.email === 'viewer@acme.test');
      await http().patch(`/api/members/${viewer.id}`).set(as('owner@acme.test')).send({ role: 'member' }).expect(200);
      await http().post('/api/docs').set(as('viewer@acme.test')).send({ title: 'Now allowed', body: 'Promoted to member just now.' }).expect(201);
      await http().patch(`/api/members/${viewer.id}`).set(as('owner@acme.test')).send({ role: 'viewer' }).expect(200);
    });

    it('nobody can change or remove the owner', async () => {
      const members = (await http().get('/api/members').set(as('owner@acme.test'))).body;
      const owner = members.find((m: any) => m.role === 'owner');
      await http().delete(`/api/members/${owner.id}`).set(as('admin@acme.test')).expect(403);
      await http().patch(`/api/members/${owner.id}`).set(as('admin@acme.test')).send({ role: 'viewer' }).expect(403);
    });

    it('records actions in the audit log', async () => {
      const log = (await http().get('/api/audit').set(as('owner@acme.test')).expect(200)).body.map((l: any) => l.action);
      expect(log).toEqual(expect.arrayContaining(['member.role_change', 'doc.create', 'doc.delete', 'ai.chat']));
    });
  });

  describe('validation', () => {
    it('rejects unknown fields and bad input', async () => {
      await http().post('/api/docs').set(as('owner@acme.test')).send({ title: 'x', body: 'short', orgId: 'hack' }).expect(400);
    });
  });
});

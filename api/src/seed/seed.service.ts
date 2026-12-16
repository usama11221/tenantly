import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { AuditLog, Document, Membership, Organization, User } from '../entities';
import { DEMO_DOCS, DEMO_ORGS, DEMO_PASSWORD, DEMO_USERS } from './seed.data';

/** Seeds two demo tenants on first boot so the live demo is instantly explorable. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private log = new Logger('Seed');
  constructor(private ds: DataSource) {}

  async onApplicationBootstrap() {
    if (process.env.SEED === 'false') return;
    if (await this.ds.getRepository(Organization).count()) return;
    await this.seed();
  }

  async seed() {
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    await this.ds.transaction(async (m) => {
      const orgs: Record<string, Organization> = {};
      for (const o of DEMO_ORGS) orgs[o.key] = await m.save(m.create(Organization, o));
      for (const u of DEMO_USERS) {
        const user = await m.save(m.create(User, { email: u.email, name: u.name, passwordHash: hash }));
        for (const [key, role] of u.orgs) await m.save(m.create(Membership, { userId: user.id, orgId: orgs[key].id, role }));
      }
      for (const [key, docs] of Object.entries(DEMO_DOCS)) {
        const owner = DEMO_USERS.find((u) => u.orgs.some(([k, r]) => k === key && r === 'owner'))!;
        for (const d of docs) await m.save(m.create(Document, { ...d, orgId: orgs[key].id, authorId: 'seed', authorName: owner.name }));
        await m.save(m.create(AuditLog, { orgId: orgs[key].id, actorId: 'system', actorName: 'System', action: 'org.seeded', target: `${docs.length} documents` }));
      }
    });
    this.log.log('Demo data seeded (Acme Corp, Globex Inc)');
  }
}

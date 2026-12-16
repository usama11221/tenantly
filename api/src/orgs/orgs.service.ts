import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { AiService } from '../ai/ai.service';
import { AuditService } from '../audit/audit.service';
import { Role } from '../common/roles';
import { TenantContext } from '../common/tenant';
import { Document, Membership, User } from '../entities';
import { InviteDto } from './members.dto';

@Injectable()
export class OrgsService {
  constructor(
    private audit: AuditService,
    private ai: AiService,
    @InjectRepository(Membership) private memberships: Repository<Membership>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Document) private docs: Repository<Document>,
  ) {}

  async members(orgId: string) {
    const rows = await this.memberships.find({ where: { orgId }, order: { createdAt: 'ASC' } });
    return rows.map((m) => ({ id: m.id, userId: m.userId, name: m.user.name, email: m.user.email, role: m.role, joinedAt: m.createdAt }));
  }

  async invite(t: TenantContext, dto: InviteDto) {
    const email = dto.email.toLowerCase();
    let user = await this.users.findOne({ where: { email } });
    if (!user) {
      if (!dto.password) throw new BadRequestException('New users need an initial password');
      user = await this.users.save(this.users.create({ email, name: dto.name, passwordHash: await bcrypt.hash(dto.password, 10) }));
    }
    if (await this.memberships.exist({ where: { userId: user.id, orgId: t.orgId } })) throw new BadRequestException('Already a member');
    const m = await this.memberships.save(this.memberships.create({ userId: user.id, orgId: t.orgId, role: dto.role }));
    await this.audit.record(t, 'member.invite', `${email} as ${dto.role}`);
    return { id: m.id };
  }

  private async target(t: TenantContext, id: string) {
    // Scoped by orgId: an id from another tenant simply isn't found.
    const m = await this.memberships.findOne({ where: { id, orgId: t.orgId } });
    if (!m) throw new NotFoundException('Member not found');
    if (m.role === Role.Owner) throw new ForbiddenException('The owner cannot be changed or removed');
    if (m.userId === t.userId) throw new ForbiddenException('You cannot change your own role');
    return m;
  }

  async updateRole(t: TenantContext, id: string, role: Role) {
    const m = await this.target(t, id);
    const from = m.role;
    m.role = role;
    await this.memberships.save(m);
    await this.audit.record(t, 'member.role_change', `${m.user.email}: ${from} → ${role}`);
    return { ok: true };
  }

  async remove(t: TenantContext, id: string) {
    const m = await this.target(t, id);
    await this.memberships.delete({ id: m.id, orgId: t.orgId });
    await this.audit.record(t, 'member.remove', m.user.email);
    return { ok: true };
  }

  async stats(t: TenantContext) {
    const [docs, members, usage] = await Promise.all([
      this.docs.count({ where: { orgId: t.orgId } }),
      this.memberships.count({ where: { orgId: t.orgId } }),
      this.ai.usage(t.orgId),
    ]);
    return { docs, members, ai: usage };
  }
}

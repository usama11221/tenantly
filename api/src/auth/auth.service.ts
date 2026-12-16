import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS, Role } from '../common/roles';
import { TenantContext } from '../common/tenant';
import { Membership, Organization, User } from '../entities';
import { LoginDto, RegisterDto } from './auth.dto';

const COLORS = ['#b8f5d0', '#ffd6a5', '#cdb4ff', '#a0e7ff', '#ffadad', '#fdffb6'];
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 40) || 'org';

@Injectable()
export class AuthService {
  constructor(
    private ds: DataSource,
    private jwt: JwtService,
    private audit: AuditService,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Membership) private memberships: Repository<Membership>,
  ) {}

  private sign(userId: string, orgId: string) {
    return this.jwt.signAsync({ sub: userId, orgId });
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ where: { email: dto.email.toLowerCase() }, select: ['id', 'name', 'email', 'passwordHash'] });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException('Wrong email or password');
    const first = await this.memberships.findOne({ where: { userId: user.id }, order: { createdAt: 'ASC' } });
    if (!first) throw new ForbiddenException('This user has no organization');
    await this.audit.record({ orgId: first.orgId, userId: user.id, userName: user.name }, 'auth.login');
    return { token: await this.sign(user.id, first.orgId) };
  }

  /** Creates a user, a brand-new organization and an owner membership in one transaction. */
  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.users.exist({ where: { email } })) throw new ConflictException('Email already registered');
    const { user, org } = await this.ds.transaction(async (m) => {
      let slug = slugify(dto.orgName);
      if (await m.exists(Organization, { where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
      const org = await m.save(m.create(Organization, { name: dto.orgName, slug, color: COLORS[Math.floor(Math.random() * COLORS.length)] }));
      const user = await m.save(m.create(User, { email, name: dto.name, passwordHash: await bcrypt.hash(dto.password, 10) }));
      await m.save(m.create(Membership, { userId: user.id, orgId: org.id, role: Role.Owner }));
      return { user, org };
    });
    await this.audit.record({ orgId: org.id, userId: user.id, userName: user.name }, 'org.create', org.name);
    return { token: await this.sign(user.id, org.id) };
  }

  async me(t: TenantContext) {
    const all = await this.memberships.find({ where: { userId: t.userId }, order: { createdAt: 'ASC' } });
    const current = all.find((m) => m.orgId === t.orgId)!;
    return {
      user: { id: t.userId, name: t.userName, email: t.email },
      org: current.org,
      role: t.role,
      permissions: PERMISSIONS[t.role],
      memberships: all.map((m) => ({ orgId: m.orgId, name: m.org.name, color: m.org.color, role: m.role })),
    };
  }

  async switchOrg(t: TenantContext, orgId: string) {
    const m = await this.memberships.findOne({ where: { userId: t.userId, orgId } });
    if (!m) throw new ForbiddenException('You are not a member of that organization');
    await this.audit.record({ orgId, userId: t.userId, userName: t.userName }, 'org.switch_in');
    return { token: await this.sign(t.userId, orgId) };
  }
}

import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Membership } from '../entities';
import { can, Permission } from './roles';
import { IS_PUBLIC, REQUIRE } from './tenant';

export interface JwtPayload {
  sub: string;
  orgId: string;
}

/**
 * One global guard does three jobs, in order:
 * 1. Authentication: verifies the JWT.
 * 2. Tenancy: loads the user's membership for the org in the token. If it no longer
 *    exists (removed from org), the request fails, even with a valid token.
 * 3. Authorization: checks the route's required permission against the CURRENT role
 *    from the database, so role changes apply immediately.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwt: JwtService,
    @InjectRepository(Membership) private memberships: Repository<Membership>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const header: string = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('Missing token');

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const m = await this.memberships.findOne({ where: { userId: payload.sub, orgId: payload.orgId } });
    if (!m) throw new ForbiddenException('You are not a member of this organization');

    req.tenant = { userId: m.userId, userName: m.user.name, email: m.user.email, orgId: m.orgId, role: m.role };

    const needed = this.reflector.getAllAndOverride<Permission>(REQUIRE, targets);
    if (needed && !can(m.role, needed)) {
      throw new ForbiddenException(`Your role (${m.role}) does not allow ${needed}`);
    }
    return true;
  }
}

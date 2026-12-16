import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Permission, Role } from './roles';

/** Resolved on every request by TenantGuard from the DB, never trusted from the token alone. */
export interface TenantContext {
  userId: string;
  userName: string;
  email: string;
  orgId: string;
  role: Role;
}

export const IS_PUBLIC = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const REQUIRE = 'requirePermission';
export const RequirePermission = (p: Permission) => SetMetadata(REQUIRE, p);

export const Tenant = createParamDecorator((_: unknown, ctx: ExecutionContext): TenantContext => {
  return ctx.switchToHttp().getRequest().tenant;
});

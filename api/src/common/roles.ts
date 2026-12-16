export enum Role {
  Owner = 'owner',
  Admin = 'admin',
  Member = 'member',
  Viewer = 'viewer',
}

export type Permission =
  | 'docs:read'
  | 'docs:write'
  | 'docs:delete'
  | 'ai:chat'
  | 'members:read'
  | 'members:manage'
  | 'audit:read'
  | 'org:update';

/** Single source of truth for RBAC. The frontend reads this via GET /auth/me. */
export const PERMISSIONS: Record<Role, Permission[]> = {
  [Role.Owner]: ['docs:read', 'docs:write', 'docs:delete', 'ai:chat', 'members:read', 'members:manage', 'audit:read', 'org:update'],
  [Role.Admin]: ['docs:read', 'docs:write', 'docs:delete', 'ai:chat', 'members:read', 'members:manage', 'audit:read'],
  [Role.Member]: ['docs:read', 'docs:write', 'ai:chat', 'members:read'],
  [Role.Viewer]: ['docs:read', 'ai:chat', 'members:read'],
};

export const can = (role: Role, p: Permission) => PERMISSIONS[role]?.includes(p) ?? false;

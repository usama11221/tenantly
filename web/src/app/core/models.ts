export type Role = 'owner' | 'admin' | 'member' | 'viewer';
export type Permission = 'docs:read' | 'docs:write' | 'docs:delete' | 'ai:chat' | 'members:read' | 'members:manage' | 'audit:read' | 'org:update';

export interface Me {
  user: { id: string; name: string; email: string };
  org: { id: string; name: string; slug: string; color: string };
  role: Role;
  permissions: Permission[];
  memberships: { orgId: string; name: string; color: string; role: Role }[];
}
export interface Doc { id: string; title: string; body: string; category: string; authorName: string; createdAt: string; updatedAt: string; }
export interface Member { id: string; userId: string; name: string; email: string; role: Role; joinedAt: string; }
export interface AuditEntry { id: string; actorName: string; action: string; target: string; createdAt: string; }
export interface Stats { docs: number; members: number; ai: { used: number; quota: number; provider: string }; }
export interface ChatReply { answer: string; sources: { n: number; id: string; title: string; score: number }[]; provider: string; note?: string; usage: { used: number; quota: number }; }

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TenantContext } from '../common/tenant';
import { AuditLog } from '../entities';

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private logs: Repository<AuditLog>) {}

  record(t: Pick<TenantContext, 'orgId' | 'userId' | 'userName'>, action: string, target = '') {
    return this.logs.save(this.logs.create({ orgId: t.orgId, actorId: t.userId, actorName: t.userName, action, target }));
  }

  list(orgId: string, limit = 50) {
    return this.logs.find({ where: { orgId }, order: { createdAt: 'DESC' }, take: Math.min(limit, 200) });
  }
}

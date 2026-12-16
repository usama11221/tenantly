import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { TenantContext } from '../common/tenant';
import { Document } from '../entities';
import { CreateDocDto, UpdateDocDto } from './docs.dto';

/** Every query includes orgId. There is no code path that reads a document without it. */
@Injectable()
export class DocsService {
  constructor(@InjectRepository(Document) private docs: Repository<Document>, private audit: AuditService) {}

  list(orgId: string) {
    return this.docs.find({ where: { orgId }, order: { updatedAt: 'DESC' } });
  }

  async get(orgId: string, id: string) {
    const d = await this.docs.findOne({ where: { id, orgId } });
    if (!d) throw new NotFoundException('Document not found');
    return d;
  }

  async create(t: TenantContext, dto: CreateDocDto) {
    const d = await this.docs.save(this.docs.create({ ...dto, category: dto.category || 'General', orgId: t.orgId, authorId: t.userId, authorName: t.userName }));
    await this.audit.record(t, 'doc.create', d.title);
    return d;
  }

  async update(t: TenantContext, id: string, dto: UpdateDocDto) {
    const d = await this.get(t.orgId, id);
    Object.assign(d, dto);
    await this.docs.save(d);
    await this.audit.record(t, 'doc.update', d.title);
    return d;
  }

  async remove(t: TenantContext, id: string) {
    const d = await this.get(t.orgId, id);
    await this.docs.delete({ id: d.id, orgId: t.orgId });
    await this.audit.record(t, 'doc.delete', d.title);
    return { ok: true };
  }
}

import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission, Tenant, TenantContext } from '../common/tenant';
import { AuditService } from './audit.service';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit')
export class AuditController {
  constructor(private audit: AuditService) {}

  @Get()
  @RequirePermission('audit:read')
  list(@Tenant() t: TenantContext, @Query('limit') limit?: string) {
    return this.audit.list(t.orgId, Number(limit) || 50);
  }
}

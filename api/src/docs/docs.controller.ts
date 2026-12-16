import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission, Tenant, TenantContext } from '../common/tenant';
import { CreateDocDto, UpdateDocDto } from './docs.dto';
import { DocsService } from './docs.service';

@ApiTags('knowledge base')
@ApiBearerAuth()
@Controller('docs')
export class DocsController {
  constructor(private docs: DocsService) {}

  @Get() @RequirePermission('docs:read')
  list(@Tenant() t: TenantContext) {
    return this.docs.list(t.orgId);
  }

  @Get(':id') @RequirePermission('docs:read')
  get(@Tenant() t: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.docs.get(t.orgId, id);
  }

  @Post() @RequirePermission('docs:write')
  create(@Tenant() t: TenantContext, @Body() dto: CreateDocDto) {
    return this.docs.create(t, dto);
  }

  @Patch(':id') @RequirePermission('docs:write')
  update(@Tenant() t: TenantContext, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDocDto) {
    return this.docs.update(t, id, dto);
  }

  @Delete(':id') @RequirePermission('docs:delete')
  remove(@Tenant() t: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.docs.remove(t, id);
  }
}

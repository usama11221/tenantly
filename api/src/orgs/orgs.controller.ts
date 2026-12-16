import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission, Tenant, TenantContext } from '../common/tenant';
import { InviteDto, UpdateRoleDto } from './members.dto';
import { OrgsService } from './orgs.service';

@ApiTags('organization')
@ApiBearerAuth()
@Controller()
export class OrgsController {
  constructor(private orgs: OrgsService) {}

  @Get('org/stats')
  stats(@Tenant() t: TenantContext) {
    return this.orgs.stats(t);
  }

  @Get('members')
  @RequirePermission('members:read')
  members(@Tenant() t: TenantContext) {
    return this.orgs.members(t.orgId);
  }

  @Post('members')
  @RequirePermission('members:manage')
  invite(@Tenant() t: TenantContext, @Body() dto: InviteDto) {
    return this.orgs.invite(t, dto);
  }

  @Patch('members/:id')
  @RequirePermission('members:manage')
  role(@Tenant() t: TenantContext, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoleDto) {
    return this.orgs.updateRole(t, id, dto.role);
  }

  @Delete('members/:id')
  @RequirePermission('members:manage')
  remove(@Tenant() t: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.orgs.remove(t, id);
  }
}

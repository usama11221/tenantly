import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { RequirePermission, Tenant, TenantContext } from '../common/tenant';
import { ChatDto } from './ai.dto';
import { AiService } from './ai.service';

@ApiTags('ai assistant')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  constructor(private ai: AiService) {}

  @Post('chat')
  @HttpCode(200)
  @RequirePermission('ai:chat')
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  chat(@Tenant() t: TenantContext, @Body() dto: ChatDto) {
    return this.ai.chat(t, dto);
  }

  @Get('usage')
  usage(@Tenant() t: TenantContext) {
    return this.ai.usage(t.orgId);
  }
}

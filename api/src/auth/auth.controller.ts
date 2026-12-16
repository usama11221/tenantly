import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public, Tenant, TenantContext } from '../common/tenant';
import { LoginDto, RegisterDto, SwitchOrgDto } from './auth.dto';
import { AuthService } from './auth.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @ApiBearerAuth()
  @Get('me')
  me(@Tenant() t: TenantContext) {
    return this.auth.me(t);
  }

  @ApiBearerAuth()
  @Post('switch')
  @HttpCode(200)
  switch(@Tenant() t: TenantContext, @Body() dto: SwitchOrgDto) {
    return this.auth.switchOrg(t, dto.orgId);
  }
}

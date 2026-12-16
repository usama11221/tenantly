import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiController } from './ai/ai.controller';
import { AiService } from './ai/ai.service';
import { AuditController } from './audit/audit.controller';
import { AuditService } from './audit/audit.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { Public } from './common/tenant';
import { TenantGuard } from './common/tenant.guard';
import { config } from './config';
import { DocsController } from './docs/docs.controller';
import { DocsService } from './docs/docs.service';
import { ENTITIES } from './entities';
import { OrgsController } from './orgs/orgs.controller';
import { OrgsService } from './orgs/orgs.service';
import { SeedService } from './seed/seed.service';

@Controller()
class HealthController {
  @Public() @Get('health') health() {
    return { ok: true, time: new Date().toISOString() };
  }
}

/** Postgres when DATABASE_URL is set, otherwise an in-memory SQLite (sql.js) demo database. */
const db = config.databaseUrl
  ? TypeOrmModule.forRoot({ type: 'postgres', url: config.databaseUrl, entities: ENTITIES, synchronize: true, ssl: { rejectUnauthorized: false } })
  : TypeOrmModule.forRoot({ type: 'sqljs', entities: ENTITIES, synchronize: true, autoSave: false });

@Module({
  imports: [
    db,
    TypeOrmModule.forFeature(ENTITIES),
    JwtModule.register({ global: true, secret: config.jwtSecret, signOptions: { expiresIn: config.jwtTtl as any } }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
  ],
  controllers: [HealthController, AuthController, OrgsController, DocsController, AiController, AuditController],
  providers: [
    AuditService, AuthService, OrgsService, DocsService, AiService, SeedService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
  ],
})
export class AppModule {}

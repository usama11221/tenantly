import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { config } from './config';

export function configure(app: INestApplication) {
  app.setGlobalPrefix('api', { exclude: ['health'] });
  app.use(helmet());
  app.enableCors({ origin: config.webOrigin, credentials: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  const doc = new DocumentBuilder()
    .setTitle('Tenantly API')
    .setDescription('Multi-tenant AI SaaS starter: JWT auth, organizations, RBAC, tenant-isolated knowledge base and AI assistant.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/swagger', app, SwaggerModule.createDocument(app, doc));
  return app;
}

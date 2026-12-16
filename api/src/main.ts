import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configure } from './bootstrap';
import { config } from './config';

async function main() {
  const app = configure(await NestFactory.create(AppModule));
  await app.listen(config.port, '0.0.0.0');
  console.log(`Tenantly API on :${config.port}  ·  docs at /api/swagger`);
}
main();

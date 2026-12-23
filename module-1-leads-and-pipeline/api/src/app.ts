import 'reflect-metadata';
import { Module, type DynamicModule } from '@nestjs/common';
import { APP_FILTER, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger, LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import { AuthModule } from './auth/auth.module.js';
import { ErrorFilter } from './common/error.filter.js';
import { HealthController } from './common/health.controller.js';
import { loggerOptions } from './common/logging.js';
import { buildDocument } from './common/openapi.js';
import { SharedModule, type Surroundings } from './common/shared.module.js';
import { HistoryModule } from './history/history.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { PipelineModule } from './pipeline/pipeline.module.js';
import { UsersModule } from './users/users.module.js';

@Module({})
export class AppModule {
  static with(surroundings: Surroundings, logStream?: DestinationStream): DynamicModule {
    return {
      module: AppModule,
      imports: [
        LoggerModule.forRoot(loggerOptions(surroundings.settings.logLevel, logStream)),
        SharedModule.with(surroundings),
        AuthModule,
        UsersModule,
        LeadsModule,
        HistoryModule,
        PipelineModule,
      ],
      controllers: [HealthController],
      providers: [{ provide: APP_FILTER, useClass: ErrorFilter }],
    };
  }
}

/** Builds the whole API. The running program and the tests both start it here. */
export async function createApp(
  surroundings: Surroundings,
  logStream?: DestinationStream,
): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.with(surroundings, logStream),
    { bodyParser: false, bufferLogs: true },
  );
  app.useLogger(app.get(Logger));
  app.use(
    helmet({
      // The shop's computer uses plain HTTP, so browsers must not be told to switch to HTTPS.
      strictTransportSecurity: false,
      contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } },
    }),
  );
  app.enableCors({ origin: surroundings.settings.webOrigin });
  app.useBodyParser('json', { limit: '100kb' });
  SwaggerModule.setup('docs', app, () => buildDocument(app));
  return app;
}

import 'reflect-metadata';
import { Module, type DynamicModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger, LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import { DatabaseModule } from './database/database.module.js';
import { ApprovalsModule } from './modules/approvals/approvals.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { RolesGuard, TokenGuard } from './modules/auth/guards.js';
import { BalancesModule } from './modules/balances/balances.module.js';
import { EmployeesModule } from './modules/employees/employees.module.js';
import { LeaveRequestsModule } from './modules/leave-requests/leave-requests.module.js';
import { LeaveTypesModule } from './modules/leave-types/leave-types.module.js';
import { LettersModule } from './modules/letters/letters.module.js';
import { ErrorFilter } from './platform/error.filter.js';
import { loggerOptions } from './platform/logger.js';
import { buildDocument } from './platform/openapi.js';
import { PlatformModule, type Platform } from './platform/platform.module.js';
import { ValidationPipe } from './platform/validation.js';

@Module({})
export class AppModule {
  static with(platform: Platform, logStream?: DestinationStream): DynamicModule {
    return {
      module: AppModule,
      imports: [
        LoggerModule.forRoot(loggerOptions(platform.config.logLevel, logStream)),
        PlatformModule.with(platform),
        DatabaseModule,
        AuthModule,
        EmployeesModule,
        LeaveTypesModule,
        BalancesModule,
        LeaveRequestsModule,
        ApprovalsModule,
        LettersModule,
      ],
      providers: [
        // The order of the guards gives 401 before 403.
        { provide: APP_GUARD, useClass: TokenGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_PIPE, useClass: ValidationPipe },
        { provide: APP_FILTER, useClass: ErrorFilter },
      ],
    };
  }
}

/** Headers, CORS, body limit and API docs; the running app and the tests share it. */
export function configureApp(app: NestExpressApplication, webOrigin: string): void {
  app.useLogger(app.get(Logger));
  app.disable('x-powered-by');
  app.use(
    helmet({
      // The factory server runs on plain HTTP, so browsers must not be told to switch to HTTPS.
      strictTransportSecurity: false,
      contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );
  app.enableCors({ origin: webOrigin });
  app.useBodyParser('json', { limit: '100kb' });
  SwaggerModule.setup('docs', app, () => buildDocument(app));
}

export async function createApp(platform: Platform): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.with(platform), {
    bodyParser: false,
    bufferLogs: true,
  });
  configureApp(app, platform.config.webOrigin);
  app.enableShutdownHooks();
  return app;
}

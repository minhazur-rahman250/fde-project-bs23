import 'reflect-metadata';
import { Module, type DynamicModule } from '@nestjs/common';
import { APP_FILTER, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { Logger, LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import { AccountModule } from './account/account.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ErrorFilter } from './common/error.filter.js';
import { HealthController } from './common/health.controller.js';
import { loggerOptions } from './common/logging.js';
import { SharedModule, type Surroundings } from './common/shared.module.js';
import { DealsModule } from './deals/deals.module.js';
import { NumbersModule } from './numbers/numbers.module.js';
import { ProductsModule } from './products/products.module.js';
import { QuotationsModule } from './quotations/quotations.module.js';

@Module({})
export class AppModule {
  static with(surroundings: Surroundings, logStream?: DestinationStream): DynamicModule {
    return {
      module: AppModule,
      imports: [
        LoggerModule.forRoot(loggerOptions(surroundings.settings.logLevel, logStream)),
        SharedModule.with(surroundings),
        AuthModule,
        AccountModule,
        ProductsModule,
        DealsModule,
        QuotationsModule,
        NumbersModule,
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
  app.use(helmet());
  app.enableCors({ origin: surroundings.settings.webOrigin });
  app.useBodyParser('json', { limit: '100kb' });
  return app;
}

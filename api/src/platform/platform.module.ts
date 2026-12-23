import {
  Controller,
  Get,
  Global,
  Injectable,
  Module,
  Res,
  type BeforeApplicationShutdown,
  type DynamicModule,
  type OnApplicationShutdown,
  type OnModuleDestroy,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { Server } from 'node:http';
import { Database } from '../database/database.js';
import { Public } from '../modules/auth/caller.js';
import { Clock } from './clock.js';
import { AppConfig } from './config.js';

const HEALTH_TIMEOUT_MS = 2000;
const DRAIN_MS = 10_000;

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly database: Database) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Whether the database answers' })
  @ApiOkResponse({ schema: { example: { status: 'ok' } } })
  @ApiServiceUnavailableResponse({ schema: { example: { status: 'unavailable' } } })
  async health(
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: 'ok' | 'unavailable' }> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), HEALTH_TIMEOUT_MS);
    });
    try {
      await Promise.race([this.database.ping(), timeout]);
      return { status: 'ok' };
    } catch {
      response.status(503);
      return { status: 'unavailable' };
    } finally {
      clearTimeout(timer);
    }
  }
}

/** On stop: open requests get 10 seconds, then the database closes. */
@Injectable()
export class Shutdown implements OnModuleDestroy, BeforeApplicationShutdown, OnApplicationShutdown {
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly database: Database,
    private readonly host: HttpAdapterHost,
  ) {}

  onModuleDestroy(): void {
    const server = this.host.httpAdapter.getHttpServer() as Server;
    this.timer = setTimeout(() => server.closeAllConnections(), DRAIN_MS);
  }

  beforeApplicationShutdown(): void {
    const server = this.host.httpAdapter.getHttpServer() as Server;
    server.closeIdleConnections();
  }

  async onApplicationShutdown(): Promise<void> {
    clearTimeout(this.timer);
    await this.database.close();
  }
}

export interface Platform {
  config: AppConfig;
  clock: Clock;
  database: Database;
}

@Global()
@Module({})
export class PlatformModule {
  static with({ config, clock, database }: Platform): DynamicModule {
    return {
      module: PlatformModule,
      controllers: [HealthController],
      providers: [
        { provide: AppConfig, useValue: config },
        { provide: Clock, useValue: clock },
        { provide: Database, useValue: database },
        Shutdown,
      ],
      exports: [AppConfig, Clock, Database],
    };
  }
}

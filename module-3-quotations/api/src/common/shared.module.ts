import { Global, Module, type DynamicModule, type OnApplicationShutdown } from '@nestjs/common';
import { Database } from '../database/database.js';
import { DealsRepository } from '../database/deals.repository.js';
import { HistoryRepository } from '../database/history.repository.js';
import { ProductsRepository } from '../database/products.repository.js';
import { QuotationsRepository } from '../database/quotations.repository.js';
import { SessionsRepository } from '../database/sessions.repository.js';
import { UsersRepository } from '../database/users.repository.js';
import { Clock } from './clock.js';
import { SETTINGS, type Settings } from './settings.js';

/** What the API is started with; tests give their own clock and database. */
export interface Surroundings {
  settings: Settings;
  clock: Clock;
  database: Database;
}

const REPOSITORIES = [
  UsersRepository,
  SessionsRepository,
  ProductsRepository,
  DealsRepository,
  QuotationsRepository,
  HistoryRepository,
];

/** The settings, clock and data access, which every other module may use. */
@Global()
@Module({})
export class SharedModule implements OnApplicationShutdown {
  constructor(private readonly database: Database) {}

  /** Runs after the last request has been answered. */
  onApplicationShutdown(): Promise<void> {
    return this.database.close();
  }

  static with({ settings, clock, database }: Surroundings): DynamicModule {
    const given = [
      { provide: SETTINGS, useValue: settings },
      { provide: Clock, useValue: clock },
      { provide: Database, useValue: database },
    ];
    return {
      module: SharedModule,
      providers: [...given, ...REPOSITORIES],
      exports: [SETTINGS, Clock, Database, ...REPOSITORIES],
    };
  }
}

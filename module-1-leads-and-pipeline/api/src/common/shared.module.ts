import { Global, Module, type DynamicModule, type OnApplicationShutdown } from '@nestjs/common';
import { Database } from '../database/database.js';
import { HistoryRepository } from '../database/history.repository.js';
import { LeadsRepository } from '../database/leads.repository.js';
import { UsersRepository } from '../database/users.repository.js';
import { Clock } from './clock.js';
import { SETTINGS, type Settings } from './settings.js';

/** What the API is started with; tests give their own clock and database. */
export interface Surroundings {
  settings: Settings;
  clock: Clock;
  database: Database;
}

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
    const repositories = [UsersRepository, LeadsRepository, HistoryRepository];
    const given = [
      { provide: SETTINGS, useValue: settings },
      { provide: Clock, useValue: clock },
      { provide: Database, useValue: database },
    ];
    return {
      module: SharedModule,
      providers: [...given, ...repositories],
      exports: [SETTINGS, Clock, Database, ...repositories],
    };
  }
}

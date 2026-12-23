import { isLocalDate } from '../domain/dates.js';
import type { LocalDate } from '../domain/types.js';

type Env = Record<string, string | undefined>;

export const IN_MEMORY_DATABASE = 'pglite://memory';
const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];

/** Names the setting that is wrong, never its value (NFR-API-12). */
export class ConfigError extends Error {
  override name = 'ConfigError';
}

/** Every setting the API reads, checked once at start. */
export class AppConfig {
  readonly databaseUrl: string;
  readonly jwtSecret: string;
  readonly seedUserPassword: string | undefined;
  readonly webOrigin: string;
  readonly port: number;
  readonly logLevel: string;
  /** Only for tests: the date the clock is fixed at. */
  readonly fixedToday: LocalDate | undefined;
  readonly chromiumPath: string | undefined;
  readonly chromiumSandbox: boolean;

  constructor(env: Env) {
    const testing = env.NODE_ENV === 'test';
    this.databaseUrl = databaseUrl(env.DATABASE_URL, testing);
    this.jwtSecret = env.JWT_SECRET ?? '';
    if (this.jwtSecret.length < 32) {
      throw new ConfigError('JWT_SECRET must be at least 32 characters');
    }
    this.seedUserPassword = env.SEED_USER_PASSWORD || undefined;
    this.webOrigin = origin(env.WEB_ORIGIN || 'http://localhost:5173');
    this.port = port(env.API_PORT || '3000');
    this.logLevel = env.LOG_LEVEL || 'info';
    if (!LOG_LEVELS.includes(this.logLevel)) {
      throw new ConfigError(`LOG_LEVEL must be one of ${LOG_LEVELS.join(', ')}`);
    }
    this.fixedToday = fixedToday(env.FIXED_TODAY || undefined, testing);
    this.chromiumPath = env.PUPPETEER_EXECUTABLE_PATH || undefined;
    this.chromiumSandbox = env.CHROMIUM_SANDBOX !== 'off';
  }
}

function databaseUrl(value: string | undefined, testing: boolean): string {
  if (value === IN_MEMORY_DATABASE && testing) return value;
  if (!value || !/^postgres(ql)?:\/\//.test(value)) {
    throw new ConfigError('DATABASE_URL must be a postgres:// address');
  }
  return value;
}

function origin(value: string): string {
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || !/^https?:$/.test(url.protocol)) throw new ConfigError('WEB_ORIGIN must be a URL');
  return url.origin;
}

function port(value: string): number {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 65_535) {
    throw new ConfigError('API_PORT must be a port number');
  }
  return number;
}

function fixedToday(value: string | undefined, testing: boolean): LocalDate | undefined {
  if (value === undefined) return undefined;
  if (!testing) throw new ConfigError('FIXED_TODAY is allowed only when NODE_ENV is test');
  if (!isLocalDate(value)) throw new ConfigError('FIXED_TODAY must be a date as YYYY-MM-DD');
  return value;
}

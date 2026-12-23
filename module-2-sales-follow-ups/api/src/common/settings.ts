import { passwordProblem } from '../auth/password-rules.js';

export interface Settings {
  databaseUrl: string;
  databaseCaFile: string;
  jwtSecret: string;
  twoStepSecret: string;
  webOrigin: string;
  port: number;
  logLevel: string;
}

/** What the preparing program needs; the API itself never has these. */
export interface OwnerSettings {
  ownerDatabaseUrl: string;
  databaseCaFile: string;
  appDatabasePassword: string;
  seedUserPassword: string;
}

/** Injection token of the settings. */
export const SETTINGS = Symbol('settings');

type Environment = Record<string, string | undefined>;
type Test = [fits: (value: string) => boolean, rule: string];

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];
const isOrigin = (value: string) => URL.canParse(value) && new URL(value).origin === value;

const ADDRESS: Test = [(v) => URL.canParse(v), 'must be a PostgreSQL address'];
const PRESENT: Test = [(v) => v !== '', 'must be set'];
const SECRET: Test = [(v) => v.length >= 32, 'must have at least 32 characters'];
const PORT: Test = [(v) => /^\d+$/.test(v) && Number(v) <= 65535, 'must be a port'];
const LEVEL: Test = [(v) => LOG_LEVELS.includes(v), `must be one of ${LOG_LEVELS.join(', ')}`];
const ORIGIN: Test = [
  isOrigin,
  'must be an address such as http://localhost:5172, with nothing after the port',
];
const PASSWORD: Test = [
  (v) => passwordProblem(v) === null,
  'must have 8 characters or more, at most 72 bytes, and not be well known',
];
const DB_PASSWORD: Test = [
  (v) => /^[A-Za-z\d]{12,}$/.test(v),
  'must have at least 12 letters and digits',
];

/** The error names each wrong setting but never shows a value. */
function readAll<T>(env: Environment, build: (read: Reader) => T): T {
  const problems: string[] = [];
  const settings = build((name, [fits, rule], fallback = '') => {
    const value = env[name] || fallback;
    if (!fits(value)) problems.push(`${name} ${rule}`);
    return value;
  });
  if (problems.length > 0) throw new Error(`Check these settings: ${problems.join('; ')}.`);
  return settings;
}
type Reader = (name: string, test: Test, fallback?: string) => string;

export const readSettings = (env: Environment): Settings =>
  readAll(env, (read) => ({
    databaseUrl: read('DATABASE_URL', ADDRESS),
    databaseCaFile: read('DATABASE_CA_FILE', PRESENT),
    jwtSecret: read('JWT_SECRET', SECRET),
    twoStepSecret: read('TWO_STEP_SECRET', SECRET),
    webOrigin: read('WEB_ORIGIN', ORIGIN, 'http://localhost:5172'),
    port: Number(read('API_PORT', PORT, '3102')),
    logLevel: read('LOG_LEVEL', LEVEL, 'info'),
  }));

export const readOwnerSettings = (env: Environment): OwnerSettings =>
  readAll(env, (read) => ({
    ownerDatabaseUrl: read('OWNER_DATABASE_URL', ADDRESS),
    databaseCaFile: read('DATABASE_CA_FILE', PRESENT),
    appDatabasePassword: read('APP_DB_PASSWORD', DB_PASSWORD),
    seedUserPassword: read('SEED_USER_PASSWORD', PASSWORD),
  }));

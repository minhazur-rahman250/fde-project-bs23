export interface Settings {
  databaseUrl: string;
  jwtSecret: string;
  seedUserPassword: string;
  webOrigin: string;
  port: number;
  logLevel: string;
}

/** Injection token of the settings. */
export const SETTINGS = Symbol('settings');

/** bcrypt reads no more than this from a password. */
export const MAX_PASSWORD_BYTES = 72;

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];

const isOrigin = (value: string): boolean => URL.canParse(value) && new URL(value).origin === value;

/** Reads the settings once, at start. The error names each wrong setting but never shows a value. */
export function readSettings(env: Record<string, string | undefined>): Settings {
  const problems: string[] = [];
  const read = (name: string, fallback: string, fits: (value: string) => boolean, rule: string) => {
    const value = env[name] || fallback;
    if (!fits(value)) problems.push(`${name} ${rule}`);
    return value;
  };
  const settings = {
    databaseUrl: read('DATABASE_URL', '', (v) => URL.canParse(v), 'must be a PostgreSQL address'),
    jwtSecret: read('JWT_SECRET', '', (v) => v.length >= 32, 'must have at least 32 characters'),
    seedUserPassword: read(
      'SEED_USER_PASSWORD',
      '',
      (v) => v.length >= 8 && Buffer.byteLength(v) <= MAX_PASSWORD_BYTES,
      'must have at least 8 characters and at most 72 bytes',
    ),
    webOrigin: read(
      'WEB_ORIGIN',
      'http://localhost:5171',
      isOrigin,
      'must be an address such as http://localhost:5171, with nothing after the port',
    ),
    port: Number(
      read('API_PORT', '3101', (v) => /^\d+$/.test(v) && Number(v) <= 65535, 'must be a port'),
    ),
    logLevel: read(
      'LOG_LEVEL',
      'info',
      (v) => LOG_LEVELS.includes(v),
      `must be one of ${LOG_LEVELS.join(', ')}`,
    ),
  };
  if (problems.length > 0) throw new Error(`Check these settings: ${problems.join('; ')}.`);
  return settings;
}

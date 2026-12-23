import { AppConfig, ConfigError } from '../platform/config.js';
import { errorKind } from '../platform/logger.js';

const write = (level: number, entry: object) =>
  process.stdout.write(`${JSON.stringify({ level, time: Date.now(), ...entry })}\n`);

export const log = (msg: string) => write(30, { msg });

/** Runs a command with checked settings; a failure exits with code 1 and shows no private data. */
export async function run(work: (config: AppConfig) => Promise<void>): Promise<void> {
  try {
    await work(new AppConfig(process.env));
  } catch (error) {
    const known = error instanceof ConfigError || (error as Error).message?.startsWith('Database ');
    const msg = known ? (error as Error).message : 'start failed';
    write(60, { msg, error: errorKind(error) });
    process.exitCode = 1;
    // Whatever is still open must not keep a failed start alive.
    setTimeout(() => process.exit(1), 1000).unref();
  }
}

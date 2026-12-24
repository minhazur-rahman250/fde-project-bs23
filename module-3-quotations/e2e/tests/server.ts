import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, request, type IncomingMessage, type ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pages = path.join(root, 'web', 'dist');
const fromApi = createRequire(path.join(root, 'api', 'package.json'));

/** The built API has no types here, so its parts are described by how they are used. */
const load = async <T>(file: string): Promise<T> => (await import(pathToFileURL(file).href)) as T;
const loadApi = <T>(file: string) => load<T>(path.join(root, 'api', 'dist', file));
const loadPackage = <T>(name: string) => load<T>(fromApi.resolve(name));

type Db = object;
interface Database {
  db: Db;
}
interface App {
  listen(port: number, host: string): Promise<unknown>;
  close(): Promise<void>;
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};

/** Does what nginx does in Docker: passes /api on, and answers any other address with the app. */
function answer(req: IncomingMessage, res: ServerResponse, apiPort: number): void {
  const address = req.url ?? '/';
  if (address.startsWith('/api/')) {
    const { method, headers } = req;
    const options = { host: '127.0.0.1', port: apiPort, path: address.slice(4), method, headers };
    const passed = request(options, (from) => {
      res.writeHead(from.statusCode ?? 502, from.headers);
      from.pipe(res);
    });
    passed.on('error', () => res.writeHead(502).end());
    req.pipe(passed);
    return;
  }
  const wanted = path.join(pages, new URL(address, 'http://localhost').pathname);
  const file = path.extname(wanted) && existsSync(wanted) ? wanted : path.join(pages, 'index.html');
  void readFile(file).then((content) =>
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] }).end(content),
  );
}

export const PASSWORD = 'Teakwood#2026';

/** The built API and web app with their own in-memory database and a clock that tests set. */
export class TestServer {
  private time = new Date();

  private constructor(
    readonly webAddress: string,
    readonly apiAddress: string,
    private readonly stopAll: () => Promise<void>,
    private readonly fill: (now: Date) => Promise<void>,
  ) {}

  static async start(index: number): Promise<TestServer> {
    const apiPort = 3131 + index;
    const webPort = 5201 + index;
    const { createApp } = await loadApi<{ createApp: (parts: object) => Promise<App> }>('app.js');
    const { readSettings } = await loadApi<{ readSettings: (env: object) => object }>(
      'common/settings.js',
    );
    const { Database, CASING, migrationsFolder } = await loadApi<{
      Database: new (db: Db, end: () => Promise<void>) => Database;
      CASING: string;
      migrationsFolder: string;
    }>('database/database.js');
    const { seedDatabase } = await loadApi<{
      seedDatabase: (
        database: Database,
        now: Date,
        hash: () => Promise<string>,
      ) => Promise<boolean>;
    }>('database/seed.js');
    const { default: bcrypt } = await loadPackage<{
      default: { hash(text: string, cost: number): Promise<string> };
    }>('bcryptjs');
    const { PGlite } = await loadPackage<{
      PGlite: new () => { exec(command: string): Promise<unknown>; close(): Promise<void> };
    }>('@electric-sql/pglite');
    const { drizzle } = await loadPackage<{ drizzle: (client: object, options: object) => Db }>(
      'drizzle-orm/pglite',
    );
    const { migrate } = await loadPackage<{ migrate: (db: Db, options: object) => Promise<void> }>(
      'drizzle-orm/pglite/migrator',
    );

    const client = new PGlite();
    const db = drizzle(client, { casing: CASING });
    await migrate(db, { migrationsFolder });
    const database = new Database(db, () => client.close());
    const settings = readSettings({
      DATABASE_URL: 'postgres://in-memory/test',
      DATABASE_CA_FILE: 'not-used',
      JWT_SECRET: randomBytes(32).toString('hex'),
      TWO_STEP_SECRET: randomBytes(32).toString('hex'),
      LOG_LEVEL: 'silent',
    });
    const clock = { now: () => server.time };
    const app = await createApp({ settings, clock, database });
    await app.listen(apiPort, '127.0.0.1');
    const web = createServer((req, res) => answer(req, res, apiPort));
    await new Promise<void>((resolve) => web.listen(webPort, '127.0.0.1', resolve));

    // A low cost keeps the tests fast.
    const passwordHash = await bcrypt.hash(PASSWORD, 4);
    const server = new TestServer(
      `http://127.0.0.1:${webPort}`,
      `http://127.0.0.1:${apiPort}`,
      async () => {
        web.closeAllConnections();
        web.close();
        await app.close();
      },
      async (now) => {
        await client.exec(
          'reset role; truncate history_entries, quotation_lines, quotations, deals, product_changes, products, sessions, users',
        );
        await seedDatabase(database, now, () => Promise.resolve(passwordHash));
        await client.exec(
          'truncate history_entries, quotation_lines, quotations, deals; set role furniture_app',
        );
      },
    );
    return server;
  }

  /** Sets the time in Dhaka, such as "2026-12-01 10:00". */
  setTime(dhaka: string): void {
    this.time = new Date(`${dhaka.replace(' ', 'T')}:00+06:00`);
  }

  /** Back to the users and the price list with no deals, on Tuesday 1 Dec 2026 at 10:00 in Dhaka. */
  async reset(): Promise<void> {
    this.setTime('2026-12-01 10:00');
    await this.fill(this.time);
  }

  stop(): Promise<void> {
    return this.stopAll();
  }
}

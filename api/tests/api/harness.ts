import { randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';
import pg from 'pg';
import request from 'supertest';
import { AppModule, configureApp } from '../../src/app.js';
import { openDatabase, type Database } from '../../src/database/database.js';
import { seed } from '../../src/database/seed.js';
import { users } from '../../src/database/schema.js';
import { LetterPrinter } from '../../src/modules/letters/letter-printer.js';
import { FixedClock } from '../../src/platform/clock.js';
import { AppConfig, IN_MEMORY_DATABASE } from '../../src/platform/config.js';

export const PASSWORD = 'Leave#2027';
export const JWT_SECRET = randomBytes(32).toString('hex');
export type Who = 'nasrin' | 'kamal' | 'farida' | 'shirin' | 'rubel' | 'shirin.akter' | 'jamal';

/** Gives the letter text back instead of a PDF, for tests that are not about printing. */
class TextPrinter extends LetterPrinter {
  print(text: string): Promise<Buffer> {
    return Promise.resolve(Buffer.from(text));
  }
}

export interface Leave {
  id: number;
  status: string;
  working_days: number;
}

interface Named {
  id: number;
  name: string;
}

/** Every field the tests read from an answer; which ones are there depends on the route. */
export interface Body extends Named {
  statusCode: number;
  message: string;
  errors: { field: string; message: string }[];
  token: string;
  user: Named & { role: string };
  email: string;
  team: Named;
  manager: Named;
  employee: Named;
  leave_type: Named;
  items: Body[];
  total: number;
  status: string;
  reason: string;
  start_date: string;
  working_days: number;
  parts: { year: number; working_days: number }[];
  cancelled_at: string | null;
  decision: { decider: Named; comment: string | null };
  year: number;
  yearly_days: number;
  approved: number;
  pending: number;
  balance: number;
  available: number;
}

export interface Answer {
  status: number;
  body: Body;
  text: string;
  headers: Record<string, string>;
}

/** A supertest call whose answer has a typed body. */
export interface Call extends PromiseLike<Answer> {
  set(name: string, value: string): Call;
  send(body?: string | object): Call;
  buffer(on: boolean): Call;
  responseType(type: string): Call;
}

type Path = (path: string) => Call;
type PathAndBody = (path: string, body?: object) => Call;

interface Options {
  realPrinter?: boolean;
  /** Runs on a new, temporary database of this PostgreSQL server instead of in memory. */
  postgresUrl?: string | undefined;
}

/** The whole API on its own database, with the clock fixed at Tuesday 22 Dec 2026 in Dhaka. */
export class TestApi {
  readonly logs: string[] = [];
  readonly clock = new FixedClock('2026-12-22');
  readonly ids = new Map<string, number>();
  types: Record<string, number> = {};
  app!: NestExpressApplication;
  database!: Database;
  private dropDatabase: () => Promise<void> = () => Promise.resolve();

  static async start(options: Options = {}): Promise<TestApi> {
    const api = new TestApi();
    const url = options.postgresUrl
      ? await api.createDatabase(options.postgresUrl)
      : IN_MEMORY_DATABASE;
    const config = new AppConfig({
      NODE_ENV: 'test',
      DATABASE_URL: url,
      JWT_SECRET,
      CHROMIUM_SANDBOX: process.env.CHROMIUM_SANDBOX,
      PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH,
    });
    api.database = await openDatabase(url);
    await api.database.migrate();
    // A low cost keeps the set-up fast; the real cost is tested with the password tests.
    await seed(api.database, {
      clock: api.clock,
      password: PASSWORD,
      hash: (password) => bcrypt.hash(password, 4),
    });
    const stream = { write: (line: string) => void api.logs.push(line) };
    const module = AppModule.with({ config, clock: api.clock, database: api.database }, stream);
    const builder = Test.createTestingModule({ imports: [module] });
    if (!options.realPrinter) builder.overrideProvider(LetterPrinter).useClass(TextPrinter);
    const testing = await builder.compile();
    api.app = testing.createNestApplication<NestExpressApplication>({ bodyParser: false });
    configureApp(api.app, config.webOrigin);
    await api.app.listen(0, '127.0.0.1');
    await api.reset();
    return api;
  }

  /** Back to the seeded people, teams and yearly days, with no requests. */
  async reset(): Promise<void> {
    const { db } = this.database;
    await db.execute(sql`truncate decisions, request_parts, leave_requests restart identity`);
    await db.execute(sql`delete from entitlements where leave_type_id > 3 or year > 2027`);
    await db.execute(sql`delete from leave_types where id > 3`);
    await db.execute(sql`update entitlements set yearly_days =
      case leave_type_id when 1 then 10 when 2 then 14 else 18 end`);
    this.types = { Casual: 1, Sick: 2, Annual: 3 };
    for (const user of await db.select({ id: users.id, email: users.email }).from(users)) {
      this.ids.set(user.email.split('@')[0]!, user.id);
    }
    this.logs.length = 0;
  }

  async stop(): Promise<void> {
    await this.app.close();
    await this.dropDatabase();
  }

  id(who: Who): number {
    return this.ids.get(who)!;
  }

  token(who: Who): string {
    const payload = { sub: this.id(who) };
    return this.app.get(JwtService, { strict: false }).sign(payload);
  }

  /** Calls the API without signing in. */
  get anyone(): Record<'get' | 'post' | 'patch' | 'put', Path> {
    return request(this.app.getHttpServer());
  }

  as(who: Who): Record<'get' | 'post' | 'patch' | 'put', PathAndBody> {
    const call =
      (method: 'get' | 'post' | 'patch' | 'put'): PathAndBody =>
      (path, body) => {
        const signedIn = this.anyone[method](path).set(
          'authorization',
          `Bearer ${this.token(who)}`,
        );
        return body === undefined ? signedIn : signedIn.send(body);
      };
    return { get: call('get'), post: call('post'), patch: call('patch'), put: call('put') };
  }

  apply(who: Who, start_date: string, end_date: string, type = 'Casual') {
    const leave_type_id = this.types[type];
    const body = { leave_type_id, start_date, end_date, reason: "Sister's wedding" };
    return this.as(who).post('/leave-requests', body);
  }

  /** A saved pending request. */
  async pending(who: Who, start: string, end: string, type = 'Casual'): Promise<Leave> {
    const answer = await this.apply(who, start, end, type);
    if (answer.status !== 201) throw new Error(`not saved: ${JSON.stringify(answer.body)}`);
    return answer.body;
  }

  async approved(who: Who, start: string, end: string, type = 'Casual'): Promise<Leave> {
    return this.decided('approve', who, await this.pending(who, start, end, type));
  }

  async rejected(who: Who, start: string, end: string): Promise<Leave> {
    return this.decided('reject', who, await this.pending(who, start, end));
  }

  async cancelled(who: Who, start: string, end: string): Promise<Leave> {
    const { id } = await this.pending(who, start, end);
    return (await this.as(who).post(`/leave-requests/${id}/cancel`)).body;
  }

  async balance(who: Who, year = 2027, type = 'Casual'): Promise<Body> {
    const answer = await this.as(who).get(`/me/balances?year=${year}`);
    return rows(answer).find((row) => row.leave_type.name === type)!;
  }

  async status(id: number): Promise<string> {
    return (await this.as('nasrin').get(`/leave-requests/${id}`)).body.status;
  }

  async requestCount(): Promise<number> {
    return (await this.as('nasrin').get('/leave-requests')).body.total;
  }

  private async decided(action: string, who: Who, { id }: Leave): Promise<Leave> {
    const deciders: Partial<Record<Who, Who>> = {
      shirin: 'kamal',
      rubel: 'kamal',
      kamal: 'nasrin',
      farida: 'nasrin',
    };
    const answer = await this.as(deciders[who] ?? 'farida').post(
      `/leave-requests/${id}/${action}`,
      { comment: 'ok' },
    );
    if (answer.status !== 200) throw new Error(`not decided: ${JSON.stringify(answer.body)}`);
    return answer.body;
  }

  private async createDatabase(serverUrl: string): Promise<string> {
    const name = `leave_test_${randomBytes(6).toString('hex')}`;
    const onServer = async (command: string) => {
      const client = new pg.Client({ connectionString: serverUrl });
      await client.connect();
      await client.query(command).finally(() => client.end());
    };
    await onServer(`create database ${name}`);
    this.dropDatabase = () => onServer(`drop database ${name}`);
    const url = new URL(serverUrl);
    url.pathname = `/${name}`;
    return url.href;
  }
}

/** The names of the bad fields in a 422 answer. */
export const badFields = (body: Body): string[] => body.errors.map((error) => error.field);

/** The rows of an answer that is a plain list. */
export const rows = (answer: Answer): Body[] => answer.body as unknown as Body[];

export const NOT_FOUND = { statusCode: 404, message: 'Not found.' };

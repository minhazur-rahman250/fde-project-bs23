import { randomBytes } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Tokens } from '../../src/auth/tokens.js';
import { Clock } from '../../src/common/clock.js';
import type { ErrorBody } from '../../src/common/errors.js';
import { readSettings } from '../../src/common/settings.js';
import type { Database } from '../../src/database/database.js';
import { leads, users } from '../../src/database/schema.js';
import type { HistoryEntryView } from '../../src/history/history.module.js';
import type { LeadPageView, LeadView } from '../../src/leads/lead.view.js';
import type { StepTotalView } from '../../src/pipeline/pipeline.module.js';
import { inMemoryDatabase } from './test-database.js';

export const PASSWORD = 'Lilies#2026';
export type Who = 'farhana' | 'karim' | 'sumi';
type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';

export interface Answer<T> {
  status: number;
  body: T;
  text: string;
  headers: Record<string, string>;
}

/** A clock that stands still until a test moves it. */
export class TestClock extends Clock {
  private time = new Date();

  now(): Date {
    return this.time;
  }

  /** Sets the time in Dhaka, such as "2026-12-09 10:00". */
  set(dhaka: string): void {
    this.time = new Date(`${dhaka.replace(' ', 'T')}:00+06:00`);
  }
}

export const RINA = {
  name: 'Rina',
  phone: '01711000000',
  source: 'FACEBOOK',
  note: 'Wedding stage',
  amount: 50000,
};
export const HASAN = { name: 'Hasan', phone: '01822000000', source: 'PHONE', amount: 40000 };

/** The names of the wrong fields in an answer. */
export const wrongFields = (answer: Answer<ErrorBody>): string[] =>
  (answer.body.fields ?? []).map(({ field }) => field);

/** The whole API with its own database, starting on Wednesday 9 Dec 2026 at 10:00 in Dhaka. */
export class TestApi {
  readonly ids = {} as Record<Who, string>;

  private constructor(
    readonly app: NestExpressApplication,
    readonly database: Database,
    readonly clock: TestClock,
    readonly logs: string[],
  ) {}

  static async start(database?: Database): Promise<TestApi> {
    const store = database ?? (await inMemoryDatabase());
    const clock = new TestClock();
    const logs: string[] = [];
    const settings = readSettings({
      DATABASE_URL: 'postgres://in-memory/test',
      JWT_SECRET: randomBytes(32).toString('hex'),
      SEED_USER_PASSWORD: PASSWORD,
    });
    const stream = { write: (line: string) => void logs.push(line) };
    const app = await createApp({ settings, clock, database: store }, stream);
    await app.listen(0, '127.0.0.1');
    return new TestApi(app, store, clock, logs);
  }

  /** Back to Farhana, Karim and Sumi, with no leads. */
  async reset(): Promise<void> {
    this.clock.set('2026-12-09 10:00');
    await this.database.db.execute(sql`truncate history_entries, leads, users`);
    // A low cost keeps the tests fast; the real cost is checked with the seed data.
    const passwordHash = await bcrypt.hash(PASSWORD, 4);
    const people = (['farhana', 'karim', 'sumi'] as const).map((who) => ({
      name: who[0]!.toUpperCase() + who.slice(1),
      email: `${who}@acme.test`,
      role: who === 'farhana' ? ('OWNER' as const) : ('SALESPERSON' as const),
      passwordHash,
      createdAt: this.clock.now(),
    }));
    for (const { id, email } of await this.database.db.insert(users).values(people).returning()) {
      this.ids[email.split('@')[0] as Who] = id;
    }
    this.logs.length = 0;
  }

  stop(): Promise<void> {
    return this.app.close();
  }

  token(who: Who): string {
    return this.app.get(Tokens, { strict: false }).create(this.ids[who]);
  }

  /** Calls the API with a token, or without one when it is empty. */
  async call<T = ErrorBody>(
    token: string,
    method: Method,
    path: string,
    body?: object,
  ): Promise<Answer<T>> {
    const started = request(this.app.getHttpServer())[method](path);
    if (token) started.set('authorization', `Bearer ${token}`);
    return body ? started.send(body) : started;
  }

  as(who: Who) {
    const token = this.token(who);
    const call =
      (method: Method) =>
      <T = ErrorBody>(path: string, body?: object) =>
        this.call<T>(token, method, path, body);
    return { get: call('get'), post: call('post'), patch: call('patch') };
  }

  signIn<T = ErrorBody>(body: object): Promise<Answer<T>> {
    return this.call<T>('', 'post', '/auth/login', body);
  }

  /** Saves a lead through the API; it must succeed. */
  async lead(who: 'karim' | 'sumi', other: object = {}): Promise<LeadView> {
    const answer = await this.as(who).post<LeadView>('/leads', { ...RINA, ...other });
    if (answer.status !== 201) throw new Error(`not saved: ${answer.text}`);
    return answer.body;
  }

  /** Saves leads with only an amount, each with its own phone. */
  async leads(who: 'karim' | 'sumi', amounts: number[]): Promise<LeadView[]> {
    const saved = [];
    const first = await this.database.db.$count(leads);
    for (const [index, amount] of amounts.entries()) {
      const phone = `01900${String(first + index).padStart(6, '0')}`;
      saved.push(await this.lead(who, { phone, amount }));
    }
    return saved;
  }

  move<T = LeadView>(who: Who, id: string, step: string, other: object = {}) {
    return this.as(who).post<T>(`/leads/${id}/step`, { step, ...other });
  }

  handOver<T = LeadView>(who: Who, id: string, to: Who) {
    return this.as(who).post<T>(`/leads/${id}/hand-over`, { salespersonId: this.ids[to] });
  }

  async open(id: string, who: Who = 'farhana'): Promise<LeadView> {
    return (await this.as(who).get<LeadView>(`/leads/${id}`)).body;
  }

  async history(id: string, who: Who = 'farhana'): Promise<HistoryEntryView[]> {
    return (await this.as(who).get<HistoryEntryView[]>(`/leads/${id}/history`)).body;
  }

  async list(who: Who, query = ''): Promise<LeadPageView> {
    return (await this.as(who).get<LeadPageView>(`/leads${query}`)).body;
  }

  async names(who: Who, text: string): Promise<string[]> {
    const { items } = await this.list(who, `?q=${encodeURIComponent(text)}`);
    return items.map((lead) => lead.name);
  }

  async numbers(who: Who): Promise<Record<string, [count: number, total: number]>> {
    const { body } = await this.as(who).get<StepTotalView[]>('/pipeline');
    return Object.fromEntries(body.map((row) => [row.step, [row.count, row.total]]));
  }

  leadsWithPhone(phone: string): Promise<number> {
    return this.database.db.$count(leads, eq(leads.phone, phone));
  }
}

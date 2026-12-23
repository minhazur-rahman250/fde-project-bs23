import { randomBytes } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { TriesLimiter } from '../../src/auth/tries-limiter.js';
import { Tokens } from '../../src/auth/tokens.js';
import type { CallListView, CallPageView, CallView } from '../../src/calls/call.view.js';
import { Clock } from '../../src/common/clock.js';
import type { ErrorBody } from '../../src/common/errors.js';
import { readSettings } from '../../src/common/settings.js';
import { sessions, users } from '../../src/database/schema.js';
import type { CallList } from '../../src/domain/types.js';
import type { HistoryPageView, LeadPageView, LeadView } from '../../src/leads/lead.view.js';
import type { NumbersView } from '../../src/numbers/numbers.module.js';
import { inMemoryDatabase, type TestDatabase } from './test-database.js';

export const PASSWORD = 'Tshirts#2026';
export type Seller = 'sumi' | 'jamil';
export type Who = Seller | 'rahim';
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

  /** Sets the time in Dhaka, such as "2026-12-10 10:00". */
  set(dhaka: string): void {
    this.time = dhakaTime(dhaka);
  }
}

export const dhakaTime = (text: string): Date => new Date(`${text.replace(' ', 'T')}:00+06:00`);

export const SCHOOL = { name: 'The school', phone: '01711000000', note: '150 shirts' };

/** The wrong fields in an answer, each with its code. */
export const wrongFields = (answer: Answer<ErrorBody>): Record<string, string> =>
  Object.fromEntries((answer.body.fields ?? []).map(({ field, code }) => [field, code]));

export const statuses = (answers: { status: number }[]): number[] =>
  answers.map(({ status }) => status);

/** The whole API with its own database, on Thursday 10 Dec 2026 at 10:00 in Dhaka. */
export class TestApi {
  readonly ids = {} as Record<Who, string>;
  private readonly tokens = {} as Record<Who, string>;

  private constructor(
    readonly app: NestExpressApplication,
    readonly store: TestDatabase,
    readonly clock: TestClock,
    readonly logs: string[],
  ) {}

  static async start(store?: TestDatabase): Promise<TestApi> {
    const used = store ?? (await inMemoryDatabase());
    const clock = new TestClock();
    const logs: string[] = [];
    const settings = readSettings({
      DATABASE_URL: 'postgres://in-memory/test',
      DATABASE_CA_FILE: 'not-used',
      JWT_SECRET: randomBytes(32).toString('hex'),
      TWO_STEP_SECRET: randomBytes(32).toString('hex'),
    });
    const stream = { write: (line: string) => void logs.push(line) };
    const app = await createApp({ settings, clock, database: used.database }, stream);
    await app.listen(0, '127.0.0.1');
    return new TestApi(app, used, clock, logs);
  }

  get database() {
    return this.store.database;
  }

  /** Back to Rahim, Sumi and Jamil, signed in, with no leads. */
  async reset(): Promise<void> {
    this.clock.set('2026-12-10 10:00');
    await this.store.asOwner('truncate history_entries, calls, leads, sessions, users');
    // A low cost keeps the tests fast; the real cost is checked with the seed data.
    const passwordHash = await bcrypt.hash(PASSWORD, 4);
    for (const who of ['rahim', 'sumi', 'jamil'] as const) {
      const [user] = await this.database.db
        .insert(users)
        .values({
          name: who[0]!.toUpperCase() + who.slice(1),
          email: `${who}@acme.test`,
          role: who === 'rahim' ? 'MANAGER' : 'SALESPERSON',
          passwordHash,
          createdAt: this.clock.now(),
        })
        .returning();
      this.ids[who] = user!.id;
      this.app.get(TriesLimiter, { strict: false }).clear(user!.email);
      this.tokens[who] = await this.session(user!.id);
    }
    this.logs.length = 0;
  }

  /** A token of a session that stays open for the year of the examples. */
  private async session(userId: string): Promise<string> {
    const expiresAt = dhakaTime('2028-01-01 00:00');
    const [saved] = await this.database.db
      .insert(sessions)
      .values({ userId, createdAt: this.clock.now(), expiresAt })
      .returning();
    return this.app.get(Tokens, { strict: false }).create(saved!.id, expiresAt);
  }

  stop(): Promise<void> {
    return this.app.close();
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

  withToken(token: string) {
    const call =
      (method: Method) =>
      <T = ErrorBody>(path: string, body?: object) =>
        this.call<T>(token, method, path, body);
    return { get: call('get'), post: call('post'), patch: call('patch') };
  }

  as(who: Who) {
    return this.withToken(this.tokens[who]);
  }

  signIn<T = ErrorBody>(who: string, password = PASSWORD, code?: string): Promise<Answer<T>> {
    return this.call<T>('', 'post', '/auth/sign-in', {
      email: `${who}@acme.test`,
      password,
      code,
    });
  }

  /** A new token, from a real sign-in. */
  async tokenOf(who: string, password?: string): Promise<string> {
    return (await this.signIn<{ token: string }>(who, password)).body.token;
  }

  /** Saves a lead through the API; it must succeed. */
  async lead(who: Seller = 'sumi', other: object = {}): Promise<LeadView> {
    return this.must(await this.as(who).post<LeadView>('/leads', { ...SCHOOL, ...other }), 201);
  }

  planAt<T = CallView>(who: Who, leadId: string, when: string, other: object = {}) {
    const [date, time] = when.split(' ');
    const body = { kind: 'CALL', date, time, note: 'About sizes', ...other };
    return this.as(who).post<T>(`/leads/${leadId}/calls`, body);
  }

  /** Plans a call through the API; it must succeed. */
  async planned(who: Seller, leadId: string, when: string, other?: object): Promise<CallView> {
    return this.must(await this.planAt(who, leadId, when, other), 201);
  }

  moveTo<T = CallView>(who: Who, id: string, when: string, reason = 'The school asked') {
    const [date, time] = when.split(' ');
    return this.as(who).post<T>(`/calls/${id}/move`, { date, time, reason });
  }

  done<T = CallView>(who: Who, id: string, whatHappened = 'They want 100 M and 50 L') {
    return this.as(who).post<T>(`/calls/${id}/done`, { whatHappened });
  }

  cancel<T = CallView>(who: Who, id: string, reason = 'School closed') {
    return this.as(who).post<T>(`/calls/${id}/cancel`, { reason });
  }

  handOver<T = LeadView>(leadId: string, to: Who, by: Who = 'rahim') {
    return this.as(by).post<T>(`/leads/${leadId}/hand-over`, { salespersonId: this.ids[to] });
  }

  async callsOf(leadId: string, who: Who = 'rahim'): Promise<CallView[]> {
    return (await this.as(who).get<CallPageView>(`/leads/${leadId}/calls`)).body.items;
  }

  async list(who: Who, list: CallList, more = ''): Promise<CallListView> {
    return (await this.as(who).get<CallListView>(`/calls?list=${list}${more}`)).body;
  }

  async leads(who: Who, query = ''): Promise<LeadPageView> {
    return (await this.as(who).get<LeadPageView>(`/leads${query}`)).body;
  }

  async history(leadId: string, who: Who = 'rahim') {
    const path = `/leads/${leadId}/history?pageSize=100`;
    return (await this.as(who).get<HistoryPageView>(path)).body.items;
  }

  /** Each salesperson's overdue and done calls. */
  async numbers(): Promise<Record<string, [overdue: number, done: number]>> {
    const { body } = await this.as('rahim').get<NumbersView[]>('/numbers');
    return Object.fromEntries(body.map((row) => [row.salesperson.name, [row.overdue, row.done]]));
  }

  private must<T>(answer: Answer<T>, status: number): T {
    if (answer.status !== status) throw new Error(`${answer.status}: ${answer.text}`);
    return answer.body;
  }
}

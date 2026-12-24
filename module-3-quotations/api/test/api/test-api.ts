import { randomBytes } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { TriesLimiter } from '../../src/auth/tries-limiter.js';
import { Tokens } from '../../src/auth/tokens.js';
import { Clock } from '../../src/common/clock.js';
import type { ErrorBody } from '../../src/common/errors.js';
import { readSettings } from '../../src/common/settings.js';
import { productChanges, products, sessions, users } from '../../src/database/schema.js';
import type { DealPageView, HistoryPageView, OpenDealView } from '../../src/deals/deal.view.js';
import type { MadeView } from '../../src/quotations/made.view.js';
import type { QuotationView } from '../../src/quotations/quotation.view.js';
import { inMemoryDatabase, type TestDatabase } from './test-database.js';

export const PASSWORD = 'Teakwood#2026';
export type Seller = 'rafiq' | 'mitu';
export type Who = Seller | 'farida';
type StepName = 'ask' | 'take-back' | 'approve' | 'send-back' | 'send' | 'accept' | 'reject';
/** A quotation as somebody opened it. */
type Seen = Pick<QuotationView, 'id' | 'version'>;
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

  /** Sets the time in Dhaka, such as "2026-12-01 10:00", with or without seconds. */
  set(dhaka: string): void {
    this.time = dhakaTime(dhaka);
  }
}

export const dhakaTime = (text: string): Date => new Date(`${text.replace(' ', 'T')}+06:00`);

/** A date counted from 1 December; day 32 is 1 January. */
export const dayOfDecember = (day: number): string =>
  new Date(Date.UTC(2026, 11, day)).toISOString().slice(0, 10);

export const HASAN = {
  customer: 'Mr Hasan',
  phone: '01711000000',
  note: 'a sofa set',
  expectedAmount: 80_000,
};

/** The price list of every test. */
export const PRICES = { sofa: 60_000, small: 45_000, cushion: 1_500, dining: 1_20_000 };
export type ProductKey = keyof typeof PRICES;
export type Wanted = [product: ProductKey | (string & {}), quantity?: unknown][];

/** The wrong fields in an answer, each with its code. */
export const wrongFields = (answer: Answer<ErrorBody>): Record<string, string> =>
  Object.fromEntries((answer.body.fields ?? []).map(({ field, code }) => [field, code]));

export const statuses = (answers: { status: number }[]): number[] =>
  answers.map(({ status }) => status);

/** The whole API with its own database, on Tuesday 1 Dec 2026 at 10:00 in Dhaka. */
export class TestApi {
  readonly ids = {} as Record<Who, string>;
  readonly products = {} as Record<ProductKey, string>;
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

  /** Back to Farida, Rafiq and Mitu, signed in, with a price list and no deals. */
  async reset(): Promise<void> {
    this.clock.set('2026-12-01 10:00');
    await this.store.asOwner(
      'truncate history_entries, quotation_lines, quotations, deals, product_changes, products, sessions, users',
    );
    // A low cost keeps the tests fast; the real cost is checked with the seed data.
    const passwordHash = await bcrypt.hash(PASSWORD, 4);
    for (const who of ['farida', 'rafiq', 'mitu'] as const) {
      const [user] = await this.database.db
        .insert(users)
        .values({
          name: who[0]!.toUpperCase() + who.slice(1),
          email: `${who}@acme.test`,
          role: who === 'farida' ? 'DIRECTOR' : 'SALESPERSON',
          passwordHash,
          createdAt: this.clock.now(),
        })
        .returning();
      this.ids[who] = user!.id;
      this.app.get(TriesLimiter, { strict: false }).clear(user!.email);
      this.tokens[who] = await this.session(user!.id);
    }
    await this.addPrices();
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
    return { get: call('get'), post: call('post'), patch: call('patch'), put: call('put') };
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

  /** Saves a deal through the API; it must succeed. */
  async deal(who: Seller = 'rafiq', other: object = {}): Promise<OpenDealView> {
    const answer = await this.as(who).post<OpenDealView>('/deals', { ...HASAN, ...other });
    return this.must(answer, 201);
  }

  /** Lines for a request; a product is named by its key here, or by any other id. */
  lines(wanted: Wanted): object[] {
    return wanted.map(([product, quantity = 1]) => ({
      productId: this.products[product as ProductKey] ?? product,
      quantity,
    }));
  }

  make<T = MadeView>(who: Who, dealId: string, wanted: Wanted) {
    return this.as(who).post<T>(`/deals/${dealId}/quotations`, { lines: this.lines(wanted) });
  }

  remake<T = MadeView>(who: Who, dealId: string, fromQuotationId: string) {
    return this.as(who).post<T>(`/deals/${dealId}/quotations`, { fromQuotationId });
  }

  change<T = OpenDealView>(who: Who, { id, version }: Seen, wanted: Wanted) {
    return this.as(who).put<T>(`/quotations/${id}/lines`, { lines: this.lines(wanted), version });
  }

  /** One step of a quotation, such as "send". */
  step<T = OpenDealView>(who: Who, { id, version }: Seen, step: StepName, comment?: string) {
    const hasVersion = ['ask', 'send', 'approve', 'send-back'].includes(step);
    return this.as(who).post<T>(
      `/quotations/${id}/${step}`,
      hasVersion ? { version, ...(step === 'send-back' && { comment }) } : undefined,
    );
  }

  /** A step that must succeed; gives the quotation after it. */
  async did(who: Who, seen: Seen, step: StepName, comment?: string): Promise<QuotationView> {
    const deal = this.must(await this.step(who, seen, step, comment), 200);
    return deal.quotations.find(({ id }) => id === seen.id)!;
  }

  /** Makes a draft; it must succeed. */
  async draft(who: Seller, dealId: string, wanted: Wanted = [['sofa']]): Promise<QuotationView> {
    return this.must(await this.make(who, dealId, wanted), 201).deal.quotations[0]!;
  }

  /** Makes and sends a quotation, with the director's approval where it is needed. */
  async sent(who: Seller, dealId: string, wanted: Wanted = [['sofa']]): Promise<QuotationView> {
    let quotation = await this.draft(who, dealId, wanted);
    if (quotation.needsApproval) {
      quotation = await this.did(who, quotation, 'ask');
      quotation = await this.did('farida', quotation, 'approve');
    }
    return this.did(who, quotation, 'send');
  }

  /** A deal that is Won with these products. */
  async won(who: Seller = 'rafiq', wanted?: Wanted, other?: object): Promise<OpenDealView> {
    const { id } = await this.deal(who, other);
    await this.did(who, await this.sent(who, id, wanted), 'accept');
    return this.open(id);
  }

  async lost(who: Seller = 'rafiq'): Promise<OpenDealView> {
    const { id } = await this.deal(who);
    return this.must(await this.lose(who, id), 200);
  }

  lose<T = OpenDealView>(who: Who, dealId: string, reason = 'bought elsewhere') {
    return this.as(who).post<T>(`/deals/${dealId}/lost`, { reason });
  }

  async open(dealId: string, who: Who = 'farida'): Promise<OpenDealView> {
    return this.must(await this.as(who).get<OpenDealView>(`/deals/${dealId}`), 200);
  }

  /** The status of every version of a deal, the first version first. */
  async statusesOf(dealId: string): Promise<string[]> {
    const { quotations } = await this.open(dealId);
    return quotations.map(({ status }) => status).reverse();
  }

  async deals(who: Who, query = ''): Promise<DealPageView> {
    return this.must(await this.as(who).get<DealPageView>(`/deals${query}`), 200);
  }

  async history(dealId: string, who: Who = 'farida') {
    const path = `/deals/${dealId}/history?pageSize=100`;
    return (await this.as(who).get<HistoryPageView>(path)).body.items;
  }

  /** The director adds a product; gives its id. */
  async product(name: string, price: number): Promise<string> {
    const answer = await this.as('farida').post<{ id: string }>('/products', { name, price });
    return this.must(answer, 201).id;
  }

  private async addPrices(): Promise<void> {
    const names = { sofa: 'Sofa', small: 'Small sofa', cushion: 'Cushion', dining: 'Dining set' };
    const createdAt = this.clock.now();
    for (const key of Object.keys(PRICES) as ProductKey[]) {
      const values = { name: names[key], price: PRICES[key] };
      const [saved] = await this.database.db
        .insert(products)
        .values({ ...values, createdAt })
        .returning();
      this.products[key] = saved!.id;
      const about = { productId: saved!.id, actorId: this.ids.farida, listed: true };
      await this.database.db
        .insert(productChanges)
        .values({ ...values, ...about, happenedAt: createdAt });
    }
  }

  private must<T>(answer: Answer<T>, status: number): T {
    if (answer.status !== status) throw new Error(`${answer.status}: ${answer.text}`);
    return answer.body;
  }
}

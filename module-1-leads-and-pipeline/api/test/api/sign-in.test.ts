import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import type { SignInView } from '../../src/auth/auth.controller.js';
import { SignInLimiter } from '../../src/auth/sign-in-limiter.js';
import { users } from '../../src/database/schema.js';
import type { PersonView, UserView } from '../../src/users/user.view.js';
import { PASSWORD, TestApi, TestClock, wrongFields } from './test-api.js';

let api: TestApi;
beforeAll(async () => {
  api = await TestApi.start();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

const karim = { email: 'karim@acme.test', password: PASSWORD };
/** Each test uses its own email for wrong tries, because the count outlives a test. */
const wrong = (email: string) => api.signIn({ email, password: 'Wrong#1' });

describe('signing in', () => {
  test('signs in with a correct email and password', async () => {
    const answer = await api.signIn<SignInView>({ ...karim, email: ' Karim@Acme.test ' });
    expect(answer.status).toBe(200);
    expect(answer.body.user).toEqual({ id: api.ids.karim, name: 'Karim', role: 'SALESPERSON' });
    const me = await api.call<UserView>(answer.body.token, 'get', '/me');
    expect(me.body.name).toBe('Karim');
  });

  test('refuses sign-in with a wrong password', async () => {
    const answer = await wrong('karim@acme.test');
    expect(answer.status).toBe(401);
    expect(answer.body).toEqual({
      statusCode: 401,
      code: 'WRONG_SIGN_IN',
      message: 'Email or password is wrong',
    });
  });

  test('answers the same for an unknown email and a wrong password', async () => {
    const unknown = await wrong('nobody@acme.test');
    const known = await wrong('sumi@acme.test');
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(known.body);
  });

  test('refuses sign-in without an email', async () => {
    const answer = await api.signIn({ password: PASSWORD });
    expect(answer.status).toBe(422);
    expect(answer.body.fields).toEqual([{ field: 'email', message: 'Enter your email.' }]);
  });

  test('names a missing password, and both when the body is not an object', async () => {
    expect(wrongFields(await api.signIn({ email: karim.email, password: '' }))).toEqual([
      'password',
    ]);
    expect(wrongFields(await api.signIn([]))).toEqual(['email', 'password']);
  });

  test('refuses a password longer than bcrypt can read', async () => {
    const answer = await api.signIn({ email: 'long@acme.test', password: 'x'.repeat(73) });
    expect(answer.status).toBe(401);
  });
});

describe('too many wrong tries', () => {
  test('blocks sign-in for 15 minutes after five wrong tries', async () => {
    const email = 'karim@acme.test';
    api.clock.set('2026-12-10 10:00');
    for (let i = 0; i < 5; i++) expect((await wrong(email)).status).toBe(401);
    api.clock.set('2026-12-10 10:14');
    const blocked = await api.signIn(karim);
    expect(blocked.status).toBe(429);
    expect(blocked.text).not.toContain('token');
    expect((await api.signIn({ email: 'sumi@acme.test', password: PASSWORD })).status).toBe(200);
    api.clock.set('2026-12-10 10:16');
    expect((await api.signIn(karim)).status).toBe(200);
  });

  test('starts the count again after a correct sign-in', async () => {
    const sumi = { email: 'sumi@acme.test', password: PASSWORD };
    api.clock.set('2026-12-11 10:00');
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 4; i++) expect((await wrong(sumi.email)).status).toBe(401);
      expect((await api.signIn(sumi)).status).toBe(200);
    }
  });

  test('blocks guesses that are sent together', async () => {
    const answers = await Promise.all(Array.from({ length: 8 }, () => wrong('many@acme.test')));
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(3);
  });

  test('remembers at most 10,000 emails, dropping the oldest', () => {
    const limiter = new SignInLimiter(new TestClock());
    for (let i = 0; i < 5; i++) limiter.allow('first');
    expect(limiter.allow('first')).toBe(false);
    for (let i = 0; i < 9_999; i++) limiter.allow(`made-up-${i}`);
    expect(limiter.allow('first')).toBe(false);
    limiter.allow('one more');
    expect(limiter.allow('first')).toBe(true);
  });
});

describe('access', () => {
  test('refuses requests without a token', async () => {
    await api.lead('karim');
    const answer = await api.call('', 'get', '/leads');
    expect(answer.status).toBe(401);
    expect(answer.body.code).toBe('NOT_SIGNED_IN');
    expect(answer.text).not.toContain('Rina');
  });

  test('ends a sign-in after 8 hours', async () => {
    const token = api.token('karim');
    api.clock.set('2026-12-09 17:59');
    expect((await api.call(token, 'get', '/me')).status).toBe(200);
    api.clock.set('2026-12-09 18:00');
    expect((await api.call(token, 'get', '/me')).status).toBe(401);
  });

  test('refuses an altered token, another secret and an unsigned token', async () => {
    const [head, body, signature] = api.token('karim').split('.');
    const farhana = api.token('farhana').split('.')[1];
    const other = new JwtService({ secret: 'x'.repeat(32) }).sign({ sub: api.ids.farhana });
    const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url');
    const tokens = [`${head}.${farhana}.${signature}`, other, `${none}.${body}.`, 'nonsense'];
    for (const token of tokens) expect((await api.call(token, 'get', '/me')).status).toBe(401);
  });

  test('ends the access of a removed user, and follows a changed role, at once', async () => {
    const token = api.token('sumi');
    expect((await api.call(token, 'get', '/salespeople')).status).toBe(403);
    const sumi = eq(users.id, api.ids.sumi);
    await api.database.db.update(users).set({ role: 'OWNER' }).where(sumi);
    expect((await api.call(token, 'get', '/salespeople')).status).toBe(200);
    await api.database.db.delete(users).where(sumi);
    expect((await api.call(token, 'get', '/salespeople')).status).toBe(401);
  });

  test('gives the owner, and nobody else, the list of salespeople', async () => {
    const answer = await api.as('farhana').get<PersonView[]>('/salespeople');
    expect(answer.body).toEqual([
      { id: api.ids.karim, name: 'Karim' },
      { id: api.ids.sumi, name: 'Sumi' },
    ]);
    const refused = await api.as('karim').get('/salespeople');
    expect(refused.status).toBe(403);
    expect(refused.body.code).toBe('OWNER_ONLY');
  });
});

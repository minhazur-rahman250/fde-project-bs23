import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import { users } from '../../src/database/schema.js';
import { JWT_SECRET, PASSWORD, TestApi, badFields } from './harness.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start()));
afterAll(() => api.stop());

const signIn = (email?: string, password?: string) =>
  api.anyone.post('/auth/login').send({ email, password });

describe('US-01 sign in', () => {
  test('AC-01.1 signs in with a correct email and password', async () => {
    const answer = await signIn('Shirin@acme.test', PASSWORD);
    expect(answer.status).toBe(200);
    expect(answer.body.user).toEqual({
      id: api.id('shirin'),
      name: 'শিরিন আক্তার',
      role: 'employee',
    });
    const me = await api.anyone.get('/me').set('authorization', `Bearer ${answer.body.token}`);
    expect(me.body).toEqual(answer.body.user);
  });

  test('AC-01.2 refuses sign-in with a wrong password', async () => {
    const wrong = await signIn('shirin@acme.test', 'Wrong#1');
    const unknown = await signIn('nobody@acme.test', PASSWORD);
    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual({ statusCode: 401, message: 'Email or password is wrong' });
    expect(unknown.body).toEqual(wrong.body);
  });

  test('AC-01.3 refuses sign-in without an email', async () => {
    const answer = await signIn(undefined, PASSWORD);
    expect(answer.status).toBe(422);
    expect(answer.body.errors).toEqual([{ field: 'email', message: 'Enter your email.' }]);
    expect(badFields((await signIn(' ', '')).body)).toEqual(['email', 'password']);
  });

  test('AC-01.4 stores passwords only as hashes', async () => {
    const employee = {
      name: 'Hash Check',
      email: 'hash@acme.test',
      password: 'Plain#Text1',
      role: 'employee',
      team_id: 1,
    };
    const answer = await api.as('nasrin').post('/employees', employee);
    expect(answer.status).toBe(201);
    expect(JSON.stringify(answer.body)).not.toMatch(/password|Plain#Text1|\$2/);
    const [saved] = await api.database.db
      .select()
      .from(users)
      .where(eq(users.email, 'hash@acme.test'));
    expect(saved!.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect((await signIn('hash@acme.test', 'Plain#Text1')).status).toBe(200);
  });

  test('AC-01.5 refuses requests without a token', async () => {
    const answer = await api.anyone.get('/leave-requests');
    expect(answer.status).toBe(401);
    expect(answer.body).toEqual({ statusCode: 401, message: 'Sign in to continue.' });
  });
});

describe('tokens', () => {
  const call = (token: string) =>
    api.anyone
      .get('/me')
      .set('authorization', `Bearer ${token}`)
      .then((answer) => answer.status);

  test('refuses an expired, altered, unsigned or foreign token', async () => {
    const jwt = new JwtService({ secret: JWT_SECRET });
    const sub = api.id('nasrin');
    const good = jwt.sign({ sub });
    const [head, , signature] = good.split('.');
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    expect(await call(good)).toBe(200);
    expect(await call(jwt.sign({ sub }, { expiresIn: -1 }))).toBe(401);
    expect(await call([head, encode({ sub: 2 }), signature].join('.'))).toBe(401);
    expect(await call(`${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub })}.`)).toBe(401);
    expect(await call(jwt.sign({ sub }, { secret: 'x'.repeat(40) }))).toBe(401);
    expect(await call(jwt.sign({ sub: 9999 }))).toBe(401);
  });

  test('gives tokens that last 8 hours', async () => {
    const { token } = (await signIn('jamal@acme.test', PASSWORD)).body;
    const { iat, exp } = new JwtService().decode<{ iat: number; exp: number }>(token);
    expect(exp - iat).toBe(8 * 3600);
  });
});

describe('repeated wrong sign-ins', () => {
  beforeEach(() => void (api.logs.length = 0));

  test('blocks an email for 15 minutes after 5 wrong tries, with the same answer', async () => {
    for (let i = 0; i < 5; i++)
      expect((await signIn('kamal@acme.test', 'Wrong#1')).status).toBe(401);
    const blocked = await signIn('KAMAL@acme.test', PASSWORD);
    expect(blocked.status).toBe(401);
    expect(blocked.body).toEqual({ statusCode: 401, message: 'Email or password is wrong' });
    expect(api.logs.join()).toContain('sign-in blocked');
    expect(api.logs.join()).not.toContain('kamal');
    expect((await signIn('farida@acme.test', PASSWORD)).status).toBe(200);
    api.clock.moveBy(15 * 60_000);
    expect((await signIn('kamal@acme.test', PASSWORD)).status).toBe(200);
  });

  test('counts tries sent at the same moment', async () => {
    const tries = Array.from({ length: 8 }, () => signIn('rubel@acme.test', 'Wrong#1'));
    await Promise.all(tries);
    expect(api.logs.filter((line) => line.includes('sign-in blocked'))).toHaveLength(3);
  });
});

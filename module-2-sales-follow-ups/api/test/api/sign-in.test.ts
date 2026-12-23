import { describe, expect, test } from '@jest/globals';
import { codeAt, stepAt } from '../../src/auth/two-step.js';
import type { UserView } from '../../src/common/user.view.js';
import { routesOf } from './routes.js';
import { PASSWORD, statuses, wrongFields, type Answer, type TestApi } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
interface SignedIn {
  token: string;
  user: UserView;
}

describe('sign in', () => {
  test('signs in with a correct email and password', async () => {
    const { status, body } = await api().signIn<SignedIn>('Sumi');
    expect(status).toBe(200);
    expect(body.user).toEqual({
      id: api().ids.sumi,
      name: 'Sumi',
      role: 'SALESPERSON',
      twoStepOn: false,
    });
    const me = await api().withToken(body.token).get<UserView>('/me');
    expect(me.body).toEqual(body.user);
  });

  test('refuses a wrong password and an unknown email alike', async () => {
    const wrong = await api().signIn('sumi', 'Wrong#2026');
    const unknown = await api().signIn('nobody');
    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual({
      statusCode: 401,
      code: 'WRONG_SIGN_IN',
      message: 'The email or password is wrong.',
    });
    expect(unknown.body).toEqual(wrong.body);
    expect(unknown.status).toBe(401);
  });

  test('refuses sign-in without an email', async () => {
    const answer = await api().call('', 'post', '/auth/sign-in', { password: PASSWORD });
    expect(answer.status).toBe(422);
    expect(wrongFields(answer)).toEqual({ email: 'REQUIRED' });
  });

  test('refuses every request without a token', async () => {
    const open = [];
    for (const { method, path } of routesOf(api().app)) {
      const answer = await api().call('', method, path.replace(':id', api().ids.sumi));
      if (answer.status !== 401) open.push(`${method} ${path}`);
    }
    // An empty sign-in form is answered with 422.
    expect(open.sort()).toEqual(['get /health', 'post /auth/sign-in']);
    for (const token of ['nonsense', 'a.b.c']) {
      expect((await api().withToken(token).get('/leads')).status).toBe(401);
    }
  });

  test('blocks sign-in for 15 minutes after five wrong tries', async () => {
    for (let count = 0; count < 5; count++) {
      expect((await api().signIn('sumi', 'Wrong#2026')).status).toBe(401);
    }
    api().clock.set('2026-12-10 10:14');
    const blocked = await api().signIn('sumi');
    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ code: 'TOO_MANY_TRIES' });
    expect((await api().signIn('jamil')).status).toBe(200);
    api().clock.set('2026-12-10 10:16');
    expect((await api().signIn('sumi')).status).toBe(200);
  });

  test('ends a session after 8 hours', async () => {
    const token = await api().tokenOf('sumi');
    api().clock.set('2026-12-10 17:59');
    expect((await api().withToken(token).get('/me')).status).toBe(200);
    api().clock.set('2026-12-10 18:01');
    expect((await api().withToken(token).get('/me')).status).toBe(401);
  });

  test('ends the session when the user signs out', async () => {
    const token = await api().tokenOf('sumi');
    const other = await api().tokenOf('sumi');
    expect((await api().withToken(token).post('/auth/sign-out')).status).toBe(204);
    expect((await api().withToken(token).get('/me')).status).toBe(401);
    expect((await api().withToken(other).get('/me')).status).toBe(200);
  });
});

/** Reads a key in the form phone apps take. */
function fromBase32(text: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...text].map((c) => alphabet.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
}

const codeNow = (from: TestApi, key: string, minutesAgo = 0): string =>
  codeAt(fromBase32(key), stepAt(from.clock.now()) - minutesAgo * 2);

/** Turns two-step sign-in on for Rahim and goes on to 10:05, so that the next code is new. */
async function withTwoStep(from: TestApi): Promise<string> {
  const { body } = await from.as('rahim').post<{ key: string; address: string }>('/me/two-step');
  expect(body.address).toContain(`secret=${body.key}`);
  const code = codeNow(from, body.key);
  expect((await from.as('rahim').post('/me/two-step/confirm', { code })).status).toBe(204);
  from.clock.set('2026-12-10 10:05');
  return body.key;
}

describe('two-step sign-in', () => {
  const wrongCode = (answer: Answer<unknown>) => expect(answer.status).toBe(401);

  test('turns on two-step sign-in with a code', async () => {
    const rahim = api().as('rahim');
    expect((await rahim.post('/me/two-step/confirm', { code: '123456' })).status).toBe(409);
    const { body } = await rahim.post<{ key: string }>('/me/two-step');
    const wrong = await rahim.post('/me/two-step/confirm', { code: 'abcdef' });
    expect(wrongFields(wrong)).toEqual({ code: 'WRONG_CODE' });
    expect((await rahim.get<UserView>('/me')).body.twoStepOn).toBe(false);
    const code = codeNow(api(), body.key);
    expect((await rahim.post('/me/two-step/confirm', { code })).status).toBe(204);
    expect((await rahim.get<UserView>('/me')).body.twoStepOn).toBe(true);
    expect((await rahim.post('/me/two-step')).body).toMatchObject({ code: 'TWO_STEP_IS_ON' });
    const again = await rahim.post('/me/two-step/confirm', { code });
    expect(again.body).toMatchObject({ code: 'TWO_STEP_IS_ON' });
  });

  test('asks for a code after the password', async () => {
    const key = await withTwoStep(api());
    const answer = await api().signIn('rahim');
    expect(answer.status).toBe(401);
    expect(answer.body).toEqual({
      statusCode: 401,
      code: 'CODE_NEEDED',
      message: 'Enter the code from your phone app.',
    });
    expect((await api().signIn('rahim', 'Wrong#2026')).body.code).toBe('WRONG_SIGN_IN');
    expect((await api().signIn('rahim', PASSWORD, codeNow(api(), key))).status).toBe(200);
  });

  test('refuses a wrong, an old and a used code', async () => {
    const key = await withTwoStep(api());
    const right = codeNow(api(), key);
    const other = right === '000000' ? '000001' : '000000';
    wrongCode(await api().signIn('rahim', PASSWORD, other));
    wrongCode(await api().signIn('rahim', PASSWORD, codeNow(api(), key, 5)));
    expect((await api().signIn('rahim', PASSWORD, right)).status).toBe(200);
    wrongCode(await api().signIn('rahim', PASSWORD, right));
  });

  test('turns off two-step sign-in only with a code', async () => {
    const key = await withTwoStep(api());
    const rahim = api().as('rahim');
    const wrong = await rahim.post('/me/two-step/turn-off', { code: 'abcdef' });
    expect(wrong.status).toBe(422);
    expect((await api().signIn('rahim')).status).toBe(401);
    const code = codeNow(api(), key);
    expect((await rahim.post('/me/two-step/turn-off', { code })).status).toBe(204);
    expect((await api().signIn('rahim')).status).toBe(200);
    const again = await rahim.post('/me/two-step/turn-off', { code });
    expect(again.body).toMatchObject({ code: 'TWO_STEP_NOT_STARTED' });
  });

  test('stops guesses of a code by someone with the password', async () => {
    await withTwoStep(api());
    const answers = [];
    for (let count = 0; count < 6; count++) {
      answers.push(await api().signIn('rahim', PASSWORD, count % 2 ? 'abcdef' : undefined));
    }
    expect(statuses(answers)).toEqual([401, 401, 401, 401, 401, 429]);
  });
});

describe('the password', () => {
  const change = (token: string, presentPassword: string, newPassword: string) =>
    api().withToken(token).post('/me/password', { presentPassword, newPassword });

  test('changes the password and ends the other sessions', async () => {
    const [here, there] = [await api().tokenOf('sumi'), await api().tokenOf('sumi')];
    expect((await change(here, PASSWORD, 'Cotton&Thread7')).status).toBe(204);
    expect((await api().withToken(here).get('/me')).status).toBe(200);
    expect((await api().withToken(there).get('/me')).status).toBe(401);
    expect((await api().signIn('sumi')).status).toBe(401);
    expect((await api().signIn('sumi', 'Cotton&Thread7')).status).toBe(200);
  });

  test('refuses a password change with a wrong present password', async () => {
    const token = await api().tokenOf('sumi');
    const answer = await change(token, 'Wrong#2026', 'Cotton&Thread7');
    expect(answer.status).toBe(422);
    expect(wrongFields(answer)).toEqual({ presentPassword: 'WRONG_PASSWORD' });
    expect((await api().signIn('sumi')).status).toBe(200);
    for (let count = 0; count < 4; count++) await change(token, 'Wrong#2026', 'Cotton&Thread7');
    expect((await change(token, PASSWORD, 'Cotton&Thread7')).status).toBe(429);
  });

  test('refuses a short and a well-known password', async () => {
    const token = await api().tokenOf('sumi');
    const problem = async (next: string) => wrongFields(await change(token, PASSWORD, next));
    expect(await problem('short1')).toEqual({ newPassword: 'TOO_SHORT' });
    expect(await problem('password123')).toEqual({ newPassword: 'WELL_KNOWN' });
    expect(await problem('Password123')).toEqual({ newPassword: 'WELL_KNOWN' });
    expect(await problem('শার্ট'.repeat(10))).toEqual({ newPassword: 'TOO_LONG' });
    expect(await problem('')).toEqual({ newPassword: 'REQUIRED' });
    expect((await api().signIn('sumi')).status).toBe(200);
  });
});

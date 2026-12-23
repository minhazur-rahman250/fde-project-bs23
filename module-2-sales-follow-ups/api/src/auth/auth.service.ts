import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { Refusal } from '../common/errors.js';
import { SecurityLog } from '../common/security-log.js';
import { SessionsRepository } from '../database/sessions.repository.js';
import { toCaller, UsersRepository, type UserRow } from '../database/users.repository.js';
import type { Caller } from '../domain/types.js';
import { isPassword } from './passwords.js';
import { Tokens } from './tokens.js';
import { TriesLimiter } from './tries-limiter.js';
import { TwoStep } from './two-step.service.js';

/** The longest email address there can be; it also keeps the limiter's memory small. */
const MAX_EMAIL = 254;
const SESSION_MS = 8 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly security = new SecurityLog();

  constructor(
    private readonly users: UsersRepository,
    private readonly sessions: SessionsRepository,
    private readonly tokens: Tokens,
    private readonly limiter: TriesLimiter,
    private readonly twoStep: TwoStep,
    private readonly clock: Clock,
  ) {}

  async signIn(typedEmail: string, password: string, code?: string) {
    const email = typedEmail.toLowerCase().slice(0, MAX_EMAIL);
    if (!this.limiter.allow(email)) {
      this.security.record('SIGN_IN_BLOCKED');
      throw new Refusal('TOO_MANY_TRIES');
    }
    const user = await this.checked(email, password, code);
    this.limiter.clear(email);
    const { token, sessionId } = await this.startSession(user.id);
    this.security.record('SIGNED_IN', user.id);
    return { token, user: toCaller(user, sessionId) };
  }

  signOut(caller: Caller): Promise<void> {
    return this.sessions.end(caller.sessionId, this.clock.now());
  }

  private async checked(email: string, password: string, code?: string): Promise<UserRow> {
    const user = await this.users.findByEmail(email);
    const matches = await isPassword(password, user?.passwordHash);
    if (!user?.active || !matches) {
      this.security.record('SIGN_IN_FAILED', user?.id);
      throw new Refusal('WRONG_SIGN_IN');
    }
    if (!user.twoStepOn) return user;
    if (!code) throw new Refusal('CODE_NEEDED');
    if (await this.twoStep.accepts(user, code)) return user;
    this.security.record('SIGN_IN_FAILED', user.id);
    throw new Refusal('WRONG_CODE');
  }

  private async startSession(userId: string) {
    const createdAt = this.clock.now();
    const expiresAt = new Date(createdAt.getTime() + SESSION_MS);
    const sessionId = await this.sessions.insert({ userId, createdAt, expiresAt });
    return { sessionId, token: this.tokens.create(sessionId, expiresAt) };
  }
}

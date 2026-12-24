import { Injectable } from '@nestjs/common';
import { hashPassword, isPassword } from '../auth/passwords.js';
import { TriesLimiter } from '../auth/tries-limiter.js';
import { TwoStep } from '../auth/two-step.service.js';
import { Clock } from '../common/clock.js';
import { Refusal, wrongField } from '../common/errors.js';
import { SecurityLog } from '../common/security-log.js';
import { Database } from '../database/database.js';
import { SessionsRepository } from '../database/sessions.repository.js';
import { UsersRepository, type UserRow } from '../database/users.repository.js';
import type { Caller } from '../domain/types.js';

/** What a user may change about their own account. */
@Injectable()
export class AccountService {
  private readonly security = new SecurityLog();

  constructor(
    private readonly database: Database,
    private readonly users: UsersRepository,
    private readonly sessions: SessionsRepository,
    private readonly limiter: TriesLimiter,
    private readonly twoStep: TwoStep,
    private readonly clock: Clock,
  ) {}

  async changePassword(caller: Caller, present: string, next: string): Promise<void> {
    await this.limited(caller, async (user) => {
      if (!(await isPassword(present, user.passwordHash))) {
        throw wrongField('presentPassword', 'WRONG_PASSWORD');
      }
    });
    const passwordHash = await hashPassword(next);
    await this.database.transaction(async (tx) => {
      await this.users.update(caller.id, { passwordHash }, tx);
      await this.sessions.endAll(tx, caller.id, this.clock.now(), caller.sessionId);
    });
    this.security.record('PASSWORD_CHANGED', caller.id);
  }

  async startTwoStep(caller: Caller): Promise<{ key: string; address: string }> {
    const user = await this.userOf(caller);
    if (user.twoStepOn) throw new Refusal('TWO_STEP_IS_ON');
    const key = await this.twoStep.start(user.id);
    const label = encodeURIComponent(`Acme Furniture:${user.email}`);
    return { key, address: `otpauth://totp/${label}?secret=${key}&issuer=Acme%20Furniture` };
  }

  async confirmTwoStep(caller: Caller, code: string): Promise<void> {
    await this.limited(caller, async (user) => {
      if (user.twoStepOn) throw new Refusal('TWO_STEP_IS_ON');
      if (!user.twoStepKey) throw new Refusal('TWO_STEP_NOT_STARTED');
      await this.mustAccept(user, code);
    });
    await this.users.update(caller.id, { twoStepOn: true });
    this.security.record('TWO_STEP_ON', caller.id);
  }

  async turnOffTwoStep(caller: Caller, code: string): Promise<void> {
    await this.limited(caller, async (user) => {
      if (!user.twoStepOn) throw new Refusal('TWO_STEP_NOT_STARTED');
      await this.mustAccept(user, code);
    });
    await this.users.update(caller.id, { twoStepOn: false, twoStepKey: null });
    this.security.record('TWO_STEP_OFF', caller.id);
  }

  private async mustAccept(user: UserRow, code: string): Promise<void> {
    if (!(await this.twoStep.accepts(user, code))) throw wrongField('code', 'WRONG_CODE');
  }

  /** Counts tries, so that a found open screen cannot be used to guess. */
  private async limited(caller: Caller, check: (user: UserRow) => Promise<void>): Promise<void> {
    if (!this.limiter.allow(caller.id)) throw new Refusal('TOO_MANY_TRIES');
    await check(await this.userOf(caller));
    this.limiter.clear(caller.id);
  }

  /** Users are never deleted, so the caller always has a row. */
  private async userOf(caller: Caller): Promise<UserRow> {
    return (await this.users.findById(caller.id))!;
  }
}

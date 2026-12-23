import { Inject, Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { SETTINGS, type Settings } from '../common/settings.js';
import { UsersRepository, type UserRow } from '../database/users.repository.js';
import { KeyBox, matchingStep, newKey, toBase32 } from './two-step.js';

@Injectable()
export class TwoStep {
  private readonly box: KeyBox;

  constructor(
    @Inject(SETTINGS) settings: Settings,
    private readonly users: UsersRepository,
    private readonly clock: Clock,
  ) {
    this.box = new KeyBox(settings.twoStepSecret);
  }

  /** Saves a new key and returns it in the form for phone apps. */
  async start(userId: string): Promise<string> {
    const key = newKey();
    await this.users.update(userId, { twoStepKey: this.box.close(key) });
    return toBase32(key);
  }

  /** Whether the code is right and was not used before. */
  async accepts(user: UserRow, code: string): Promise<boolean> {
    if (!user.twoStepKey) return false;
    const step = matchingStep(this.box.open(user.twoStepKey), code, this.clock.now());
    return step !== null && this.users.useCode(user.id, step);
  }
}

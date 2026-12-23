import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Clock } from '../common/clock.js';
import { isId } from '../common/fields.js';
import { SETTINGS, type Settings } from '../common/settings.js';

const EIGHT_HOURS = 8 * 60 * 60;

/** Tokens hold only the user's id and their end time; the role is read from the database. */
@Injectable()
export class Tokens {
  private readonly jwt: JwtService;

  constructor(
    @Inject(SETTINGS) settings: Settings,
    private readonly clock: Clock,
  ) {
    this.jwt = new JwtService({ secret: settings.jwtSecret });
  }

  create(userId: string): string {
    const iat = this.seconds();
    return this.jwt.sign({ sub: userId, iat, exp: iat + EIGHT_HOURS }, { algorithm: 'HS256' });
  }

  /** The user's id, or null when the token is missing, altered or too old. */
  read(token: string): string | null {
    try {
      const { sub } = this.jwt.verify<{ sub?: unknown }>(token, {
        algorithms: ['HS256'],
        clockTimestamp: this.seconds(),
      });
      return isId(sub) ? sub : null;
    } catch {
      return null;
    }
  }

  private seconds(): number {
    return Math.floor(this.clock.now().getTime() / 1000);
  }
}

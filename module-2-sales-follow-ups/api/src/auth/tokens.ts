import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Clock } from '../common/clock.js';
import { isId } from '../common/fields.js';
import { SETTINGS, type Settings } from '../common/settings.js';

const MADE_BY = { issuer: 'module-2-sales-follow-ups', audience: 'module-2-sales-follow-ups-web' };
const seconds = (moment: Date): number => Math.floor(moment.getTime() / 1000);

/** A token names only a session; everything else is read from the database. */
@Injectable()
export class Tokens {
  private readonly jwt: JwtService;

  constructor(
    @Inject(SETTINGS) settings: Settings,
    private readonly clock: Clock,
  ) {
    this.jwt = new JwtService({ secret: settings.jwtSecret });
  }

  create(sessionId: string, expiresAt: Date): string {
    const claims = { sid: sessionId, iat: seconds(this.clock.now()), exp: seconds(expiresAt) };
    return this.jwt.sign(claims, { algorithm: 'HS256', ...MADE_BY });
  }

  /** The session's id, or null when the token is missing, altered, too old or not ours. */
  read(token: string): string | null {
    try {
      const { sid } = this.jwt.verify<{ sid?: unknown }>(token, {
        algorithms: ['HS256'],
        clockTimestamp: seconds(this.clock.now()),
        ...MADE_BY,
      });
      return isId(sid) ? sid : null;
    } catch {
      return null;
    }
  }
}

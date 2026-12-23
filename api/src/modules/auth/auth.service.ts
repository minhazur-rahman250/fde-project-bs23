import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PinoLogger } from 'nestjs-pino';
import { Database } from '../../database/database.js';
import { PeopleRepository } from '../../database/repositories/people.repository.js';
import { unauthorized } from '../../platform/errors.js';
import type { SignInDto, SignInView } from './auth.dto.js';
import { PasswordHasher } from './password-hasher.js';
import { SignInLimiter } from './sign-in-limiter.js';

const WRONG = 'Email or password is wrong';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: Database,
    private readonly people: PeopleRepository,
    private readonly hasher: PasswordHasher,
    private readonly limiter: SignInLimiter,
    private readonly jwt: JwtService,
    private readonly logger: PinoLogger,
  ) {}

  async signIn(dto: SignInDto): Promise<SignInView> {
    const email = dto.email.toLowerCase();
    if (!this.limiter.begin(email)) {
      this.logger.warn('sign-in blocked');
      throw unauthorized(WRONG);
    }
    const user = await this.people.credentials(this.database.db, email);
    const matches = await this.hasher.verify(dto.password, user?.hash);
    if (!user || !matches) throw unauthorized(WRONG);
    this.limiter.succeeded(email);
    const token = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { token, user: { id: user.id, name: user.name, role: user.role } };
  }
}

import { Injectable } from '@nestjs/common';
import { tooManyTries, wrongSignIn } from '../common/errors.js';
import { UsersRepository, type User } from '../database/users.repository.js';
import { isPassword } from './passwords.js';
import { SignInLimiter } from './sign-in-limiter.js';
import { Tokens } from './tokens.js';

/** The longest email address there can be; it also keeps the limiter's memory small. */
const MAX_EMAIL = 254;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly tokens: Tokens,
    private readonly limiter: SignInLimiter,
  ) {}

  async signIn(typedEmail: string, password: string): Promise<{ token: string; user: User }> {
    const email = typedEmail.toLowerCase().slice(0, MAX_EMAIL);
    if (!this.limiter.allow(email)) throw tooManyTries();
    const found = await this.users.findByEmail(email);
    const matches = await isPassword(password, found?.passwordHash);
    if (!found || !matches) throw wrongSignIn();
    this.limiter.clear(email);
    const { id, name, role } = found;
    return { token: this.tokens.create(id), user: { id, name, role } };
  }
}

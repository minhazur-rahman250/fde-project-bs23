import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';

const COST = 12;

@Injectable()
export class PasswordHasher {
  /** Compared against when the email is unknown, so both answers take the same time. */
  private readonly nobody = bcrypt.hash('nobody has this password', COST);

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, COST);
  }

  async verify(password: string, hash: string | undefined): Promise<boolean> {
    const matches = await bcrypt.compare(password, hash ?? (await this.nobody));
    return matches && hash !== undefined;
  }
}

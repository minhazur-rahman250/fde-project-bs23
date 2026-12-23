import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import type { Role } from '../domain/types.js';
import { Database } from './database.js';
import { users } from './schema.js';

export interface Person {
  id: string;
  name: string;
}

export type User = Person & { role: Role };

const user = { id: users.id, name: users.name, role: users.role };

@Injectable()
export class UsersRepository {
  constructor(private readonly database: Database) {}

  async findByEmail(email: string): Promise<(User & { passwordHash: string }) | undefined> {
    const [found] = await this.database.db
      .select({ ...user, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email));
    return found;
  }

  async findById(id: string): Promise<User | undefined> {
    const [found] = await this.database.db.select(user).from(users).where(eq(users.id, id));
    return found;
  }

  listSalespeople(): Promise<Person[]> {
    return this.database.db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(eq(users.role, 'SALESPERSON'))
      .orderBy(asc(users.name), asc(users.id));
  }
}

import { Injectable } from '@nestjs/common';
import { hashPassword } from '../auth/passwords.js';
import { Clock } from '../common/clock.js';
import { breaksUnique, Refusal } from '../common/errors.js';
import { SecurityLog } from '../common/security-log.js';
import { Database } from '../database/database.js';
import { EMAIL_UNIQUE } from '../database/schema.js';
import { SessionsRepository } from '../database/sessions.repository.js';
import { UsersRepository } from '../database/users.repository.js';
import type { Caller } from '../domain/types.js';
import type { NewSalespersonBody, SalespersonView } from './salespeople.bodies.js';

@Injectable()
export class SalespeopleService {
  private readonly security = new SecurityLog();

  constructor(
    private readonly database: Database,
    private readonly users: UsersRepository,
    private readonly sessions: SessionsRepository,
    private readonly clock: Clock,
  ) {}

  list(): Promise<SalespersonView[]> {
    return this.users.listSalespeople();
  }

  async add(caller: Caller, body: NewSalespersonBody): Promise<SalespersonView> {
    const { name } = body;
    const email = body.email.toLowerCase();
    const passwordHash = await hashPassword(body.password);
    try {
      const id = await this.users.insert({
        name,
        email,
        passwordHash,
        role: 'SALESPERSON',
        createdAt: this.clock.now(),
      });
      this.security.record('SALESPERSON_ADDED', caller.id, id);
      return { id, name, email, active: true, plannedCalls: 0 };
    } catch (error) {
      throw breaksUnique(error, EMAIL_UNIQUE) ? new Refusal('EMAIL_USED') : error;
    }
  }

  /** Refused while calls are planned, so that no promise is forgotten (BR-10). */
  async deactivate(caller: Caller, id: string): Promise<void> {
    await this.database.transaction(async (tx) => {
      if (!(await this.users.lockSalesperson(tx, id))) throw new Refusal('NOT_FOUND');
      const plannedCalls = await this.users.countPlannedCalls(tx, id);
      if (plannedCalls > 0) throw new Refusal('HAS_PLANNED_CALLS', { plannedCalls });
      await this.users.update(id, { active: false }, tx);
      await this.sessions.endAll(tx, id, this.clock.now());
    });
    this.security.record('SALESPERSON_DEACTIVATED', caller.id, id);
  }

  async activate(caller: Caller, id: string): Promise<void> {
    await this.database.transaction(async (tx) => {
      if (!(await this.users.lockSalesperson(tx, id))) throw new Refusal('NOT_FOUND');
      await this.users.update(id, { active: true }, tx);
    });
    this.security.record('SALESPERSON_ACTIVATED', caller.id, id);
  }
}

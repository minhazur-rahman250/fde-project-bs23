import { Injectable } from '@nestjs/common';
import { and, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Person } from '../../database/repositories/people.repository.js';
import { requester } from '../../database/repositories/requests.repository.js';
import type { Caller } from './caller.js';

/** Which records a caller may see (ACC-3): their own, their team's employees', or all. */
@Injectable()
export class ScopeService {
  /** The condition added to every request query, so a hidden record is never loaded. */
  requests(caller: Caller, mine = false): SQL | undefined {
    const own = eq(requester.id, caller.userId);
    if (mine || caller.role === 'employee') return own;
    if (caller.role === 'hr_officer') return undefined;
    return or(own, this.ledEmployees(caller));
  }

  /** The requests a caller decides (ACC-4); never their own. */
  queue(caller: Caller): SQL | undefined {
    return caller.role === 'hr_officer'
      ? eq(requester.role, 'line_manager')
      : this.ledEmployees(caller);
  }

  canSeePerson(caller: Caller, person: Person): boolean {
    if (caller.role === 'hr_officer' || caller.userId === person.id) return true;
    return (
      caller.ledTeamId !== null &&
      person.role === 'employee' &&
      person.team?.id === caller.ledTeamId
    );
  }

  private ledEmployees(caller: Caller): SQL | undefined {
    if (caller.ledTeamId === null) return sql`false`;
    return and(eq(requester.role, 'employee'), eq(requester.teamId, caller.ledTeamId));
  }
}

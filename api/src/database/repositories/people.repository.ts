import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, ilike, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Role } from '../../domain/types.js';
import type { Found, Paging } from '../../platform/paging.js';
import type { Db } from '../database.js';
import { teams, users } from '../schema.js';

export interface Person {
  id: number;
  name: string;
  email: string;
  role: Role;
  team: { id: number; name: string } | null;
  /** The team this person leads, if any. */
  ledTeam: { id: number; name: string } | null;
}

export interface TeamRecord {
  id: number;
  name: string;
  manager: { id: number; name: string };
}

export type NewPerson = typeof users.$inferInsert;
export type NewTeam = typeof teams.$inferInsert;

const ledTeam = alias(teams, 'led_team');
const personColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  team: { id: teams.id, name: teams.name },
  ledTeam: { id: ledTeam.id, name: ledTeam.name },
};

/** Text for a LIKE search with its wildcards taken literally. */
export const containing = (text: string): string => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

@Injectable()
export class PeopleRepository {
  private people(db: Db, where?: SQL) {
    return db
      .select(personColumns)
      .from(users)
      .leftJoin(teams, eq(teams.id, users.teamId))
      .leftJoin(ledTeam, eq(ledTeam.managerUserId, users.id))
      .where(where);
  }

  async find(db: Db, id: number): Promise<Person | null> {
    const [person] = await this.people(db, eq(users.id, id));
    return person ?? null;
  }

  /** Reads a person after locking their row until the transaction ends. */
  async findLocked(tx: Db, id: number): Promise<Person | null> {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, id)).for('update');
    return this.find(tx, id);
  }

  async credentials(db: Db, email: string) {
    const [user] = await db
      .select({ id: users.id, name: users.name, role: users.role, hash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email));
    return user ?? null;
  }

  async search(db: Db, name: string | undefined, paging: Paging): Promise<Found<Person>> {
    const where = name === undefined ? undefined : ilike(users.name, containing(name));
    const items = await this.people(db, where)
      .orderBy(asc(users.name), asc(users.id))
      .limit(paging.limit)
      .offset(paging.offset);
    const [row] = await db.select({ total: count() }).from(users).where(where);
    return { items, total: row?.total ?? 0 };
  }

  async insert(db: Db, person: NewPerson): Promise<number> {
    const [row] = await db.insert(users).values(person).returning({ id: users.id });
    return row!.id;
  }

  async update(db: Db, id: number, changes: Partial<NewPerson>): Promise<void> {
    await db.update(users).set(changes).where(eq(users.id, id));
  }

  async teams(db: Db, id?: number): Promise<TeamRecord[]> {
    return db
      .select({ id: teams.id, name: teams.name, manager: { id: users.id, name: users.name } })
      .from(teams)
      .innerJoin(users, eq(users.id, teams.managerUserId))
      .where(and(id === undefined ? undefined : eq(teams.id, id)))
      .orderBy(asc(teams.name));
  }

  async insertTeam(db: Db, team: NewTeam): Promise<number> {
    const [row] = await db.insert(teams).values(team).returning({ id: teams.id });
    return row!.id;
  }

  async updateTeam(db: Db, id: number, changes: Partial<NewTeam>): Promise<void> {
    await db.update(teams).set(changes).where(eq(teams.id, id));
  }
}

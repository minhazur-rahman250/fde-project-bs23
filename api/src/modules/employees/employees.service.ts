import { Injectable } from '@nestjs/common';
import { Database, type Db } from '../../database/database.js';
import {
  PeopleRepository,
  type Person,
  type TeamRecord,
} from '../../database/repositories/people.repository.js';
import { TransactionRunner } from '../../database/transaction-runner.js';
import type { FieldError, Role } from '../../domain/types.js';
import { Clock } from '../../platform/clock.js';
import { conflict, conflictOn, invalid, notFound } from '../../platform/errors.js';
import { pagingOf } from '../../platform/paging.js';
import { check } from '../../platform/validation.js';
import { PasswordHasher } from '../auth/password-hasher.js';
import {
  CreateEmployeeDto,
  CreateTeamDto,
  UpdateEmployeeDto,
  UpdateTeamDto,
  type SearchEmployeesQuery,
} from './employees.dto.js';

const TAKEN = {
  users_email_unique: 'An employee with this email already exists.',
  teams_name_unique: 'A team with this name already exists.',
  teams_manager_unique: 'This line manager already leads a team.',
};
const NO_MANAGER = [{ field: 'manager_user_id', message: 'Choose a line manager.' }];

@Injectable()
export class EmployeesService {
  constructor(
    private readonly database: Database,
    private readonly people: PeopleRepository,
    private readonly transactions: TransactionRunner,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
  ) {}

  search(query: SearchEmployeesQuery) {
    return this.people.search(this.database.db, query.q, pagingOf(query));
  }

  async create(body: unknown): Promise<Person> {
    const dto = await check(CreateEmployeeDto, body, (good) =>
      good.role ? this.teamErrors(this.database.db, good.role, good.team_id) : [],
    );
    const passwordHash = await this.hasher.hash(dto.password);
    const id = await conflictOn(TAKEN, () =>
      this.people.insert(this.database.db, {
        name: dto.name,
        email: dto.email.toLowerCase(),
        passwordHash,
        role: dto.role,
        teamId: dto.team_id ?? null,
        createdAt: this.clock.now(),
      }),
    );
    return this.existing(this.database.db, id);
  }

  async update(id: number, dto: UpdateEmployeeDto): Promise<Person> {
    return conflictOn(TAKEN, () =>
      this.transactions.run(async (tx) => {
        const person = await this.people.findLocked(tx, id);
        if (!person) throw notFound();
        const role = dto.role ?? person.role;
        const teamId = dto.team_id === undefined ? (person.team?.id ?? null) : dto.team_id;
        const errors = await this.teamErrors(tx, role, teamId);
        if (errors.length > 0) throw invalid(errors);
        const moved = role !== person.role || teamId !== (person.team?.id ?? null);
        if (person.ledTeam && moved) {
          throw conflict(`Give ${person.ledTeam.name} another line manager first.`);
        }
        await this.people.update(tx, id, {
          name: dto.name ?? person.name,
          email: dto.email?.toLowerCase() ?? person.email,
          role,
          teamId,
        });
        return this.existing(tx, id);
      }),
    );
  }

  teams(): Promise<TeamRecord[]> {
    return this.people.teams(this.database.db);
  }

  createTeam(dto: CreateTeamDto): Promise<TeamRecord> {
    return conflictOn(TAKEN, () =>
      this.transactions.run(async (tx) => {
        await this.lockLineManager(tx, dto.manager_user_id);
        const id = await this.people.insertTeam(tx, {
          name: dto.name,
          managerUserId: dto.manager_user_id,
          createdAt: this.clock.now(),
        });
        // A line manager's team is always the team they lead.
        await this.people.update(tx, dto.manager_user_id, { teamId: id });
        return this.existingTeam(tx, id);
      }),
    );
  }

  updateTeam(id: number, dto: UpdateTeamDto): Promise<TeamRecord> {
    return conflictOn(TAKEN, () =>
      this.transactions.run(async (tx) => {
        const team = await this.existingTeam(tx, id);
        const managerUserId = dto.manager_user_id ?? team.manager.id;
        if (dto.manager_user_id !== undefined) await this.lockLineManager(tx, managerUserId);
        await this.people.updateTeam(tx, id, { name: dto.name ?? team.name, managerUserId });
        await this.people.update(tx, managerUserId, { teamId: id });
        return this.existingTeam(tx, id);
      }),
    );
  }

  /** Employees and line managers need an existing team; the HR officer has none (HR-7). */
  private async teamErrors(
    db: Db,
    role: Role,
    teamId: number | null | undefined,
  ): Promise<FieldError[]> {
    const error = (message: string) => [{ field: 'team_id', message }];
    if (role === 'hr_officer') return teamId ? error('The HR officer has no team.') : [];
    if (!teamId) return error('Choose a team.');
    return (await this.people.teams(db, teamId)).length > 0 ? [] : error('Choose a team.');
  }

  /** Locks the person, so their role cannot change while they are given a team (HR-8). */
  private async lockLineManager(tx: Db, id: number): Promise<void> {
    const person = await this.people.findLocked(tx, id);
    if (person?.role !== 'line_manager') throw invalid(NO_MANAGER);
  }

  private async existing(db: Db, id: number): Promise<Person> {
    const person = await this.people.find(db, id);
    if (!person) throw notFound();
    return person;
  }

  private async existingTeam(db: Db, id: number): Promise<TeamRecord> {
    const [team] = await this.people.teams(db, id);
    if (!team) throw notFound();
    return team;
  }
}

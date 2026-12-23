import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Person, TeamRecord } from '../../database/repositories/people.repository.js';
import { ROLES, type Role } from '../../domain/types.js';
import { PageQuery } from '../../platform/paging.js';
import {
  Check,
  oneOf,
  optional,
  orNull,
  recordId,
  text,
  Trim,
  type Rule,
} from '../../platform/validation.js';

const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const PASSWORD_MESSAGE = 'Use a password of 8 to 72 characters.';

const name = text(100, 'Enter a name.');
const email: Rule = (value) =>
  typeof value === 'string' && value.length <= 254 && EMAIL.test(value)
    ? null
    : 'Enter a valid email address.';
const role = oneOf(ROLES, 'Choose a role.');
const teamId = orNull(recordId('Choose a team.'));
/** bcrypt reads 72 bytes only, so a longer password is refused rather than cut. */
const password: Rule = (value) =>
  typeof value === 'string' && [...value].length >= 8 && Buffer.byteLength(value) <= 72
    ? null
    : PASSWORD_MESSAGE;
const teamName = text(50, 'Enter a name.');
const managerId = recordId('Choose a line manager.');

export class CreateEmployeeDto {
  @ApiProperty({ example: 'রুবেল মিয়া', maxLength: 100 })
  @Trim()
  @Check(name)
  name!: string;

  @ApiProperty({ example: 'rubel@acme.test' })
  @Trim()
  @Check(email)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @Check(password)
  password!: string;

  @ApiProperty({ enum: ROLES })
  @Check(role)
  role!: Role;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: 1,
    description: 'Needed for employees and line managers; none for the HR officer',
  })
  @Check(optional(teamId))
  team_id?: number | null;
}

export class UpdateEmployeeDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @Trim()
  @Check(optional(name))
  name?: string;

  @ApiPropertyOptional()
  @Trim()
  @Check(optional(email))
  email?: string;

  @ApiPropertyOptional({ enum: ROLES })
  @Check(optional(role))
  role?: Role;

  @ApiPropertyOptional({ type: 'integer', nullable: true })
  @Check(optional(teamId))
  team_id?: number | null;
}

export class SearchEmployeesQuery extends PageQuery {
  @ApiPropertyOptional({ example: 'শিরিন', maxLength: 100, description: 'Part of the name' })
  @Trim()
  @Check(optional(text(100, 'Enter 1 to 100 characters to search.')))
  q?: string;
}

export class CreateTeamDto {
  @ApiProperty({ example: 'Sewing Line 7', maxLength: 50 })
  @Trim()
  @Check(teamName)
  name!: string;

  @ApiProperty({ example: 2, description: 'A line manager who leads no other team' })
  @Check(managerId)
  manager_user_id!: number;
}

export class UpdateTeamDto {
  @ApiPropertyOptional({ maxLength: 50 })
  @Trim()
  @Check(optional(teamName))
  name?: string;

  @ApiPropertyOptional({ type: 'integer' })
  @Check(optional(managerId))
  manager_user_id?: number;
}

export class NamedView {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Sewing Line 3' })
  name!: string;
}

export class EmployeeView {
  @ApiProperty({ example: 5 })
  id!: number;

  @ApiProperty({ example: 'রুবেল মিয়া' })
  name!: string;

  @ApiProperty({ example: 'rubel@acme.test' })
  email!: string;

  @ApiProperty({ enum: ROLES })
  role!: Role;

  @ApiProperty({ type: NamedView, nullable: true })
  team!: NamedView | null;
}

export class TeamView extends NamedView {
  @ApiProperty({ type: NamedView })
  manager!: NamedView;
}

export const employeeView = ({ id, name, email, role, team }: Person): EmployeeView => ({
  id,
  name,
  email,
  role,
  team,
});

export const teamView = (team: TeamRecord): TeamView => team;

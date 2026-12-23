import {
  createParamDecorator,
  SetMetadata,
  type CustomDecorator,
  type ExecutionContext,
} from '@nestjs/common';
import type { Role } from '../../domain/types.js';

/** The signed-in person, read from the database on every request. */
export interface Caller {
  userId: number;
  name: string;
  role: Role;
  teamId: number | null;
  /** The team a line manager leads, if any. */
  ledTeamId: number | null;
}

export const PUBLIC = 'public';
export const ROLES_ALLOWED = 'roles';

/** A route that needs no sign-in. */
export const Public = (): CustomDecorator => SetMetadata(PUBLIC, true);

/** The roles that may call a route; without it every signed-in role may. */
export const Roles = (...roles: Role[]): CustomDecorator => SetMetadata(ROLES_ALLOWED, roles);

export const CurrentCaller = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<{ user: Caller }>().user,
);

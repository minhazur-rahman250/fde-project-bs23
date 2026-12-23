import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard, PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Database } from '../../database/database.js';
import { PeopleRepository } from '../../database/repositories/people.repository.js';
import type { Role } from '../../domain/types.js';
import { AppConfig } from '../../platform/config.js';
import { ApiError, forbidden, unauthorized } from '../../platform/errors.js';
import { PUBLIC, ROLES_ALLOWED, type Caller } from './caller.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: AppConfig,
    private readonly database: Database,
    private readonly people: PeopleRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.jwtSecret,
      algorithms: ['HS256'],
    });
  }

  /** Loads the person, so a changed role counts at once and a deleted user's token stops working. */
  async validate(payload: { sub: number }): Promise<Caller> {
    const person = await this.people.find(this.database.db, payload.sub);
    if (!person) throw unauthorized();
    return {
      userId: person.id,
      name: person.name,
      role: person.role,
      teamId: person.team?.id ?? null,
      ledTeamId: person.role === 'line_manager' ? (person.ledTeam?.id ?? null) : null,
    };
  }
}

/** Every route needs a valid token unless it is marked public (ACC-1). */
@Injectable()
export class TokenGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    return this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)
      ? true
      : super.canActivate(context);
  }

  override handleRequest<T>(error: unknown, caller: T | false): T {
    // A database failure is not a bad token: it must answer 500, not 401.
    if (error && !(error instanceof ApiError)) throw error as Error;
    if (!caller) throw unauthorized();
    return caller;
  }
}

/** Checks the roles listed on the route (ACC-2). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.get<Role[] | undefined>(ROLES_ALLOWED, context.getHandler());
    const { user } = context.switchToHttp().getRequest<{ user?: Caller }>();
    if (roles && !(user && roles.includes(user.role))) throw forbidden();
    return true;
  }
}

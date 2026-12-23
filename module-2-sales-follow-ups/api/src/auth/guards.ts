import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ONLY_FOR, PUBLIC, requestOf } from '../common/access.js';
import { Clock } from '../common/clock.js';
import { Refusal } from '../common/errors.js';
import { SessionsRepository } from '../database/sessions.repository.js';
import type { Role } from '../domain/types.js';
import { Tokens } from './tokens.js';

const markOf = <T>(reflector: Reflector, mark: string, context: ExecutionContext): T | undefined =>
  reflector.getAllAndOverride<T | undefined>(mark, [context.getHandler(), context.getClass()]);

/** Closes every route that is not marked public, and reads the session again on every request. */
@Injectable()
export class SignInGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: Tokens,
    private readonly sessions: SessionsRepository,
    private readonly clock: Clock,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (markOf<boolean>(this.reflector, PUBLIC, context)) return true;
    const request = requestOf(context);
    const token = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? '')?.[1];
    const id = token && this.tokens.read(token);
    const caller = id ? await this.sessions.findCaller(id, this.clock.now()) : undefined;
    if (!caller) throw new Refusal('NOT_SIGNED_IN');
    request.caller = caller;
    return true;
  }
}

/** Runs after the sign-in guard, so 401 comes before 403. */
@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const role = markOf<Role>(this.reflector, ONLY_FOR, context);
    if (role && requestOf(context).caller?.role !== role) throw new Refusal(`${role}_ONLY`);
    return true;
  }
}

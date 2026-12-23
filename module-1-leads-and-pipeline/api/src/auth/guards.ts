import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OWNER_ONLY, PUBLIC, requestOf } from '../common/access.js';
import { notSignedIn, ownerOnly } from '../common/errors.js';
import { UsersRepository } from '../database/users.repository.js';
import { Tokens } from './tokens.js';

const isMarked = (reflector: Reflector, mark: string, context: ExecutionContext): boolean =>
  reflector.getAllAndOverride<boolean | undefined>(mark, [
    context.getHandler(),
    context.getClass(),
  ]) === true;

/** Closes every route that is not marked public, and reads the user again on every request. */
@Injectable()
export class SignInGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: Tokens,
    private readonly users: UsersRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (isMarked(this.reflector, PUBLIC, context)) return true;
    const request = requestOf(context);
    const token = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? '')?.[1];
    const id = token && this.tokens.read(token);
    const user = id ? await this.users.findById(id) : undefined;
    if (!user) throw notSignedIn();
    request.caller = user;
    return true;
  }
}

/** Runs after the sign-in guard, so 401 comes before 403. */
@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const forOwner = isMarked(this.reflector, OWNER_ONLY, context);
    if (forOwner && requestOf(context).caller?.role !== 'OWNER') throw ownerOnly();
    return true;
  }
}

import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { Caller, Role } from '../domain/types.js';

/** `caller` is set by the sign-in guard. */
export type SignedInRequest = Request & { caller?: Caller };

export const PUBLIC = 'public';
export const ONLY_FOR = 'only-for';

/** Opens a route to people who are not signed in. Every other route is closed. */
export const Public = () => SetMetadata(PUBLIC, true);

/** Keeps a route for one role. */
export const OnlyFor = (role: Role) => SetMetadata(ONLY_FOR, role);

export const requestOf = (context: ExecutionContext): SignedInRequest =>
  context.switchToHttp().getRequest<SignedInRequest>();

/** The signed-in user, as a parameter of a route. */
export const CurrentCaller = createParamDecorator(
  (_: unknown, context: ExecutionContext): Caller => requestOf(context).caller!,
);

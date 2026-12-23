import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { Caller } from '../domain/types.js';

/** `caller` is set by the sign-in guard. */
export type SignedInRequest = Request & { caller?: Caller };

export const PUBLIC = 'public';
export const OWNER_ONLY = 'owner-only';

/** Opens a route to people who are not signed in. Every other route is closed. */
export const Public = () => SetMetadata(PUBLIC, true);

/** Keeps a route for the owner. */
export const OwnerOnly = () => SetMetadata(OWNER_ONLY, true);

export const requestOf = (context: ExecutionContext): SignedInRequest =>
  context.switchToHttp().getRequest<SignedInRequest>();

/** The signed-in user, as a parameter of a route. */
export const CurrentCaller = createParamDecorator(
  (_: unknown, context: ExecutionContext): Caller => requestOf(context).caller!,
);

import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RoleGuard, SignInGuard } from './guards.js';
import { SignInLimiter } from './sign-in-limiter.js';
import { Tokens } from './tokens.js';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    SignInLimiter,
    Tokens,
    // The order of the guards gives 401 before 403.
    { provide: APP_GUARD, useClass: SignInGuard },
    { provide: APP_GUARD, useClass: RoleGuard },
  ],
})
export class AuthModule {}

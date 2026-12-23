import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RoleGuard, SignInGuard } from './guards.js';
import { Tokens } from './tokens.js';
import { TriesLimiter } from './tries-limiter.js';
import { TwoStep } from './two-step.service.js';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    TriesLimiter,
    Tokens,
    TwoStep,
    // The order of the guards gives 401 before 403.
    { provide: APP_GUARD, useClass: SignInGuard },
    { provide: APP_GUARD, useClass: RoleGuard },
  ],
  exports: [TriesLimiter, TwoStep],
})
export class AuthModule {}

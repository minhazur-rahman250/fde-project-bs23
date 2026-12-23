import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AppConfig } from '../../platform/config.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './guards.js';
import { PasswordHasher } from './password-hasher.js';
import { ScopeService } from './scope.service.js';
import { SignInLimiter } from './sign-in-limiter.js';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        secret: config.jwtSecret,
        signOptions: { algorithm: 'HS256', expiresIn: '8h' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, PasswordHasher, ScopeService, SignInLimiter],
  exports: [PasswordHasher, ScopeService],
})
export class AuthModule {}

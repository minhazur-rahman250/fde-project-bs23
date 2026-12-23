import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors, ApiSignedIn } from '../../platform/openapi.js';
import { SignedInUserView, SignInDto, SignInView } from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { CurrentCaller, Public, type Caller } from './caller.js';

@ApiTags('Sign-in')
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('auth/login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiOkResponse({ type: SignInView })
  @ApiErrors(401, 422)
  signIn(@Body() dto: SignInDto): Promise<SignInView> {
    return this.auth.signIn(dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'The signed-in person' })
  @ApiOkResponse({ type: SignedInUserView })
  @ApiSignedIn()
  me(@CurrentCaller() caller: Caller): SignedInUserView {
    return { id: caller.userId, name: caller.name, role: caller.role };
  }
}

import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { CurrentCaller, Public } from '../common/access.js';
import { ApiErrors, ApiSignedIn } from '../common/openapi.js';
import { Check, checkFields, requiredText, Trim } from '../common/fields.js';
import type { Caller } from '../domain/types.js';
import { UserView } from '../users/user.view.js';
import { AuthService } from './auth.service.js';

const MAX_TYPED = 1000;

export class SignInBody {
  @ApiProperty({ example: 'karim@acme.test' })
  @Trim()
  @Check(requiredText(MAX_TYPED, 'Enter your email.'))
  email!: string;

  @ApiProperty({ example: 'the password in SEED_USER_PASSWORD' })
  @Check(requiredText(MAX_TYPED, 'Enter your password.'))
  password!: string;
}

export class SignInView {
  @ApiProperty({ description: 'Send it as a bearer token; it lasts 8 hours' })
  token!: string;

  @ApiProperty()
  user!: UserView;
}

@ApiTags('Sign in')
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @ApiOperation({ summary: 'Sign in with an email and password' })
  @Post('auth/login')
  @Public()
  @HttpCode(200)
  @ApiBody({ type: SignInBody })
  @ApiOkResponse({ type: SignInView })
  @ApiErrors(401, 422, 429)
  async signIn(@Body() body: unknown): Promise<SignInView> {
    const { email, password } = await checkFields(SignInBody, body);
    return this.auth.signIn(email, password);
  }

  @ApiOperation({ summary: 'The signed-in user' })
  @Get('me')
  @ApiOkResponse({ type: UserView })
  @ApiSignedIn()
  me(@CurrentCaller() { id, name, role }: Caller): UserView {
    return { id, name, role };
  }
}

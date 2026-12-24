import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentCaller, Public } from '../common/access.js';
import { Check, checkFields, ifSent, MAX_TEXT, requiredText, Tidy } from '../common/fields.js';
import { ApiErrors, ApiSignedIn } from '../common/openapi.js';
import { toUserView, UserView } from '../common/user.view.js';
import type { Caller } from '../domain/types.js';
import { AuthService } from './auth.service.js';

export class SignInBody {
  @ApiProperty({ example: 'rafiq@acme.test' })
  @Tidy()
  @Check(requiredText(MAX_TEXT))
  email!: string;

  @ApiProperty({ example: 'the password in SEED_USER_PASSWORD' })
  @Check(requiredText(MAX_TEXT))
  password!: string;

  @ApiPropertyOptional({ example: '123456', description: 'Needed after the answer CODE_NEEDED' })
  @Tidy()
  @Check(ifSent(requiredText(MAX_TEXT)))
  code?: string;
}

export class SignInView {
  @ApiProperty({ description: 'Send it as a bearer token; it lasts 8 hours' })
  token!: string;

  @ApiProperty()
  user!: UserView;
}

@ApiTags('Sign in')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @ApiOperation({ summary: 'Sign in with an email, a password and, where it is on, a code' })
  @Post('sign-in')
  @Public()
  @HttpCode(200)
  @ApiBody({ type: SignInBody })
  @ApiOkResponse({ type: SignInView })
  @ApiErrors(401, 422, 429)
  async signIn(@Body() body: unknown): Promise<SignInView> {
    const { email, password, code } = await checkFields(SignInBody, body);
    const { token, user } = await this.auth.signIn(email, password, code);
    return { token, user: toUserView(user) };
  }

  @ApiOperation({ summary: 'End this session; its token stops working at once' })
  @Post('sign-out')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiSignedIn()
  signOut(@CurrentCaller() caller: Caller): Promise<void> {
    return this.auth.signOut(caller);
  }
}

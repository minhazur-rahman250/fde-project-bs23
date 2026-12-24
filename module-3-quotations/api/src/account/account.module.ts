import { Body, Controller, Get, HttpCode, Module, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { AuthModule } from '../auth/auth.module.js';
import { CurrentCaller } from '../common/access.js';
import {
  Check,
  checkFields,
  isNewPassword,
  MAX_TEXT,
  requiredText,
  Tidy,
} from '../common/fields.js';
import { ApiSignedIn } from '../common/openapi.js';
import { toUserView, UserView } from '../common/user.view.js';
import type { Caller } from '../domain/types.js';
import { AccountService } from './account.service.js';

export class PasswordBody {
  @ApiProperty()
  @Check(requiredText(MAX_TEXT))
  presentPassword!: string;

  @ApiProperty({ minLength: 8, description: 'At most 72 bytes, and not a well-known password' })
  @Check(isNewPassword)
  newPassword!: string;
}

export class CodeBody {
  @ApiProperty({ example: '123456' })
  @Tidy()
  @Check(requiredText(MAX_TEXT))
  code!: string;
}

export class TwoStepView {
  @ApiProperty({ description: 'To type into the phone app' })
  key!: string;

  @ApiProperty({ description: 'The same key as an address, for a QR picture' })
  address!: string;
}

@ApiTags('My account')
@Controller('me')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @ApiOperation({ summary: 'The signed-in user' })
  @Get()
  @ApiOkResponse({ type: UserView })
  @ApiSignedIn()
  me(@CurrentCaller() caller: Caller): UserView {
    return toUserView(caller);
  }

  @ApiOperation({ summary: 'Change the password; every other session ends' })
  @Post('password')
  @HttpCode(204)
  @ApiBody({ type: PasswordBody })
  @ApiNoContentResponse()
  @ApiSignedIn(422, 429)
  async changePassword(@CurrentCaller() caller: Caller, @Body() body: unknown): Promise<void> {
    const { presentPassword, newPassword } = await checkFields(PasswordBody, body);
    await this.account.changePassword(caller, presentPassword, newPassword);
  }

  @ApiOperation({ summary: 'Get a new key for two-step sign-in; a code turns it on' })
  @Post('two-step')
  @HttpCode(200)
  @ApiOkResponse({ type: TwoStepView })
  @ApiSignedIn(409)
  startTwoStep(@CurrentCaller() caller: Caller): Promise<TwoStepView> {
    return this.account.startTwoStep(caller);
  }

  @ApiOperation({ summary: 'Turn two-step sign-in on with a code' })
  @Post('two-step/confirm')
  @HttpCode(204)
  @ApiBody({ type: CodeBody })
  @ApiNoContentResponse()
  @ApiSignedIn(409, 422, 429)
  async confirmTwoStep(@CurrentCaller() caller: Caller, @Body() body: unknown): Promise<void> {
    await this.account.confirmTwoStep(caller, (await checkFields(CodeBody, body)).code);
  }

  @ApiOperation({ summary: 'Turn two-step sign-in off with a code' })
  @Post('two-step/turn-off')
  @HttpCode(204)
  @ApiBody({ type: CodeBody })
  @ApiNoContentResponse()
  @ApiSignedIn(409, 422, 429)
  async turnOffTwoStep(@CurrentCaller() caller: Caller, @Body() body: unknown): Promise<void> {
    await this.account.turnOffTwoStep(caller, (await checkFields(CodeBody, body)).code);
  }
}

@Module({
  imports: [AuthModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}

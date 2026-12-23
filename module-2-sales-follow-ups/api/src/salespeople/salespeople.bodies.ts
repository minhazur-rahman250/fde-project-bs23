import { ApiProperty } from '@nestjs/swagger';
import { Check, isNewPassword, MAX_NAME, requiredText, textLike, Trim } from '../common/fields.js';
import { PersonView } from '../common/user.view.js';

const MAX_EMAIL = 254;
const isEmail = (text: string) => text.length <= MAX_EMAIL && /^[^\s@\0]+@[^\s@\0]+$/.test(text);

export class NewSalespersonBody {
  @ApiProperty({ example: 'Tania', maxLength: MAX_NAME })
  @Trim()
  @Check(requiredText(MAX_NAME))
  name!: string;

  @ApiProperty({ example: 'tania@acme.test', maxLength: MAX_EMAIL })
  @Trim()
  @Check(textLike(isEmail, 'NOT_AN_EMAIL'))
  email!: string;

  @ApiProperty({ minLength: 8, description: 'At most 72 bytes, and not a well-known password' })
  @Check(isNewPassword)
  password!: string;
}

export class SalespersonView extends PersonView {
  @ApiProperty({ example: 'sumi@acme.test' })
  email!: string;

  @ApiProperty({ description: 'Only active salespeople can sign in and get leads' })
  active!: boolean;

  @ApiProperty({ type: 'integer', description: 'Must be 0 before the account can be closed' })
  plannedCalls!: number;
}

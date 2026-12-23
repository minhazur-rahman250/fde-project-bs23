import { ApiProperty } from '@nestjs/swagger';
import { ROLES, type Role } from '../../domain/types.js';
import { Check, text, Trim } from '../../platform/validation.js';

export class SignInDto {
  @ApiProperty({ example: 'shirin@acme.test' })
  @Trim()
  @Check(text(254, 'Enter your email.'))
  email!: string;

  @ApiProperty({ example: 'the seed password from .env' })
  @Check(text(1000, 'Enter your password.'))
  password!: string;
}

export class SignedInUserView {
  @ApiProperty({ example: 4 })
  id!: number;

  @ApiProperty({ example: 'শিরিন আক্তার' })
  name!: string;

  @ApiProperty({ enum: ROLES })
  role!: Role;
}

export class SignInView {
  @ApiProperty({ description: 'Bearer token, valid for 8 hours' })
  token!: string;

  @ApiProperty()
  user!: SignedInUserView;
}

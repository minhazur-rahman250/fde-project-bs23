import { ApiProperty } from '@nestjs/swagger';
import { ROLES, type Role } from '../domain/types.js';

export class PersonView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Karim' })
  name!: string;
}

export class UserView extends PersonView {
  @ApiProperty({ enum: ROLES, enumName: 'Role' })
  role!: Role;
}

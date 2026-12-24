import { ApiProperty } from '@nestjs/swagger';
import { ROLES, type Caller, type Role } from '../domain/types.js';

export class PersonView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Rafiq' })
  name!: string;
}

export class UserView extends PersonView {
  @ApiProperty({ enum: ROLES, enumName: 'Role' })
  role!: Role;

  @ApiProperty({ description: 'Whether signing in needs a code from a phone app' })
  twoStepOn!: boolean;
}

export const toUserView = ({ id, name, role, twoStepOn }: Caller): UserView => ({
  id,
  name,
  role,
  twoStepOn,
});

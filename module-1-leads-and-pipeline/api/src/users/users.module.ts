import { Controller, Get, Module } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OwnerOnly } from '../common/access.js';
import { ApiSignedIn } from '../common/openapi.js';
import { UsersRepository } from '../database/users.repository.js';
import { PersonView } from './user.view.js';

@ApiTags('Salespeople')
@Controller('salespeople')
export class UsersController {
  constructor(private readonly users: UsersRepository) {}

  @ApiOperation({ summary: 'The people a lead can be given to (owner only)' })
  @Get()
  @OwnerOnly()
  @ApiOkResponse({ type: [PersonView] })
  @ApiSignedIn(403)
  salespeople(): Promise<PersonView[]> {
    return this.users.listSalespeople();
  }
}

@Module({ controllers: [UsersController] })
export class UsersModule {}

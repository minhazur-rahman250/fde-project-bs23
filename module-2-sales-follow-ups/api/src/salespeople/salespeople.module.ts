import { Body, Controller, Get, HttpCode, Module, Param, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentCaller, OnlyFor } from '../common/access.js';
import { Refusal } from '../common/errors.js';
import { checkFields, isId } from '../common/fields.js';
import { ApiSignedIn, ID } from '../common/openapi.js';
import type { Caller } from '../domain/types.js';
import { NewSalespersonBody, SalespersonView } from './salespeople.bodies.js';
import { SalespeopleService } from './salespeople.service.js';

const known = (id: string): string => {
  if (!isId(id)) throw new Refusal('NOT_FOUND');
  return id;
};

@ApiTags('Salespeople')
@Controller('salespeople')
@OnlyFor('MANAGER')
export class SalespeopleController {
  constructor(private readonly salespeople: SalespeopleService) {}

  @ApiOperation({ summary: 'Every salesperson, by name' })
  @Get()
  @ApiOkResponse({ type: [SalespersonView] })
  @ApiSignedIn(403)
  listSalespeople(): Promise<SalespersonView[]> {
    return this.salespeople.list();
  }

  @ApiOperation({ summary: 'Add a salesperson, who can then sign in' })
  @Post()
  @ApiBody({ type: NewSalespersonBody })
  @ApiCreatedResponse({ type: SalespersonView })
  @ApiSignedIn(403, 409, 422)
  async addSalesperson(
    @CurrentCaller() caller: Caller,
    @Body() body: unknown,
  ): Promise<SalespersonView> {
    return this.salespeople.add(caller, await checkFields(NewSalespersonBody, body));
  }

  @ApiOperation({ summary: 'Close an account; its sessions end at once' })
  @Post(':id/deactivate')
  @HttpCode(204)
  @ApiParam(ID)
  @ApiNoContentResponse()
  @ApiSignedIn(403, 404, 409)
  deactivateSalesperson(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<void> {
    return this.salespeople.deactivate(caller, known(id));
  }

  @ApiOperation({ summary: 'Open a closed account again' })
  @Post(':id/activate')
  @HttpCode(204)
  @ApiParam(ID)
  @ApiNoContentResponse()
  @ApiSignedIn(403, 404)
  activateSalesperson(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<void> {
    return this.salespeople.activate(caller, known(id));
  }
}

@Module({ controllers: [SalespeopleController], providers: [SalespeopleService] })
export class SalespeopleModule {}

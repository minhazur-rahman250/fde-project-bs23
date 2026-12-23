import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Database } from '../database/database.js';
import { Public } from './access.js';
import { ApiErrors } from './openapi.js';

export class HealthView {
  @ApiProperty({ example: 'ok' })
  status!: string;
}

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly database: Database) {}

  @ApiOperation({ summary: 'Whether the API can reach its database' })
  @Get()
  @Public()
  @ApiOkResponse({ type: HealthView })
  @ApiErrors()
  async health(): Promise<HealthView> {
    await this.database.ping();
    return { status: 'ok' };
  }
}

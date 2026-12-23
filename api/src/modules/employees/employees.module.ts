import { Body, Controller, Get, Module, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiSignedIn, PageOf } from '../../platform/openapi.js';
import { pageOf } from '../../platform/paging.js';
import { IdPipe } from '../../platform/validation.js';
import { Roles } from '../auth/caller.js';
import {
  CreateEmployeeDto,
  CreateTeamDto,
  employeeView,
  EmployeeView,
  SearchEmployeesQuery,
  teamView,
  TeamView,
  UpdateEmployeeDto,
  UpdateTeamDto,
} from './employees.dto.js';
import { EmployeesService } from './employees.service.js';

@ApiTags('Employees')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @Get()
  @Roles('hr_officer')
  @ApiOperation({ summary: 'Search employees by name, in Bangla or English' })
  @ApiOkResponse({ type: PageOf(EmployeeView) })
  @ApiSignedIn(403, 422)
  async searchEmployees(@Query() query: SearchEmployeesQuery) {
    return pageOf(query, await this.employees.search(query), employeeView);
  }

  @Post()
  @Roles('hr_officer')
  @ApiOperation({ summary: 'Add an employee' })
  @ApiBody({ type: CreateEmployeeDto })
  @ApiCreatedResponse({ type: EmployeeView })
  @ApiSignedIn(403, 409, 422)
  async createEmployee(@Body() body: unknown): Promise<EmployeeView> {
    return employeeView(await this.employees.create(body));
  }

  @Patch(':id')
  @Roles('hr_officer')
  @ApiOperation({ summary: 'Edit an employee or move them to another team' })
  @ApiOkResponse({ type: EmployeeView })
  @ApiSignedIn(403, 404, 409, 422)
  async updateEmployee(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateEmployeeDto,
  ): Promise<EmployeeView> {
    return employeeView(await this.employees.update(id, dto));
  }
}

@ApiTags('Teams')
@Controller('teams')
export class TeamsController {
  constructor(private readonly employees: EmployeesService) {}

  @Get()
  @Roles('hr_officer')
  @ApiOperation({ summary: 'All teams with their line managers' })
  @ApiOkResponse({ type: [TeamView] })
  @ApiSignedIn(403)
  async listTeams(): Promise<TeamView[]> {
    return (await this.employees.teams()).map(teamView);
  }

  @Post()
  @Roles('hr_officer')
  @ApiOperation({ summary: 'Add a team; its line manager moves into it' })
  @ApiCreatedResponse({ type: TeamView })
  @ApiSignedIn(403, 409, 422)
  async createTeam(@Body() dto: CreateTeamDto): Promise<TeamView> {
    return teamView(await this.employees.createTeam(dto));
  }

  @Patch(':id')
  @Roles('hr_officer')
  @ApiOperation({ summary: 'Rename a team or give it another line manager' })
  @ApiOkResponse({ type: TeamView })
  @ApiSignedIn(403, 404, 409, 422)
  async updateTeam(@Param('id', IdPipe) id: number, @Body() dto: UpdateTeamDto): Promise<TeamView> {
    return teamView(await this.employees.updateTeam(id, dto));
  }
}

@Module({
  controllers: [EmployeesController, TeamsController],
  providers: [EmployeesService],
})
export class EmployeesModule {}

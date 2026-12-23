import { Module } from '@nestjs/common';
import { LeadChecks } from './lead-checks.js';
import { LeadsController } from './leads.controller.js';
import { LeadsService } from './leads.service.js';

@Module({ controllers: [LeadsController], providers: [LeadsService, LeadChecks] })
export class LeadsModule {}

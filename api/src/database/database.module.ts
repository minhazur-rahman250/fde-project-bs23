import { Global, Module } from '@nestjs/common';
import { LeaveTypesRepository } from './repositories/leave-types.repository.js';
import { PeopleRepository } from './repositories/people.repository.js';
import { RequestsRepository } from './repositories/requests.repository.js';
import { TransactionRunner } from './transaction-runner.js';

const providers = [TransactionRunner, PeopleRepository, LeaveTypesRepository, RequestsRepository];

@Global()
@Module({ providers, exports: providers })
export class DatabaseModule {}

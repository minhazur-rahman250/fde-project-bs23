import { Injectable } from '@nestjs/common';
import { checkFields, isId, NOT_VALID } from '../common/fields.js';
import { UsersRepository } from '../database/users.repository.js';
import { checkLostReason } from '../domain/steps.js';
import { LOST_REASONS, STEPS, type Caller, type FieldError } from '../domain/types.js';
import {
  CHOOSE_SALESPERSON,
  EditLeadBody,
  HandOverBody,
  LeadQuery,
  MoveBody,
  NewLeadBody,
} from './lead.bodies.js';

const salespersonError = (message: string): FieldError[] => [{ field: 'salespersonId', message }];

/** The field checks of the lead routes, including those that need the caller or the users. */
@Injectable()
export class LeadChecks {
  constructor(private readonly users: UsersRepository) {}

  newLead(caller: Caller, body: unknown): Promise<NewLeadBody> {
    return checkFields(NewLeadBody, body, ({ salespersonId }) => {
      if (caller.role === 'OWNER') return this.mustBeSalesperson(salespersonId);
      const isOwn = (salespersonId ?? caller.id) === caller.id;
      return isOwn ? [] : salespersonError('You can only add leads for yourself.');
    });
  }

  edit(body: unknown): Promise<EditLeadBody> {
    return checkFields(EditLeadBody, body);
  }

  move(body: unknown): Promise<MoveBody> {
    return checkFields(MoveBody, body, ({ step, lostReason, lostReasonText }) => {
      const reason = lostReason ?? undefined;
      const isKnown = STEPS.includes(step) && (!reason || LOST_REASONS.includes(reason));
      const text = typeof lostReasonText === 'string' ? lostReasonText : undefined;
      return isKnown ? checkLostReason(step, reason, text) : [];
    });
  }

  handOver(body: unknown): Promise<HandOverBody> {
    return checkFields(HandOverBody, body, (input) => this.mustBeSalesperson(input.salespersonId));
  }

  query(caller: Caller, query: unknown): Promise<LeadQuery> {
    return checkFields(LeadQuery, query, ({ salespersonId }) => {
      const isFine = salespersonId === undefined || isId(salespersonId);
      return caller.role !== 'OWNER' || isFine ? [] : salespersonError(NOT_VALID);
    });
  }

  private async mustBeSalesperson(id: unknown): Promise<FieldError[]> {
    const user = isId(id) ? await this.users.findById(id) : undefined;
    return user?.role === 'SALESPERSON' ? [] : salespersonError(CHOOSE_SALESPERSON);
  }
}

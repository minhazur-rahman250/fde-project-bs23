import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { requestOf } from '../common/access.js';
import { Refusal } from '../common/errors.js';
import { isId } from '../common/fields.js';
import { DealsRepository } from '../database/deals.repository.js';

/** Answers 404 for a hidden, missing or malformed deal before any field is checked. */
@Injectable()
export class DealGuard implements CanActivate {
  constructor(private readonly deals: DealsRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { caller, params } = requestOf(context);
    const { id } = params;
    if (!isId(id) || !(await this.deals.findVisible(caller!, id))) throw new Refusal('NOT_FOUND');
    return true;
  }
}

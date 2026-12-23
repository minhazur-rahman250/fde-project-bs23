import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { requestOf } from '../common/access.js';
import { Refusal } from '../common/errors.js';
import { isId } from '../common/fields.js';
import { CallsRepository } from '../database/calls.repository.js';

/** Answers 404 for a hidden, missing or malformed call before any field is checked. */
@Injectable()
export class CallGuard implements CanActivate {
  constructor(private readonly calls: CallsRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { caller, params } = requestOf(context);
    const { id } = params;
    if (!isId(id) || !(await this.calls.findVisible(caller!, id))) throw new Refusal('NOT_FOUND');
    return true;
  }
}

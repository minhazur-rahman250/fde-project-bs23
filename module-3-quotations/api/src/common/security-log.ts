import { Logger } from '@nestjs/common';

export type SecurityEvent =
  | 'SIGNED_IN'
  | 'SIGN_IN_FAILED'
  | 'SIGN_IN_BLOCKED'
  | 'ACCESS_REFUSED'
  | 'PASSWORD_CHANGED'
  | 'TWO_STEP_ON'
  | 'TWO_STEP_OFF'
  | 'QUOTATION_APPROVED'
  | 'PRICE_CHANGED';

/** Events with fixed names, on which alerts can be set. They hold ids, never names or emails. */
export class SecurityLog {
  private readonly logger = new Logger('Security');

  record(event: SecurityEvent, userId?: string, subjectId?: string): void {
    this.logger.warn({ msg: event, event, userId, subjectId });
  }
}

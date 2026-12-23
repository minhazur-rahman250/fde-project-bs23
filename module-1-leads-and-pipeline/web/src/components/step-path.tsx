import type { Step } from '../api/types.js';
import { STEP_LABELS } from '../lib/labels.js';

/** The way of a lead from New to its end, with the present step marked. */
export function StepPath({ step }: { step: Step }) {
  const steps: Step[] = ['NEW', 'PROPOSAL_SENT', step === 'LOST' ? 'LOST' : 'WON'];
  const present = steps.indexOf(step);
  return (
    <ol className="step-path" aria-label="Progress">
      {steps.map((name, index) => (
        <li
          key={name}
          data-step={name}
          className={index <= present ? 'reached' : ''}
          aria-current={index === present ? 'step' : undefined}
        >
          {STEP_LABELS[name]}
        </li>
      ))}
    </ol>
  );
}

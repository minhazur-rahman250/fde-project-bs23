import { STEPS, type Step } from './types.js';

export interface StepTotal {
  step: Step;
  count: number;
  total: number;
}

/** All four steps in order, with zeros for the missing ones; rows of one step are added up. */
export const stepNumbers = (rows: readonly StepTotal[]): StepTotal[] =>
  STEPS.map((step) => {
    const ofStep = rows.filter((row) => row.step === step);
    return {
      step,
      count: ofStep.reduce((sum, row) => sum + row.count, 0),
      total: ofStep.reduce((sum, row) => sum + row.total, 0),
    };
  });

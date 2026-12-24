import { describeError } from './common/error.filter.js';

export const log = (message: string) => console.log(message);

/** Runs a program and stops with a short reason when it cannot go on. */
export async function runProgram(program: () => Promise<void>): Promise<void> {
  try {
    await program();
  } catch (error) {
    // An error with a cause comes from the data library, and its message can hold saved values.
    const isOurs = error instanceof Error && !error.cause;
    console.error('This program had to stop.', isOurs ? error.message : describeError(error));
    process.exit(1);
  }
}

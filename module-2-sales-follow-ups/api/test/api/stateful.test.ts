import { expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import type { CallState } from '../../src/domain/types.js';
import { dhakaTime, type Seller, type TestApi } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const SELLERS = ['sumi', 'jamil'] as const;
const other = (who: Seller): Seller => (who === 'sumi' ? 'jamil' : 'sumi');
const TIMES = ['2026-12-10 12:00', '2026-12-11 12:00', '2026-12-12 12:00'];

interface ModelCall {
  id: string;
  lead: number;
  who: Seller;
  when: string;
  state: CallState;
}

/** What the API should do, as simply as it can be said. */
class Model {
  readonly owners: Seller[] = ['sumi', 'sumi', 'jamil'];
  readonly calls: ModelCall[] = [];

  isTaken(who: Seller, when: string): boolean {
    return this.calls.some((c) => c.state === 'PLANNED' && c.who === who && c.when === when);
  }

  plannedOf(lead: number): ModelCall[] {
    return this.calls.filter((c) => c.lead === lead && c.state === 'PLANNED');
  }
}

interface Real {
  api: TestApi;
  leads: string[];
}
type Command = fc.AsyncCommand<Model, Real>;

class Plan implements Command {
  constructor(
    readonly lead: number,
    readonly when: string,
  ) {}
  check = () => true;
  async run(model: Model, real: Real) {
    const who = model.owners[this.lead]!;
    const { status, body } = await real.api.planAt(who, real.leads[this.lead]!, this.when);
    if (model.isTaken(who, this.when)) return expect(status).toBe(409);
    expect(status).toBe(201);
    const { lead, when } = this;
    model.calls.push({ id: body.id, lead, who, when, state: 'PLANNED' });
  }
  toString = () => `plan lead ${this.lead} at ${this.when}`;
}

/** Moves, finishes or cancels any call, finished ones included. */
class Change implements Command {
  constructor(
    readonly pick: number,
    readonly to: 'DONE' | 'CANCELLED' | { when: string },
  ) {}
  check = (model: Readonly<Model>) => model.calls.length > 0;
  async run(model: Model, real: Real) {
    const call = model.calls[this.pick % model.calls.length]!;
    // The lead's salesperson acts, also on calls that were finished by someone else.
    const who = model.owners[call.lead]!;
    if (typeof this.to === 'string') {
      const act = this.to === 'DONE' ? 'done' : 'cancel';
      const { status } = await real.api[act](who, call.id);
      expect(status).toBe(call.state === 'PLANNED' ? 200 : 409);
      if (status === 200) call.state = this.to;
      return;
    }
    const { when } = this.to;
    const { status } = await real.api.moveTo(who, call.id, when);
    if (call.state !== 'PLANNED') return expect(status).toBe(409);
    if (call.when === when) return expect(status).toBe(422);
    if (model.isTaken(who, when)) return expect(status).toBe(409);
    expect(status).toBe(200);
    call.when = when;
  }
  toString = () => `change call ${this.pick} to ${JSON.stringify(this.to)}`;
}

class HandOver implements Command {
  constructor(readonly lead: number) {}
  check = () => true;
  async run(model: Model, real: Real) {
    const to = other(model.owners[this.lead]!);
    const planned = model.plannedOf(this.lead);
    const { status } = await real.api.handOver(real.leads[this.lead]!, to);
    if (planned.some(({ when }) => model.isTaken(to, when))) return expect(status).toBe(409);
    expect(status).toBe(200);
    model.owners[this.lead] = to;
    for (const call of planned) call.who = to;
  }
  toString = () => `hand over lead ${this.lead}`;
}

/** The API and the model tell the same, and the rules hold for both. */
async function agree(model: Model, real: Real): Promise<void> {
  for (const [lead, id] of real.leads.entries()) {
    const seen = (await real.api.callsOf(id)).map((call) => ({
      id: call.id,
      who: call.salesperson.name.toLowerCase(),
      due: call.dueAt as unknown as string,
      state: call.state,
    }));
    const expected = model.calls
      .filter((call) => call.lead === lead)
      .map(({ id: callId, who, when, state }) => ({
        id: callId,
        who,
        due: dhakaTime(when).toISOString(),
        state,
      }));
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
    expect(seen.sort(byId)).toEqual(expected.sort(byId));
    const planned = seen.filter(({ state }) => state === 'PLANNED');
    expect(planned.every(({ who }) => who === model.owners[lead])).toBe(true);
  }
  for (const who of SELLERS) {
    const times = model.calls.filter((c) => c.state === 'PLANNED' && c.who === who);
    expect(new Set(times.map(({ when }) => when)).size).toBe(times.length);
  }
}

const leads = fc.nat({ max: 2 });
const times = fc.constantFrom(...TIMES);
const picks = fc.nat({ max: 20 });
const commands = [
  fc.tuple(leads, times).map(([lead, when]) => new Plan(lead, when)),
  picks.map((pick) => new Change(pick, 'DONE')),
  picks.map((pick) => new Change(pick, 'CANCELLED')),
  fc.tuple(picks, times).map(([pick, when]) => new Change(pick, { when })),
  leads.map((lead) => new HandOver(lead)),
];

async function start(): Promise<{ model: Model; real: Real }> {
  await api().reset();
  const model = new Model();
  const saved = [];
  for (const who of model.owners) saved.push((await api().lead(who)).id);
  return { model, real: { api: api(), leads: saved } };
}

test('never changes a finished call', async () => {
  await fc.assert(
    fc.asyncProperty(fc.commands(commands, { maxCommands: 15, size: 'max' }), async (list) => {
      const setup = await start();
      await fc.asyncModelRun(() => setup, list);
      await agree(setup.model, setup.real);
    }),
    { numRuns: 40 },
  );
}, 60_000);

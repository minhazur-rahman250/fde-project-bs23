import { expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import type { OpenDealView } from '../../src/deals/deal.view.js';
import type { QuotationStatus, Stage } from '../../src/domain/types.js';
import { dayOfDecember, PRICES, type TestApi } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const LIMIT = 1_00_000;
const OPEN = ['DRAFT', 'WAITING', 'SENT'];

interface ModelQuotation {
  status: QuotationStatus;
  sofas: number;
  version: number;
  approved: boolean;
  /** The day on which it was sent, counted from 1 December. */
  sentOn: number;
}

/** One deal as the API should have it, as simply as it can be said. */
class Model {
  stage: Stage = 'NEW';
  day = 1;
  readonly versions: ModelQuotation[] = [];

  get isClosed() {
    return this.stage === 'WON' || this.stage === 'LOST';
  }

  /** What time does by itself: 15 days after the sending day a quotation has expired. */
  pass(days: number) {
    this.day += days;
    for (const version of this.versions) {
      if (version.status === 'SENT' && this.day > version.sentOn + 15) version.status = 'EXPIRED';
    }
  }

  closeOpen(as: QuotationStatus, except?: ModelQuotation) {
    for (const version of this.versions) {
      if (version !== except && OPEN.includes(version.status)) version.status = as;
    }
  }
}

interface Real {
  api: TestApi;
  /** As it was after the last step. */
  deal: OpenDealView;
}
type Command = fc.AsyncCommand<Model, Real>;

const totalOf = ({ sofas }: ModelQuotation) => sofas * PRICES.sofa;
const seenBy = ({ deal }: Real, index: number) =>
  deal.quotations[deal.quotations.length - 1 - index]!;

class Make implements Command {
  constructor(readonly sofas: number) {}
  check = () => true;
  async run(model: Model, real: Real) {
    const { status } = await real.api.make('rafiq', real.deal.id, [['sofa', this.sofas]]);
    const hasDraft = model.versions.some(({ status: s }) => s === 'DRAFT' || s === 'WAITING');
    if (model.isClosed || hasDraft) return expect(status).toBe(409);
    expect(status).toBe(201);
    const fresh = { version: 1, approved: false, sentOn: 0 };
    model.versions.push({ status: 'DRAFT', sofas: this.sofas, ...fresh });
  }
  toString = () => `make with ${this.sofas} sofas`;
}

class Change implements Command {
  constructor(
    readonly pick: number,
    readonly sofas: number,
  ) {}
  check = (model: Readonly<Model>) => model.versions.length > 0;
  async run(model: Model, real: Real) {
    const index = this.pick % model.versions.length;
    const version = model.versions[index]!;
    const seen = seenBy(real, index);
    const { status } = await real.api.change('rafiq', seen, [['sofa', this.sofas]]);
    if (model.isClosed || version.status !== 'DRAFT') return expect(status).toBe(409);
    expect(status).toBe(200);
    if (version.sofas === this.sofas) return;
    Object.assign(version, { sofas: this.sofas, approved: false, version: version.version + 1 });
  }
  toString = () => `change version ${this.pick} to ${this.sofas} sofas`;
}

type StepName = 'ask' | 'take-back' | 'approve' | 'send-back' | 'send' | 'accept' | 'reject';

/** What each step needs, and what it does to the model. */
const STEPS: Record<
  StepName,
  { can: (v: ModelQuotation) => boolean; then: (v: ModelQuotation, model: Model) => void }
> = {
  ask: {
    can: (v) => v.status === 'DRAFT' && totalOf(v) > LIMIT && !v.approved,
    then: (v) => (v.status = 'WAITING'),
  },
  'take-back': { can: (v) => v.status === 'WAITING', then: (v) => (v.status = 'DRAFT') },
  approve: {
    can: (v) => v.status === 'WAITING',
    then: (v) => Object.assign(v, { status: 'DRAFT', approved: true }),
  },
  'send-back': { can: (v) => v.status === 'WAITING', then: (v) => (v.status = 'DRAFT') },
  send: {
    can: (v) => v.status === 'DRAFT' && (totalOf(v) <= LIMIT || v.approved),
    then: (v, model) => {
      model.closeOpen('REJECTED', v);
      Object.assign(v, { status: 'SENT', sentOn: model.day });
      model.stage = 'QUOTED';
    },
  },
  accept: {
    can: (v) => v.status === 'SENT',
    then: (v, model) => {
      model.closeOpen('CANCELLED', v);
      v.status = 'ACCEPTED';
      model.stage = 'WON';
    },
  },
  reject: { can: (v) => v.status === 'SENT', then: (v) => (v.status = 'REJECTED') },
};

class Step implements Command {
  constructor(
    readonly pick: number,
    readonly step: StepName,
  ) {}
  check = (model: Readonly<Model>) => model.versions.length > 0;
  async run(model: Model, real: Real) {
    // Mostly the latest version, because that is where the work is.
    const index = Math.max(0, model.versions.length - 1 - this.pick);
    const version = model.versions[index]!;
    const seen = seenBy(real, index);
    const who = this.step === 'approve' || this.step === 'send-back' ? 'farida' : 'rafiq';
    const { status } = await real.api.step(who, seen, this.step, 'Look again');
    const { can, then } = STEPS[this.step];
    if (model.isClosed || !can(version)) return expect(status).toBe(409);
    expect(status).toBe(200);
    then(version, model);
  }
  toString = () => `${this.step} version ${this.pick} from the end`;
}

/** A step that is possible now, or a change, so that long stories come up often. */
class GoOn implements Command {
  constructor(
    readonly pick: number,
    readonly sofas: number,
  ) {}
  check = (model: Readonly<Model>) => !model.isClosed && model.versions.length > 0;
  async run(model: Model, real: Real) {
    const latest = model.versions.at(-1)!;
    const possible: Command[] = (Object.keys(STEPS) as StepName[])
      // An early end would keep the story short.
      .filter((step) => step !== 'accept' && STEPS[step].can(latest))
      .map((step) => new Step(0, step));
    if (latest.status === 'DRAFT') {
      possible.push(new Change(model.versions.length - 1, this.sofas));
    }
    await possible[this.pick % possible.length]?.run(model, real);
  }
  toString = () => `go on with step ${this.pick} or ${this.sofas} sofas`;
}

class Lose implements Command {
  check = () => true;
  async run(model: Model, real: Real) {
    const { status } = await real.api.lose('rafiq', real.deal.id);
    if (model.isClosed) return expect(status).toBe(409);
    expect(status).toBe(200);
    model.closeOpen('CANCELLED');
    model.stage = 'LOST';
  }
  toString = () => 'lose the deal';
}

class Wait implements Command {
  constructor(readonly days: number) {}
  check = () => true;
  run(model: Model, real: Real) {
    model.pass(this.days);
    real.api.clock.set(`${dayOfDecember(model.day)} 10:00`);
    return Promise.resolve();
  }
  toString = () => `wait ${this.days} days`;
}

/** BR-02, BR-03, BR-08, BR-09 and BR-12, read from the API's own answer. */
function rulesHold({ stage, wonAmount, lostReason, quotations }: OpenDealView): void {
  const count = (...statuses: QuotationStatus[]) =>
    quotations.filter(({ status }) => statuses.includes(status)).length;
  expect(count('ACCEPTED')).toBe(stage === 'WON' ? 1 : 0);
  expect(wonAmount !== null).toBe(stage === 'WON');
  expect(lostReason !== null).toBe(stage === 'LOST');
  expect(count('DRAFT', 'WAITING')).toBeLessThanOrEqual(1);
  expect(count('SENT')).toBeLessThanOrEqual(1);
  if (stage === 'WON' || stage === 'LOST') expect(count('DRAFT', 'WAITING', 'SENT')).toBe(0);
  for (const { status, total, approvedBy } of quotations) {
    if (status === 'SENT' || status === 'ACCEPTED') {
      expect(total <= LIMIT || approvedBy !== null).toBe(true);
    }
  }
}

/** Runs a step, and then compares the API with the model. */
const checked = (command: Command): Command => ({
  check: (model) => command.check(model),
  run: async (model, real) => {
    await command.run(model, real);
    const deal = await real.api.open(real.deal.id);
    real.deal = deal;
    rulesHold(deal);
    expect(deal.stage).toBe(model.stage);
    expect(
      deal.quotations
        .map(({ status, total, version, approvedBy }) => ({
          status,
          total,
          version,
          approved: approvedBy !== null,
        }))
        .reverse(),
    ).toEqual(
      model.versions.map((v) => ({
        status: v.status,
        total: totalOf(v),
        version: v.version,
        approved: v.approved,
      })),
    );
  },
  toString: () => String(command),
});

const sofas = fc.integer({ min: 1, max: 3 });
const picks = fc.oneof({ weight: 4, arbitrary: fc.constant(0) }, fc.nat({ max: 3 }));
const commands = [
  sofas.map((count) => checked(new Make(count))),
  fc.tuple(fc.nat({ max: 5 }), sofas).map(([pick, count]) => checked(new Change(pick, count))),
  ...(Object.keys(STEPS) as StepName[]).map((step) =>
    picks.map((pick) => checked(new Step(pick, step))),
  ),
  picks.map((pick) => checked(new Step(pick, 'send'))),
  fc.constantFrom(1, 8, 15, 16).map((days) => checked(new Wait(days))),
  fc.constant(checked(new Lose())),
  ...Array.from({ length: 8 }, () =>
    fc.tuple(fc.nat({ max: 3 }), sofas).map(([pick, count]) => checked(new GoOn(pick, count))),
  ),
];

test('keeps the rules through any order of steps', async () => {
  await fc.assert(
    fc.asyncProperty(fc.commands(commands, { maxCommands: 30, size: 'max' }), async (list) => {
      await api().reset();
      const deal = await api().deal();
      await fc.asyncModelRun(() => ({ model: new Model(), real: { api: api(), deal } }), list);
    }),
    { numRuns: 50 },
  );
}, 300_000);

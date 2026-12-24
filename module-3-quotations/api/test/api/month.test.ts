import { expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import type { NumbersView } from '../../src/numbers/numbers.module.js';
import { dayOfDecember, PRICES } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();

test('counts a month the same as counting deal by deal', async () => {
  const story = fc.record({
    sentOn: fc.integer({ min: 1, max: 28 }),
    wait: fc.integer({ min: 0, max: 14 }),
    end: fc.constantFrom('accept', 'reject', 'none'),
  });
  await fc.assert(
    fc.asyncProperty(fc.array(story, { maxLength: 6 }), async (stories) => {
      await api().reset();
      const expected = { won: 0, total: 0, sent: 0, accepted: 0 };
      const isDecember = (day: number) => day <= 31;
      const at = (day: number) => api().clock.set(`${dayOfDecember(day)} 10:00`);
      for (const { sentOn, wait, end } of stories) {
        at(sentOn);
        const { id } = await api().deal();
        const sent = await api().sent('rafiq', id);
        expected.sent += 1;
        at(sentOn + wait);
        if (end !== 'none') await api().did('rafiq', sent, end);
        if (end !== 'accept') continue;
        expected.accepted += 1;
        if (!isDecember(sentOn + wait)) continue;
        expected.won += 1;
        expected.total += PRICES.sofa;
      }
      const { body } = await api().as('farida').get<NumbersView>('/numbers?month=2026-12');
      expect(body).toEqual({ month: '2026-12', ...expected });
    }),
    { numRuns: 25 },
  );
}, 200_000);

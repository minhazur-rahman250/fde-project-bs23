import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import type { LeaveRequest } from '../../src/api/types';
import { button, expectAccessible, open, shows } from './app';
import { balances, decided, fail, KAMAL, NASRIN, on, page, request } from './fake-api';

const RUBEL = { id: 5, name: 'রুবেল মিয়া' };
const shirins = request();
const rubels = request({ id: 8, employee: RUBEL });

/** A queue that forgets a request once it is decided, as the API's pending list does. */
function queueOf(...pending: LeaveRequest[]) {
  on('get /approvals', () => page(pending));
  return (id: number) => {
    pending = pending.filter((item) => item.id !== id);
  };
}
const row = async (name: string) =>
  within((await screen.findByRole('heading', { level: 2, name })).closest('li')!);
const approveName = (item: LeaveRequest) =>
  `Approve ${item.employee.name}, 7 Jan 2027 to 11 Jan 2027`;

describe('US-15 queue', () => {
  test('AC-15.3 shows what to do when nothing is pending', async () => {
    const calls = on('get /approvals', page([]));
    const app = open('/approvals', KAMAL);
    await shows('No requests are waiting for you.');
    expect(calls[0]?.query.status).toBe('pending');
    await expectAccessible();
    await app.user.click(screen.getByRole('link', { name: 'All' }));
    await shows('No requests yet. Requests appear here when your team applies.');
    expect(calls.at(-1)?.query.status).toBeUndefined();
  });

  test('words the empty list for HR', async () => {
    on('get /approvals', page([]));
    open('/approvals?view=all', NASRIN);
    await shows('Requests appear here when line managers apply.');
  });

  test('shows decided requests without buttons in the All view', async () => {
    on(
      'get /approvals',
      page([
        shirins,
        decided('rejected', 'Busy week', {
          ...rubels,
          status: 'rejected',
          decision: decided('rejected', 'Busy week').decision,
        }),
      ]),
    );
    open('/approvals?view=all', KAMAL);
    const rubel = await row(RUBEL.name);
    rubel.getByText('Busy week');
    expect(rubel.queryByRole('button', { name: /Approve/ })).toBeNull();
    button(approveName(shirins));
    await expectAccessible();
  });
});

describe('US-16 approve', () => {
  test('AC-16.3 approves in one step with the keyboard', async () => {
    const forget = queueOf(shirins);
    const calls = on('post /leave-requests/7/approve', () => {
      forget(7);
      return decided('approved');
    });
    const app = open('/approvals', KAMAL);
    await row(shirins.employee.name);
    // The comment box is on the same screen, before the button.
    const reached: string[] = [];
    for (let i = 0; i < 30 && document.activeElement !== button(approveName(shirins)); i++) {
      await app.user.tab();
      reached.push(document.activeElement?.tagName ?? '');
    }
    expect(reached).toContain('TEXTAREA');
    await app.user.keyboard('{Enter}');

    await shows('Approved: শিরিন আক্তার, 7 Jan 2027 to 11 Jan 2027.');
    const empty = await screen.findByText('No requests are waiting for you.');
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(app.address()).toBe('/approvals');
    await waitFor(() => expect(document.activeElement).toBe(empty));
    expect(calls.map((call) => call.body)).toEqual([{ comment: '' }]);
  });

  test('moves to the next request and leaves its typed comment alone', async () => {
    const forget = queueOf(shirins, rubels);
    const calls = on('post /leave-requests/7/approve', () => {
      forget(7);
      return decided('approved', 'Enjoy the wedding');
    });
    const app = open('/approvals', KAMAL);
    const shirin = await row(shirins.employee.name);
    const rubel = await row(RUBEL.name);
    await app.user.type(rubel.getByLabelText('Comment'), 'Which line?');
    await app.user.type(shirin.getByLabelText('Comment'), 'Enjoy the wedding');
    await app.user.click(button(approveName(shirins)));
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1));
    expect(document.activeElement?.textContent).toBe(RUBEL.name);
    expect(calls[0]?.body).toEqual({ comment: 'Enjoy the wedding' });
    expect(rubel.getByLabelText<HTMLTextAreaElement>('Comment').value).toBe('Which line?');
  });

  test('keeps a decided request in the All view', async () => {
    on('get /approvals', page([shirins]));
    on('post /leave-requests/7/approve', () => {
      on('get /approvals', page([decided('approved')]));
      return decided('approved');
    });
    const app = open('/approvals?view=all', KAMAL);
    await row(shirins.employee.name);
    await app.user.click(button(approveName(shirins)));
    await screen.findByRole('button', { name: /^Download letter/ });
  });
});

describe('US-17 and US-19 refusals', () => {
  test('asks for a comment beside the box when rejecting', async () => {
    queueOf(shirins, rubels);
    const text = 'A comment is required to reject.';
    on('post /leave-requests/7/reject', fail(422, 'x', { comment: text }));
    const app = open('/approvals', KAMAL);
    const shirin = await row(shirins.employee.name);
    await app.user.click(shirin.getByRole('button', { name: /^Reject/ }));
    const box = await shirin.findByRole('textbox', { description: new RegExp(text) });
    expect(document.activeElement).toBe(box);
    expect((await row(RUBEL.name)).queryByText(text)).toBeNull();
    on('post /leave-requests/7/reject', decided('rejected', 'Busy week'));
    await app.user.type(box, 'Busy week');
    await app.user.click(shirin.getByRole('button', { name: /^Reject/ }));
    await shows('Rejected: শিরিন আক্তার');
  });

  test('shows what a request already is after a late decision', async () => {
    queueOf(shirins);
    on('post /leave-requests/7/approve', fail(409, 'This request is already cancelled.'));
    on('get /leave-requests/7', request({ status: 'cancelled' }));
    const app = open('/approvals', KAMAL);
    const shirin = await row(shirins.employee.name);
    await app.user.click(button(approveName(shirins)));
    await shirin.findByText('This request is already cancelled.');
    shirin.getByText('Cancelled');
    expect(shirin.queryByRole('button', { name: /^Approve/ })).toBeNull();
  });

  test('says when a request has moved to another manager', async () => {
    const forget = queueOf(shirins);
    on('post /leave-requests/7/approve', () => {
      forget(7);
      return fail(404, 'Not found.');
    });
    const app = open('/approvals', KAMAL);
    await row(shirins.employee.name);
    await app.user.click(button(approveName(shirins)));
    await shows('This request is no longer available to you.');
    await shows('No requests are waiting for you.');
  });
});

test('shows and hides the balance for each year of the request', async () => {
  const parts = [
    { year: 2026, working_days: 4 },
    { year: 2027, working_days: 1 },
  ];
  queueOf(request({ parts, leave_type: { id: 2, name: 'Sick' } }));
  const calls = on('get /employees/4/balances', ({ query }) => balances(Number(query.year)));
  const app = open('/approvals', KAMAL);
  await row(shirins.employee.name);
  expect(calls).toEqual([]);
  await app.user.click(button(/^Show balance/));
  await shows('Days in 2026');
  await shows('Days in 2027');
  const first = screen.getAllByRole('table')[0]?.querySelector('tbody td');
  expect(first?.textContent).toBe('Sick');
  await expectAccessible();
  await app.user.click(button(/^Hide balance/));
  expect(screen.queryByRole('table')).toBeNull();
});

import { fireEvent, screen, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';
import { button, expectAccessible, heading, open, shows } from './app';
import { fail, later, leaveTypes, on, page, request, SHIRIN } from './fake-api';

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const pick = (label: string, date: string) =>
  fireEvent.change(field(label), { target: { value: date } });
const cost = (working_days: number, available_before: number, year = 2027) => ({
  year,
  working_days,
  available_before,
  available_after: available_before - working_days,
});
const preview = (...parts: ReturnType<typeof cost>[]) => ({
  working_days: parts.reduce((sum, part) => sum + part.working_days, 0),
  parts,
});

async function openForm() {
  const app = open('/apply', SHIRIN);
  await screen.findByLabelText('Leave type');
  return app;
}
const chooseAll = async (app: ReturnType<typeof open>, end = '2027-01-11') => {
  await app.user.selectOptions(field('Leave type'), 'Casual');
  pick('Start date', '2027-01-07');
  pick('End date', end);
};

beforeEach(() => void on('get /leave-types', leaveTypes(2026)));

describe('US-07 apply', () => {
  test('AC-07.3 shows a new request in My requests', async () => {
    on('post /leave-requests/preview', preview(cost(3, 10)));
    const sent = on('post /leave-requests', () => HttpResponse.json(request(), { status: 201 }));
    on('get /leave-requests', page([request()]));
    const app = await openForm();
    await chooseAll(app);
    await app.user.type(field('Reason'), 'বোনের বিয়ে');
    await app.user.click(button('Send request'));

    await heading('My requests');
    await shows('Request sent.');
    const row = (await screen.findByRole('link', { name: '7 Jan 2027 to 11 Jan 2027' })).closest(
      'tr',
    );
    expect(row?.textContent).toContain('Pending');
    expect(sent.map((call) => call.body)).toEqual([
      {
        leave_type_id: 1,
        start_date: '2027-01-07',
        end_date: '2027-01-11',
        reason: 'বোনের বিয়ে',
      },
    ]);
    // The notice leaves with its page, and the draft is gone.
    await app.user.click(screen.getByRole('link', { name: 'Apply' }));
    expect((await screen.findByLabelText<HTMLInputElement>('Reason')).value).toBe('');
    expect(document.body.textContent).not.toContain('Request sent.');
  });
});

describe('US-08 preview', () => {
  test('AC-08.1 shows working days and days left when both dates are picked', async () => {
    const calls = on('post /leave-requests/preview', preview(cost(3, 10)));
    const app = await openForm();
    await chooseAll(app);
    await shows('3 working days · 7 days left after this');
    expect(document.body.textContent).toContain('Thu 7 Jan 2027');
    expect(calls.map((call) => call.body)).toEqual([
      { leave_type_id: 1, start_date: '2027-01-07', end_date: '2027-01-11' },
    ]);
    await expectAccessible();
  });

  test('AC-08.2 shows no count until both dates are picked', async () => {
    const calls = on('post /leave-requests/preview', preview(cost(3, 10)));
    const app = await openForm();
    await app.user.selectOptions(field('Leave type'), 'Casual');
    pick('Start date', '2027-01-07');
    // A year that is still being typed is not a picked date.
    pick('End date', '0002-01-11');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(calls).toEqual([]);
    expect(document.body.textContent).not.toMatch(/working day|Counting/);
  });

  test('AC-08.3 updates the preview when a date changes', async () => {
    on('post /leave-requests/preview', ({ body }) =>
      preview(cost((body as { end_date: string }).end_date === '2027-01-12' ? 4 : 3, 10)),
    );
    const app = await openForm();
    await chooseAll(app);
    await shows('3 working days · 7 days left after this');
    pick('End date', '2027-01-12');
    await shows('4 working days · 6 days left after this');
    expect(document.body.textContent).not.toContain('3 working days');
  });

  test('AC-08.4 says when there are not enough days', async () => {
    on('post /leave-requests/preview', preview(cost(4, 3)));
    const app = await openForm();
    await chooseAll(app);
    await shows('Not enough days: 3 available');
    expect(document.body.textContent).toContain('4 working days');
    expect(button('Send request').getAttribute('aria-disabled')).toBeNull();
  });

  test('shows each year of a request over the new year', async () => {
    on('post /leave-requests/preview', preview(cost(4, 3, 2026), cost(1, 10, 2027)));
    const app = await openForm();
    await chooseAll(app);
    await shows('5 working days');
    await shows('2026: 4 working days · Not enough days: 3 available');
    await shows('2027: 1 working day · 9 days left after this');
  });

  test('never shows a late answer for older dates', async () => {
    const slow = later();
    on('post /leave-requests/preview', ({ body }) =>
      (body as { end_date: string }).end_date === '2027-01-11' ? slow.reply : preview(cost(4, 10)),
    );
    const app = await openForm();
    await chooseAll(app);
    pick('End date', '2027-01-12');
    await shows('4 working days · 6 days left after this');
    slow.arrive(preview(cost(3, 10)));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(document.body.textContent).toContain('4 working days · 6 days left after this');
    expect(document.body.textContent).not.toContain('3 working days');
  });

  test('puts a refusal beside the date, and offers to try again after a fault', async () => {
    const text = 'These dates contain no working day.';
    on('post /leave-requests/preview', fail(422, 'x', { start_date: text, end_date: text }));
    const app = await openForm();
    await chooseAll(app);
    await waitFor(() => expect(screen.getAllByText(text)).toHaveLength(2));
    on('post /leave-requests/preview', fail(500, 'Something went wrong.'));
    pick('End date', '2027-01-12');
    await shows('The day count could not be loaded.');
    on('post /leave-requests/preview', preview(cost(4, 10)));
    await app.user.click(button('Try again'));
    await shows('4 working days');
  });
});

describe('US-09 errors', () => {
  test('AC-09.1 rejects a request with no end date naming end_date', async () => {
    const calls = on(
      'post /leave-requests',
      fail(422, 'Some fields need attention.', {
        end_date: 'Enter an end date.',
        reason: 'Enter a reason.',
      }),
    );
    const app = await openForm();
    await app.user.selectOptions(field('Leave type'), 'Sick');
    pick('Start date', '2027-01-07');
    await app.user.click(button('Send request'));

    const message = await screen.findByText('Enter an end date.');
    const end = field('End date');
    expect(end.getAttribute('aria-describedby')).toContain(message.id);
    expect(document.activeElement).toBe(end);
    expect(calls[0]?.body).toEqual({ leave_type_id: 2, start_date: '2027-01-07' });
    expect([field('Leave type').value, field('Start date').value]).toEqual(['2', '2027-01-07']);
    await expectAccessible();

    // Correcting one field clears its message only and moves nothing.
    pick('End date', '0002-01-11');
    expect(screen.queryByText('Enter an end date.')).toBeNull();
    screen.getByText('Enter a reason.');
    expect(document.activeElement).toBe(end);
  });

  test('shows a conflict beside the button and keeps everything', async () => {
    on('post /leave-requests/preview', preview(cost(3, 10)));
    const conflict = 'This overlaps your request of 17 Jan 2027 to 21 Jan 2027';
    on('post /leave-requests', fail(409, conflict));
    const app = await openForm();
    await chooseAll(app);
    await app.user.type(field('Reason'), 'Rest');
    await app.user.click(button('Send request'));
    expect((await screen.findByRole('alert')).textContent).toBe(conflict);
    expect([field('End date').value, field('Reason').value]).toEqual(['2027-01-11', 'Rest']);
  });

  test('sends once, however often the button is pressed, and never again by itself', async () => {
    const slow = later();
    const calls = on('post /leave-requests', () => slow.reply);
    const app = await openForm();
    await app.user.dblClick(button('Send request'));
    await app.user.click(button('Sending...'));
    expect(calls).toHaveLength(1);
    slow.arrive(null);
    on('get /leave-requests', page([]));
    await heading('My requests');

    const lost = on('post /leave-requests', () => HttpResponse.error());
    await app.user.click(screen.getByRole('link', { name: 'Apply' }));
    await screen.findByLabelText('Reason');
    await app.user.type(field('Reason'), 'Rest');
    await app.user.click(button('Send request'));
    await shows('The server could not be reached.');
    expect(lost).toHaveLength(1);
    expect(field('Reason').value).toBe('Rest');
  });
});

test('says so when there are no leave types, or they cannot be read', async () => {
  on('get /leave-types', fail(500, 'Something went wrong.'));
  const app = open('/apply', SHIRIN);
  await shows('Something went wrong.');
  on('get /leave-types', []);
  await app.user.click(button('Try again'));
  await shows('No leave types yet.');
});

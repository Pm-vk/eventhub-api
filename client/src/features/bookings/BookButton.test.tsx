import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { BookButton } from './BookButton';

const now = Date.parse('2030-05-10T12:00:00Z');
const upcoming = '2030-05-11T12:00:00Z';

test('labels a sold-out event and disables booking', () => {
  render(
    <BookButton
      startsAt={upcoming}
      seatsAvailable={0}
      now={now}
      onBook={vi.fn()}
    />,
  );
  expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
});

test.each(['2030-05-09T12:00:00Z', '2030-05-10T12:00:00Z'])(
  'labels an event starting at %s as started and disables booking',
  (startsAt) => {
    render(
      <BookButton
        startsAt={startsAt}
        seatsAvailable={5}
        now={now}
        onBook={vi.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Event started' }),
    ).toBeDisabled();
  },
);

test('opens booking for an upcoming event with available seats', async () => {
  const book = vi.fn();
  render(
    <BookButton
      startsAt={upcoming}
      seatsAvailable={1}
      now={now}
      onBook={book}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));
  expect(book).toHaveBeenCalledOnce();
});

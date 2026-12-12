import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { BookingCard } from './BookingCard';

const booking = {
  id: 4,
  userId: 7,
  eventId: 2,
  tickets: 2,
  totalPriceCents: 4000,
  bookedAt: '2030-05-08T12:00:00Z',
  status: 'CONFIRMED' as const,
  event: {
    name: 'After Dark',
    venue: 'Main Hall',
    startsAt: '2030-06-01T12:00:00Z',
  },
};

test('offers the confirmation action when canCancel is true', async () => {
  const cancel = vi.fn();
  render(
    <BookingCard booking={{ ...booking, canCancel: true }} onCancel={cancel} />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));
  expect(cancel).toHaveBeenCalledOnce();
});

test.each(['CONFIRMED', 'CANCELLED'] as const)(
  'hides Cancel for a %s booking when canCancel is false',
  (status) => {
    render(
      <BookingCard
        booking={{ ...booking, status, canCancel: false }}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'Cancel booking' }),
    ).not.toBeInTheDocument();
  },
);

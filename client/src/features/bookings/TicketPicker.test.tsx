import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { TicketPicker } from './TicketPicker';

test.each(['0', '1.5', '4', ''])('rejects ticket quantity %j', (value) => {
  const confirm = vi.fn();
  render(
    <TicketPicker seatsAvailable={3} priceCents={1200} onConfirm={confirm} />,
  );

  fireEvent.change(screen.getByRole('spinbutton', { name: 'Tickets' }), {
    target: { value },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

  expect(confirm).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Enter a whole number from 1 to 3.',
  );
});

test('accepts the last available ticket count and shows the total in cents-based dollars', () => {
  const confirm = vi.fn();
  render(
    <TicketPicker seatsAvailable={3} priceCents={1299} onConfirm={confirm} />,
  );

  fireEvent.change(screen.getByRole('spinbutton', { name: 'Tickets' }), {
    target: { value: '3' },
  });
  expect(screen.getByText('$38.97')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

  expect(confirm).toHaveBeenCalledExactlyOnceWith(3);
});

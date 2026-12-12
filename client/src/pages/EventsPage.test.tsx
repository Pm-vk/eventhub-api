import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { EventsPage } from './EventsPage';

afterEach(() => vi.unstubAllGlobals());

test('shows the sum of confirmed tickets per card and keeps booking available', async () => {
  const event = {
    id: 1,
    code: 'CONCERT-1',
    name: 'Midnight Sessions',
    venue: 'The Warehouse',
    category: 'concert',
    startsAt: '2999-06-02T12:00:00Z',
    priceCents: 2500,
    seatsAvailable: 10,
  };
  const otherEvent = { ...event, id: 2, code: 'CONCERT-2', name: 'Blue Room' };
  const bookings = [
    { eventId: 1, tickets: 2, status: 'CONFIRMED' },
    { eventId: 1, tickets: 3, status: 'CONFIRMED' },
    { eventId: 1, tickets: 4, status: 'CANCELLED' },
    { eventId: 2, tickets: 1, status: 'CANCELLED' },
  ];

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const pathname = new URL(url).pathname;
      if (pathname === '/api/bookings/me') return Response.json(bookings);
      if (pathname === '/api/events') {
        return Response.json({
          items: [event, otherEvent],
          total: 2,
          page: 1,
          pageSize: 9,
        });
      }
      throw new Error(`Unexpected request to ${pathname}`);
    }),
  );

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/events']}>
        <EventsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const badge = await screen.findByText('You booked 5 tickets');
  const card = badge.closest('article');
  expect(card).toBeTruthy();
  const bookedCard = within(card!);
  expect(
    bookedCard.getByRole('heading', { name: event.name }),
  ).toBeInTheDocument();
  expect(
    bookedCard.getByRole('button', { name: 'Book tickets' }),
  ).toBeEnabled();
  expect(screen.getAllByText(/^You booked /)).toHaveLength(1);
});

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { myBookingsOptions, type MyBooking } from '../api/bookings';
import { errorMessage } from '../api/http';
import {
  filterNames,
  upcomingEvents,
  type Event,
  type EventFilters as Filters,
} from '../api/events';
import { Pagination } from '../components/Pagination';
import { StatePanel } from '../components/StatePanel';
import { EventCard } from '../features/events/EventCard';
import { EventFilters } from '../features/events/EventFilters';
import { BookButton } from '../features/bookings/BookButton';
import { BookingDialog } from '../features/bookings/BookingDialog';
import { useNow } from '../hooks/use-now';
import '../features/events/events.css';

function confirmedTicketsByEvent(bookings: MyBooking[]) {
  const totals = new Map<number, number>();

  for (const { eventId, status, tickets } of bookings) {
    if (status === 'CONFIRMED') {
      totals.set(eventId, (totals.get(eventId) ?? 0) + tickets);
    }
  }

  return totals;
}

export function EventsPage() {
  const [search, setSearch] = useSearchParams();
  const [selected, setSelected] = useState<Event | null>(null);
  const now = useNow();
  const requestedPage = Number(search.get('page'));
  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage > 0 &&
    requestedPage <= 1_000_000
      ? requestedPage
      : 1;
  const filters: Filters = {};
  for (const name of filterNames) {
    const value = search.get(name);
    if (value) filters[name] = value;
  }
  const query = useQuery(upcomingEvents(filters, page));
  const { data: bookedTickets } = useQuery({
    ...myBookingsOptions(),
    select: confirmedTicketsByEvent,
  });
  const bookingEvent = selected
    ? (query.data?.items.find((event) => event.id === selected.id) ?? selected)
    : null;
  const applied = Object.entries(filters);
  const filterKey = new URLSearchParams(applied).toString();

  function setPage(next: number) {
    const params = new URLSearchParams(applied);
    if (next > 1) params.set('page', String(next));
    setSearch(params);
  }

  return (
    <div className="shell events-page">
      <section className="events-hero" aria-labelledby="events-title">
        <div className="hero-copy">
          <h1 id="events-title">Find your next event.</h1>
          <p>
            Search concerts, conferences, sports and theatre. Book tickets in a
            few clicks.
          </p>
        </div>
      </section>
      <EventFilters
        key={filterKey}
        filters={filters}
        onApply={(next) => setSearch(new URLSearchParams(Object.entries(next)))}
      />
      <section className="events-results" aria-labelledby="results-title">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="results-title" className="text-2xl sm:text-3xl">
            Upcoming events
          </h2>
          {query.data && (
            <p className="text-sm font-bold text-muted" aria-live="polite">
              {query.data.total} {query.data.total === 1 ? 'event' : 'events'}
            </p>
          )}
        </div>
        {query.isPending && (
          <StatePanel kind="loading" title="Loading events" />
        )}
        {query.isError && (
          <StatePanel
            kind="error"
            title="Couldn’t load events"
            detail={errorMessage(query.error)}
          >
            <button
              className="btn btn-secondary mt-2"
              type="button"
              onClick={() => void query.refetch()}
            >
              Try again
            </button>
          </StatePanel>
        )}
        {query.isSuccess && (
          <>
            {query.data.items.length > 0 ? (
              <div className="event-grid">
                {query.data.items.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    bookedTickets={bookedTickets?.get(event.id)}
                    action={
                      <BookButton
                        startsAt={event.startsAt}
                        seatsAvailable={event.seatsAvailable}
                        now={now}
                        onBook={() => setSelected(event)}
                      />
                    }
                  />
                ))}
              </div>
            ) : (
              <StatePanel
                title={
                  query.data.total
                    ? 'This page is empty'
                    : applied.length
                      ? 'No matching events'
                      : 'No upcoming events'
                }
                detail={
                  applied.length
                    ? 'Try changing or clearing your filters.'
                    : undefined
                }
              />
            )}
            <Pagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              total={query.data.total}
              onPage={setPage}
            />
          </>
        )}
      </section>
      {bookingEvent && (
        <BookingDialog event={bookingEvent} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

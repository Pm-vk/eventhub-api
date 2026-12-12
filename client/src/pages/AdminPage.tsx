import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  PencilLine,
  Plus,
  TicketPlus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { eventKeys, upcomingEvents } from '../api/events';
import { errorMessage } from '../api/http';
import { Pagination } from '../components/Pagination';
import { StatePanel } from '../components/StatePanel';
import { AdminDialogs, type AdminAction } from '../features/admin/AdminDialogs';
import { formatDateTime, formatMoney } from '../features/events/format';
import { useToast } from '../hooks/use-toast';

export function AdminPage() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<AdminAction | null>(null);
  const events = useQuery(upcomingEvents({}, page));
  const queryClient = useQueryClient();
  const notify = useToast();

  function complete(message: string) {
    setAction(null);
    notify(message);
    void queryClient.invalidateQueries({ queryKey: eventKeys.all });
  }

  return (
    <div className="shell page">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Manage events</h1>
          <p className="mt-2 text-sm text-muted">
            Create events and manage your upcoming schedule.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setAction({ kind: 'create' })}
        >
          <Plus size={18} aria-hidden="true" /> Create event
        </button>
      </div>
      {events.isPending && <StatePanel kind="loading" title="Loading events" />}
      {events.isError && (
        <StatePanel
          kind="error"
          title="Couldn’t load events"
          detail={errorMessage(events.error)}
        >
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void events.refetch()}
          >
            Try again
          </button>
        </StatePanel>
      )}
      {events.data && (
        <>
          {events.data.items.length ? (
            <div className="grid gap-3">
              {events.data.items.map((event) => (
                <article
                  className="panel flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
                  key={event.id}
                >
                  <div className="min-w-0">
                    <span className="badge [overflow-wrap:anywhere]">
                      {event.code}
                    </span>
                    <h2 className="mt-1.5 text-xl [overflow-wrap:anywhere]">
                      {event.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {event.venue} · {event.seatsAvailable} seats ·{' '}
                      {formatMoney(event.priceCents)}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                      <CalendarDays size={15} aria-hidden="true" />
                      <time dateTime={event.startsAt}>
                        {formatDateTime(event.startsAt)}
                      </time>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setAction({ kind: 'edit', event })}
                    >
                      <PencilLine size={15} aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setAction({ kind: 'seats', event })}
                    >
                      <TicketPlus size={16} aria-hidden="true" /> Add seats
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary text-danger"
                      onClick={() => setAction({ kind: 'delete', event })}
                    >
                      <Trash2 size={16} aria-hidden="true" /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <StatePanel
              title={
                events.data.total ? 'This page is empty' : 'No upcoming events'
              }
            />
          )}
          <Pagination
            page={events.data.page}
            pageSize={events.data.pageSize}
            total={events.data.total}
            onPage={setPage}
          />
        </>
      )}
      {action && (
        <AdminDialogs
          action={action}
          onClose={() => setAction(null)}
          onSaved={complete}
        />
      )}
    </div>
  );
}

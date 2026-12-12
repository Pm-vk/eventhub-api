import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import type { MyBooking } from '../../api/bookings';
import { formatDateTime, formatMoney } from '../events/format';

export function BookingCard({
  booking,
  onCancel,
}: {
  booking: MyBooking;
  onCancel: () => void;
}) {
  const confirmed = booking.status === 'CONFIRMED';

  return (
    <article className="panel grid items-center gap-4 p-4 sm:grid-cols-[auto_1fr_auto] sm:p-5">
      <div className="hidden size-12 place-items-center rounded-xl bg-accent-soft text-accent sm:grid">
        <Ticket size={23} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl [overflow-wrap:anywhere]">
            {booking.event.name}
          </h2>
          <span
            className={`badge ${confirmed ? '' : 'bg-slate-100! text-muted!'}`}
          >
            {confirmed ? 'Confirmed' : 'Cancelled'}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <MapPin size={15} aria-hidden="true" />
            {booking.event.venue}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays size={15} aria-hidden="true" />
            <time dateTime={booking.event.startsAt}>
              {formatDateTime(booking.event.startsAt)}
            </time>
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        <div className="grid sm:text-right">
          <strong>{formatMoney(booking.totalPriceCents)}</strong>
          <span className="text-xs text-muted">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </span>
        </div>
        {booking.canCancel && (
          <button
            type="button"
            className="btn btn-secondary text-danger"
            onClick={onCancel}
          >
            Cancel booking
          </button>
        )}
      </div>
    </article>
  );
}

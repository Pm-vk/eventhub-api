import type { ReactNode } from 'react';
import {
  CalendarDays,
  Clapperboard,
  MapPin,
  MicVocal,
  Presentation,
  Ticket,
  Trophy,
} from 'lucide-react';
import { categories, type Category, type Event } from '../../api/events';
import { formatDateTime, formatMoney } from './format';

const artwork = {
  concert: MicVocal,
  conference: Presentation,
  sports: Trophy,
  theatre: Clapperboard,
};

export function EventCard({
  event,
  action,
  bookedTickets = 0,
}: {
  event: Event;
  action?: ReactNode;
  bookedTickets?: number;
}) {
  const category = Object.hasOwn(categories, event.category)
    ? (event.category as Category)
    : undefined;
  const Icon = category ? artwork[category] : Ticket;

  return (
    <article className="panel event-card">
      <div className={`event-art event-art--${category ?? 'other'}`}>
        <Icon
          className="event-art-icon"
          size={48}
          strokeWidth={1.35}
          aria-hidden="true"
        />
        <span className="badge">
          {category ? categories[category] : event.category}
        </span>
      </div>
      <div className="event-card-body">
        <h3 className="text-xl [overflow-wrap:anywhere]">{event.name}</h3>
        <div className="event-meta">
          <MapPin size={16} aria-hidden="true" />
          <span>{event.venue}</span>
        </div>
        <div className="event-meta">
          <CalendarDays size={16} aria-hidden="true" />
          <time dateTime={event.startsAt}>
            {formatDateTime(event.startsAt)}
          </time>
        </div>
        {bookedTickets > 0 && (
          <span className="badge">
            You booked {bookedTickets}{' '}
            {bookedTickets === 1 ? 'ticket' : 'tickets'}
          </span>
        )}
        <div className="event-card-footer">
          <span className="grid">
            <strong className="text-xl tracking-tight">
              {formatMoney(event.priceCents)}
            </strong>
            <span className="text-xs text-muted">per ticket</span>
          </span>
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-muted">
            <Ticket size={16} aria-hidden="true" /> {event.seatsAvailable} seats
            left
          </span>
        </div>
        {action}
      </div>
    </article>
  );
}

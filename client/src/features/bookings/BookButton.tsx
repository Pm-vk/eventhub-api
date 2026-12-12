import { Ticket } from 'lucide-react';

export function BookButton({
  startsAt,
  seatsAvailable,
  now,
  onBook,
}: {
  startsAt: string;
  seatsAvailable: number;
  now: number;
  onBook: () => void;
}) {
  const started = Date.parse(startsAt) <= now;
  const soldOut = seatsAvailable < 1;

  return (
    <button
      type="button"
      className="btn btn-primary mt-1 w-full"
      disabled={started || soldOut}
      onClick={onBook}
    >
      <Ticket size={16} aria-hidden="true" />
      {started ? 'Event started' : soldOut ? 'Sold out' : 'Book tickets'}
    </button>
  );
}

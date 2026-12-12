import { Ticket } from 'lucide-react';
import { Link } from 'react-router';

export function Brand() {
  return (
    <Link
      to="/events"
      className="inline-flex w-fit shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-[-.05em]"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-accent text-white">
        <Ticket size={20} aria-hidden="true" />
      </span>
      EventHub
    </Link>
  );
}

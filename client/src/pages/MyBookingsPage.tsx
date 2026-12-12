import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  bookingKeys,
  cancelBooking,
  myBookingsOptions,
  type MyBooking,
} from '../api/bookings';
import { eventKeys } from '../api/events';
import { errorMessage } from '../api/http';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatePanel } from '../components/StatePanel';
import { BookingCard } from '../features/bookings/BookingCard';
import { useToast } from '../hooks/use-toast';

export function MyBookingsPage() {
  const [selected, setSelected] = useState<MyBooking | null>(null);
  const queryClient = useQueryClient();
  const notify = useToast();
  const bookings = useQuery(myBookingsOptions());
  const cancellation = useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => {
      notify('Booking cancelled.');
      setSelected(null);
      void queryClient.invalidateQueries({ queryKey: bookingKeys.mine });
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: bookingKeys.mine });
    },
  });
  function confirm(booking: MyBooking) {
    cancellation.reset();
    setSelected(booking);
  }

  return (
    <div className="shell page">
      <div className="mb-7">
        <h1 className="text-4xl sm:text-5xl">My bookings</h1>
        <p className="mt-2 text-sm text-muted">
          View your tickets and manage upcoming bookings.
        </p>
      </div>
      {bookings.isPending && (
        <StatePanel kind="loading" title="Loading bookings" />
      )}
      {bookings.isError && (
        <StatePanel
          kind="error"
          title="Couldn’t load bookings"
          detail={errorMessage(bookings.error)}
        >
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void bookings.refetch()}
          >
            Try again
          </button>
        </StatePanel>
      )}
      {bookings.data &&
        (bookings.data.length ? (
          <div className="grid gap-3">
            {bookings.data.map((booking) => (
              <BookingCard
                booking={booking}
                key={booking.id}
                onCancel={() => confirm(booking)}
              />
            ))}
          </div>
        ) : (
          <StatePanel title="No bookings yet">
            <Link className="btn btn-primary" to="/events">
              Browse events
            </Link>
          </StatePanel>
        ))}
      {selected && (
        <ConfirmDialog
          title="Cancel booking?"
          detail={`Release ${selected.tickets} ${selected.tickets === 1 ? 'ticket' : 'tickets'} for ${selected.event.name}?`}
          confirmLabel="Yes, cancel booking"
          keepLabel="Keep booking"
          onConfirm={() => cancellation.mutate(selected.id)}
          onClose={() => setSelected(null)}
          busy={cancellation.isPending}
          error={
            cancellation.error ? errorMessage(cancellation.error) : undefined
          }
        />
      )}
    </div>
  );
}

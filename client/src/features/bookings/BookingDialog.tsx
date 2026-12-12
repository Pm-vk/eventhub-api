import { useMutation, useQueryClient } from '@tanstack/react-query';
import { bookEvent, bookingKeys } from '../../api/bookings';
import { eventKeys, type Event } from '../../api/events';
import { errorMessage } from '../../api/http';
import { Modal } from '../../components/Modal';
import { useToast } from '../../hooks/use-toast';
import { formatMoney } from '../events/format';
import { TicketPicker } from './TicketPicker';

export function BookingDialog({
  event,
  onClose,
}: {
  event: Event;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const notify = useToast();
  const mutation = useMutation({
    mutationFn: (quantity: number) => bookEvent(event.id, quantity),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.mine });
      notify(
        `Booked ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}.`,
      );
      onClose();
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });

  return (
    <Modal
      title={`Book ${event.name}`}
      onClose={onClose}
      busy={mutation.isPending}
    >
      <p className="mb-4 text-sm text-muted">
        {event.venue} · {formatMoney(event.priceCents)} per ticket
      </p>
      <TicketPicker
        seatsAvailable={event.seatsAvailable}
        priceCents={event.priceCents}
        onConfirm={(tickets) => mutation.mutate(tickets)}
        pending={mutation.isPending}
        serverError={mutation.error ? errorMessage(mutation.error) : undefined}
      />
    </Modal>
  );
}

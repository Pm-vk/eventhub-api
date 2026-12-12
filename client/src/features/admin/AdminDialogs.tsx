import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import {
  addSeats,
  createEvent,
  deleteEvent,
  updateEvent,
  type EventDetails,
} from '../../api/admin';
import type { Event } from '../../api/events';
import { errorMessage } from '../../api/http';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import { EventForm } from './EventForm';

export type AdminAction =
  { kind: 'create' } | { kind: 'edit' | 'delete' | 'seats'; event: Event };
type DialogProps = { onClose: () => void; onSaved: (message: string) => void };

function AddSeatsDialog({
  event,
  onClose,
  onSaved,
}: DialogProps & { event: Event }) {
  const [validation, setValidation] = useState('');
  const mutation = useMutation({
    mutationFn: (count: number) => addSeats(event.id, count),
    onSuccess: (result) =>
      onSaved(`Seats added. ${result.seatsAvailable} now available.`),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = String(
      new FormData(e.currentTarget).get('additional-seats') ?? '',
    );
    const count = Number(raw);
    if (!/^\d+$/.test(raw) || count < 1 || count > 2_147_483_647) {
      setValidation('Enter a positive whole number.');
      return;
    }
    setValidation('');
    mutation.mutate(count);
  }

  return (
    <Modal
      title={`Add seats · ${event.name}`}
      onClose={onClose}
      busy={mutation.isPending}
    >
      <form className="grid gap-4" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="additional-seats">Additional seats</label>
          <input
            type="number"
            min="1"
            step="1"
            required
            className="control"
            id="additional-seats"
            name="additional-seats"
            defaultValue="1"
            aria-invalid={Boolean(validation)}
            data-dialog-focus
          />
          <p className="text-xs text-muted">
            {event.seatsAvailable} currently available
          </p>
        </div>
        {(validation || mutation.error) && (
          <p className="feedback" role="alert">
            {validation || errorMessage(mutation.error)}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Adding…' : 'Add seats'}
        </button>
      </form>
    </Modal>
  );
}

function DeleteEventDialog({
  event,
  onClose,
  onSaved,
}: DialogProps & { event: Event }) {
  const mutation = useMutation({
    mutationFn: () => deleteEvent(event.id),
    onSuccess: () => onSaved('Event deleted.'),
  });

  return (
    <ConfirmDialog
      title="Delete this event?"
      detail={`${event.name} will be removed from the upcoming events list.`}
      confirmLabel="Delete event"
      keepLabel="Keep event"
      busy={mutation.isPending}
      onConfirm={() => mutation.mutate()}
      onClose={onClose}
      error={mutation.error ? errorMessage(mutation.error) : undefined}
    />
  );
}

function EditEventDialog({
  event,
  onClose,
  onSaved,
}: DialogProps & { event?: Event }) {
  const mutation = useMutation({
    mutationFn: (details: EventDetails) =>
      event ? updateEvent(event.id, details) : createEvent(details),
    onSuccess: () => onSaved(event ? 'Event updated.' : 'Event created.'),
  });

  return (
    <Modal
      title={event ? 'Edit event' : 'Create event'}
      onClose={onClose}
      busy={mutation.isPending}
    >
      <EventForm
        event={event}
        onSave={(details) => mutation.mutate(details)}
        pending={mutation.isPending}
        serverError={mutation.error ? errorMessage(mutation.error) : undefined}
      />
    </Modal>
  );
}

export function AdminDialogs({
  action,
  ...props
}: DialogProps & { action: AdminAction }) {
  if (action.kind === 'delete')
    return <DeleteEventDialog event={action.event} {...props} />;
  if (action.kind === 'seats')
    return <AddSeatsDialog event={action.event} {...props} />;
  return (
    <EditEventDialog
      event={action.kind === 'edit' ? action.event : undefined}
      {...props}
    />
  );
}

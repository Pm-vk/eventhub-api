import { useState, type FormEvent } from 'react';
import type { EventDetails } from '../../api/admin';
import { categories, type Category, type Event } from '../../api/events';
import { dollarsToCents } from '../events/format';

function localDateTime(start: string) {
  const date = new Date(start);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 19);
}

export function EventForm({
  event,
  onSave,
  pending,
  serverError,
}: {
  event?: Event;
  onSave: (details: EventDetails) => void;
  pending: boolean;
  serverError?: string;
}) {
  const [failure, setFailure] = useState<{ field: string; message: string }>();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const code = value('code');
    const name = value('name');
    const venue = value('venue');
    const category = value('category');
    const startsAt = new Date(value('startsAt'));
    const priceCents = dollarsToCents(value('price'));
    const rawSeats = value('seats');
    const seatsAvailable = Number(rawSeats);

    function reject(field: string, message: string) {
      setFailure({ field, message });
      const input = e.currentTarget.elements.namedItem(field);
      if (input instanceof HTMLElement) input.focus();
    }

    if (!code) return reject('code', 'Enter an event code.');
    if (!name) return reject('name', 'Enter an event name.');
    if (!venue) return reject('venue', 'Enter a venue.');
    if (!Object.hasOwn(categories, category))
      return reject('category', 'Choose a category.');
    if (!(startsAt.getTime() > Date.now()))
      return reject('startsAt', 'Choose a future start date and time.');
    if (priceCents === null)
      return reject(
        'price',
        'Enter a nonnegative price with up to two decimals.',
      );
    if (!/^\d+$/.test(rawSeats) || seatsAvailable > 2_147_483_647)
      return reject(
        'seats',
        'Enter a nonnegative whole number for available seats.',
      );
    setFailure(undefined);
    onSave({
      code,
      name,
      venue,
      category: category as Category,
      startsAt: startsAt.toISOString(),
      priceCents,
      seatsAvailable,
    });
  }

  return (
    <form className="grid gap-4" onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="admin-code">Event code</label>
          <input
            className="control"
            id="admin-code"
            name="code"
            required
            defaultValue={event?.code}
            aria-invalid={failure?.field === 'code'}
            data-dialog-focus
          />
        </div>
        <div className="field">
          <label htmlFor="admin-category">Category</label>
          <select
            className="control"
            id="admin-category"
            name="category"
            required
            defaultValue={event?.category ?? ''}
            aria-invalid={failure?.field === 'category'}
          >
            <option value="">Choose a category</option>
            {Object.entries(categories).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="admin-name">Event name</label>
        <input
          className="control"
          id="admin-name"
          name="name"
          required
          defaultValue={event?.name}
          aria-invalid={failure?.field === 'name'}
        />
      </div>
      <div className="field">
        <label htmlFor="admin-venue">Venue</label>
        <input
          className="control"
          id="admin-venue"
          name="venue"
          required
          defaultValue={event?.venue}
          aria-invalid={failure?.field === 'venue'}
        />
      </div>
      <div className="field">
        <label htmlFor="admin-start">Starts at (local time)</label>
        <input
          className="control"
          id="admin-start"
          name="startsAt"
          type="datetime-local"
          step="1"
          required
          defaultValue={event ? localDateTime(event.startsAt) : undefined}
          aria-invalid={failure?.field === 'startsAt'}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="admin-price">Price per ticket ($)</label>
          <input
            className="control"
            id="admin-price"
            name="price"
            inputMode="decimal"
            required
            placeholder="0.00"
            defaultValue={
              event ? (event.priceCents / 100).toFixed(2) : undefined
            }
            aria-invalid={failure?.field === 'price'}
          />
        </div>
        <div className="field">
          <label htmlFor="admin-seats">Available seats</label>
          <input
            className="control"
            id="admin-seats"
            name="seats"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={event?.seatsAvailable}
            aria-invalid={failure?.field === 'seats'}
          />
        </div>
      </div>
      {(failure || serverError) && (
        <p className="feedback" role="alert">
          {failure?.message ?? serverError}
        </p>
      )}
      <button
        type="submit"
        className="btn btn-primary w-full"
        disabled={pending}
      >
        {pending ? 'Saving…' : event ? 'Save changes' : 'Create event'}
      </button>
    </form>
  );
}

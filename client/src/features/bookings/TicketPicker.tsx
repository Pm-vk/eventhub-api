import { useId, useState, type FormEvent } from 'react';
import { formatMoney } from '../events/format';

type Props = {
  seatsAvailable: number;
  priceCents: number;
  onConfirm: (tickets: number) => void;
  pending?: boolean;
  serverError?: string;
};

export function TicketPicker({
  seatsAvailable,
  priceCents,
  onConfirm,
  pending,
  serverError,
}: Props) {
  const id = useId();
  const [quantity, setQuantity] = useState('1');
  const [attempted, setAttempted] = useState(false);
  const count = Number(quantity);
  const valid =
    /^\d+$/.test(quantity) &&
    Number.isSafeInteger(count) &&
    count >= 1 &&
    count <= seatsAvailable;
  const invalid = attempted && !valid;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (valid && !pending) onConfirm(count);
  }

  return (
    <form className="grid gap-4" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor={id}>Tickets</label>
        <input
          className="control"
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={seatsAvailable}
          step={1}
          required
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          disabled={pending}
          aria-invalid={invalid}
          aria-describedby={`${id}-seats${invalid ? ` ${id}-error` : ''}`}
          data-dialog-focus
        />
        <p id={`${id}-seats`} className="text-xs text-muted">
          {seatsAvailable} {seatsAvailable === 1 ? 'seat' : 'seats'} available
        </p>
        {invalid && (
          <p id={`${id}-error`} className="feedback" role="alert">
            {seatsAvailable > 0
              ? `Enter a whole number from 1 to ${seatsAvailable}.`
              : 'This event is sold out.'}
          </p>
        )}
      </div>
      <div className="flex justify-between gap-3 border-t border-line pt-3 font-extrabold">
        <span>Total</span>
        <span aria-live="polite">
          {valid ? formatMoney(priceCents * count) : '—'}
        </span>
      </div>
      {serverError && (
        <p className="feedback" role="alert">
          {serverError}
        </p>
      )}
      <button
        className="btn btn-primary"
        type="submit"
        disabled={pending || seatsAvailable < 1}
      >
        {pending ? 'Booking…' : 'Confirm booking'}
      </button>
    </form>
  );
}

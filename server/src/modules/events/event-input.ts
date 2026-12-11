import { z } from 'zod';

const category = z.enum(['concert', 'conference', 'sports', 'theatre']);
const nonemptyText = z.string().trim().min(1);
const cents = z.int32().nonnegative();
const dateTime = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const eventInput = z.object({
  code: nonemptyText,
  name: nonemptyText,
  venue: nonemptyText,
  category,
  startsAt: dateTime,
  priceCents: cents,
  seatsAvailable: z.int32().nonnegative(),
});

export type EventDetails = z.output<typeof eventInput>;

export const eventId = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int32().positive());

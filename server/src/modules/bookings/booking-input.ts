import { z } from 'zod';

export const resourceId = z
  .string()
  .regex(/^[1-9]\d*$/, 'ID must be a positive integer')
  .transform(Number)
  .pipe(z.int32().positive());

export const bookingInput = z.object({
  tickets: z
    .int32({ error: 'tickets must be an integer within the supported range' })
    .positive({ error: 'tickets must be at least 1' }),
});

export const addSeatsInput = z.object({
  seats: z
    .int32({ error: 'seats must be an integer within the supported range' })
    .positive({ error: 'seats must be at least 1' }),
});

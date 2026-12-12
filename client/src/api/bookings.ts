import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './http';

export type Booking = {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPriceCents: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
};

export const bookingKeys = { mine: ['bookings', 'me'] as const };

export function bookEvent(eventId: number, tickets: number) {
  return apiRequest<Booking>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });
}

export type MyBooking = Booking & {
  event: { name: string; venue: string; startsAt: string };
  canCancel: boolean;
};

export function getMyBookings(signal?: AbortSignal) {
  return apiRequest<MyBooking[]>('/api/bookings/me', { signal });
}

export function myBookingsOptions() {
  return queryOptions({
    queryKey: bookingKeys.mine,
    queryFn: ({ signal }) => getMyBookings(signal),
  });
}

export function cancelBooking(id: number) {
  return apiRequest<Booking & { cancelledAt: string }>(
    `/api/bookings/${id}/cancel`,
    { method: 'POST' },
  );
}

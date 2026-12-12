import type { Category, Event } from './events';
import { apiRequest } from './http';

export type EventDetails = Omit<Event, 'id' | 'category'> & {
  category: Category;
};

export function createEvent(body: EventDetails) {
  return apiRequest<Event>('/api/events', { method: 'POST', body });
}

export function updateEvent(id: number, body: EventDetails) {
  return apiRequest<Event>(`/api/events/${id}`, { method: 'PUT', body });
}

export function deleteEvent(id: number) {
  return apiRequest<void>(`/api/events/${id}`, { method: 'DELETE' });
}

export function addSeats(id: number, seats: number) {
  return apiRequest<{ id: number; seatsAvailable: number }>(
    `/api/events/${id}/add-seats`,
    {
      method: 'POST',
      body: { seats },
    },
  );
}

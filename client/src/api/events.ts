import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './http';

export const categories = {
  concert: 'Concert',
  conference: 'Conference',
  sports: 'Sports',
  theatre: 'Theatre',
} as const;

export type Category = keyof typeof categories;
export type Event = {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
};

export const filterNames = [
  'name',
  'venue',
  'category',
  'from',
  'to',
  'minPrice',
  'maxPrice',
] as const;
export type EventFilters = Partial<
  Record<(typeof filterNames)[number], string>
>;
export type EventPage = {
  items: Event[];
  total: number;
  page: number;
  pageSize: number;
};

export const eventKeys = {
  all: ['events'] as const,
  list: (filters: EventFilters, page: number, pageSize: number) =>
    ['events', filters, page, pageSize] as const,
};

export function upcomingEvents(
  filters: EventFilters,
  page: number,
  pageSize = 9,
) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const entries = Object.entries(filters).filter(([, value]) => value);
  for (const [name, value] of entries) query.set(name, value);
  const endpoint = entries.length > 0 ? '/api/events/search' : '/api/events';

  return queryOptions({
    queryKey: eventKeys.list(filters, page, pageSize),
    queryFn: ({ signal }) =>
      apiRequest<EventPage>(`${endpoint}?${query}`, { signal }),
  });
}

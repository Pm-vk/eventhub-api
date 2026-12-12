import { Search, SlidersHorizontal } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  categories,
  filterNames,
  type EventFilters as Filters,
} from '../../api/events';
import { dollarsToCents } from './format';

export function EventFilters({
  filters,
  onApply,
}: {
  filters: Filters;
  onApply: (filters: Filters) => void;
}) {
  const [error, setError] = useState('');
  const advanced =
    filters.from || filters.to || filters.minPrice || filters.maxPrice;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: Filters = {};
    for (const name of filterNames) {
      const value = String(form.get(name) || '').trim();
      if (!value) continue;
      if (name === 'minPrice' || name === 'maxPrice') {
        const cents = dollarsToCents(value);
        if (cents === null) {
          setError(
            'Enter a nonnegative price in dollars with up to two decimals.',
          );
          return;
        }
        next[name] = String(cents);
      } else next[name] = value;
    }
    if (next.from && next.to && next.from > next.to)
      return setError('From date must be on or before To date.');
    if (
      next.minPrice &&
      next.maxPrice &&
      Number(next.minPrice) > Number(next.maxPrice)
    ) {
      return setError(
        'Minimum price must be less than or equal to maximum price.',
      );
    }
    setError('');
    onApply(next);
  }

  return (
    <form
      className="panel event-filters"
      onSubmit={submit}
      noValidate
      aria-label="Filter events"
    >
      <div className="filter-main">
        <div className="field">
          <label htmlFor="event-name">Event name</label>
          <input
            id="event-name"
            name="name"
            className="control"
            type="search"
            placeholder="Search event names"
            defaultValue={filters.name}
          />
        </div>
        <div className="field">
          <label htmlFor="event-venue">Venue</label>
          <input
            id="event-venue"
            name="venue"
            className="control"
            type="search"
            placeholder="Search venues"
            defaultValue={filters.venue}
          />
        </div>
        <div className="field">
          <label htmlFor="event-category">Category</label>
          <select
            id="event-category"
            name="category"
            className="control"
            defaultValue={filters.category || ''}
          >
            <option value="">All categories</option>
            {Object.entries(categories).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary">
          <Search size={17} aria-hidden="true" /> Search
        </button>
      </div>
      <details className="filter-details" open={advanced ? true : undefined}>
        <summary>
          <SlidersHorizontal size={16} aria-hidden="true" /> Date and price
          filters
        </summary>
        <div className="filter-extra">
          <div className="field">
            <label htmlFor="event-from">From date</label>
            <input
              id="event-from"
              name="from"
              className="control"
              type="date"
              defaultValue={filters.from}
            />
          </div>
          <div className="field">
            <label htmlFor="event-to">To date</label>
            <input
              id="event-to"
              name="to"
              className="control"
              type="date"
              defaultValue={filters.to}
            />
          </div>
          <div className="field">
            <label htmlFor="min-price">Min price ($)</label>
            <input
              id="min-price"
              name="minPrice"
              className="control"
              inputMode="decimal"
              placeholder="0.00"
              defaultValue={
                filters.minPrice ? Number(filters.minPrice) / 100 : ''
              }
            />
          </div>
          <div className="field">
            <label htmlFor="max-price">Max price ($)</label>
            <input
              id="max-price"
              name="maxPrice"
              className="control"
              inputMode="decimal"
              placeholder="Any price"
              defaultValue={
                filters.maxPrice ? Number(filters.maxPrice) / 100 : ''
              }
            />
          </div>
        </div>
      </details>
      {error && (
        <p className="feedback mt-3" role="alert">
          {error}
        </p>
      )}
      {Object.values(filters).some(Boolean) && (
        <button
          type="button"
          className="mt-3 text-sm font-extrabold text-accent-hover hover:underline"
          onClick={() => onApply({})}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}

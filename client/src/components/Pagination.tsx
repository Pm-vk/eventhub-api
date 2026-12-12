import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (next: number) => void;
}) {
  const last = Math.ceil(total / pageSize);
  if (page === 1 && last <= 1) return null;

  return (
    <nav
      className="mt-8 flex flex-wrap items-center justify-center gap-3"
      aria-label="Pagination"
    >
      <button
        className="btn btn-secondary"
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(Math.min(page - 1, Math.max(1, last)))}
      >
        <ChevronLeft size={17} aria-hidden="true" /> Previous
      </button>
      <span className="text-sm font-bold text-muted" aria-live="polite">
        Page {page} of {Math.max(1, last)}
      </span>
      <button
        className="btn btn-secondary"
        type="button"
        disabled={page >= last}
        onClick={() => onPage(page + 1)}
      >
        Next <ChevronRight size={17} aria-hidden="true" />
      </button>
    </nav>
  );
}

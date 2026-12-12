import { CircleAlert, Inbox, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function StatePanel({
  title,
  detail,
  kind = 'empty',
  children,
}: {
  title: string;
  detail?: string;
  kind?: 'empty' | 'loading' | 'error';
  children?: ReactNode;
}) {
  const Icon =
    kind === 'error' ? CircleAlert : kind === 'loading' ? LoaderCircle : Inbox;
  return (
    <div
      className="panel flex flex-col items-center gap-3 px-5 py-12 text-center sm:py-16"
      role={kind === 'error' ? 'alert' : 'status'}
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
        <Icon
          size={23}
          className={
            kind === 'loading' ? 'motion-safe:animate-spin' : undefined
          }
          aria-hidden="true"
        />
      </span>
      <h3 className="text-xl">{title}</h3>
      {detail && <p className="max-w-sm text-sm text-muted">{detail}</p>}
      {children}
    </div>
  );
}

import type { ReactNode } from 'react';

export function EmptyState({
  art,
  title,
  body,
  action,
}: {
  art: ReactNode;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center" role="status">
      <div className="mb-4 w-32">{art}</div>
      <p className="font-display text-xl font-medium text-ink">{title}</p>
      {body && <p className="mt-2 max-w-sm text-[15px] text-ink-2">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

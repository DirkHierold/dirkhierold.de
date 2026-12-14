import type { ReactNode } from 'react';

type Stat = { label: string; value: ReactNode };

/** A row of small label/value pairs shown on repertoire and chapter cards. */
export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid auto-cols-fr grid-flow-col gap-2">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-col gap-0.5 rounded-lg bg-muted px-3 py-2">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

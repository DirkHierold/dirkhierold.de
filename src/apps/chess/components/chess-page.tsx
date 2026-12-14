import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app-header';

type ChessPageProps = {
  title: string;
  back?: string | (() => void);
  children: ReactNode;
};

/** Scrolling page layout of the chess app: sticky shared header, centred content column. */
export function ChessPage({ title, back, children }: ChessPageProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="sticky top-0 z-10 bg-background pt-safe-top">
        <AppHeader title={title} back={back} />
      </div>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-2 pb-safe-bottom">{children}</main>
    </div>
  );
}

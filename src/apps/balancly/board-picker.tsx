import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { BOARDS, type Board } from '@/apps/balancly/levels';
import { t } from '@/apps/balancly/lib/i18n';
import type { GameScreen } from '@/components/game-overlay';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const TONES = { primary: 'text-primary', success: 'text-success', destructive: 'text-destructive' } as const;

/**
 * The labyrinth's own start screen, a carousel of its boards: heading above the playing field, which shows
 * the chosen board, arrows on the field and stats plus start button below it. Won and lost runs show their
 * result above the board's name, so the next run can start on any board.
 */
export function BoardHeading({ board, screen, children }: { board: Board; screen: GameScreen; children: ReactNode }) {
  const { icon: Icon } = screen;
  return (
    <div className="mx-auto flex w-full max-w-md shrink-0 flex-col gap-3 px-4 pt-3">
      {children}
      <div className="flex flex-col items-center gap-1 text-center">
        {screen.tone === 'primary' ? (
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {t('boardOf', { n: BOARDS.indexOf(board) + 1, count: BOARDS.length })}
          </span>
        ) : (
          <span className={cn('flex items-center gap-1.5 text-sm font-semibold', TONES[screen.tone])}>
            <Icon className="size-4" aria-hidden="true" />
            {screen.title}
          </span>
        )}
        <h2 className="text-2xl font-bold">{t(board)}</h2>
        <p className="text-sm text-muted-foreground">{screen.description}</p>
      </div>
    </div>
  );
}

/** Previous and next board, at the sides of the playing field. */
export function BoardArrows({ board, onChange }: { board: Board; onChange: (board: Board) => void }) {
  const index = BOARDS.indexOf(board);
  const step = (by: number) => {
    const next = BOARDS[index + by];
    if (next) onChange(next);
  };
  return (
    <>
      <Button
        variant="outline"
        size="icon-lg"
        className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full"
        onClick={() => step(-1)}
        disabled={index === 0}
        aria-label={t('previousBoard')}
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="outline"
        size="icon-lg"
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full"
        onClick={() => step(1)}
        disabled={index === BOARDS.length - 1}
        aria-label={t('nextBoard')}
      >
        <ChevronRight />
      </Button>
    </>
  );
}

type BoardFooterProps = {
  board: Board;
  holes: number;
  today: string;
  best: string;
  screen: GameScreen;
  onStart: () => void;
  /** Extra content above the start button, e.g. <TiltControlHints />. */
  children?: ReactNode;
};

/** Which board of how many, its holes and best times, and the start button. */
export function BoardFooter({ board, holes, today, best, screen, onStart, children }: BoardFooterProps) {
  const { actionIcon: ActionIcon } = screen;
  const stats = [
    [holes, t('holes')],
    [today, t('today')],
    [best, t('bestTime')],
  ] as const;
  return (
    <div className="mx-auto flex w-full max-w-md shrink-0 flex-col gap-3 px-4 pt-2 pb-safe-bottom">
      <div className="flex justify-center gap-2" aria-hidden="true">
        {BOARDS.map((value) => (
          <span key={value} className={cn('h-2 rounded-full transition-all', value === board ? 'w-5 bg-primary' : 'w-2 bg-muted-foreground/30')} />
        ))}
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {stats.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse items-center rounded-lg bg-muted px-2 py-1.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {children}
      <Button size="lg" className="w-full" onClick={onStart} autoFocus>
        <ActionIcon data-icon="inline-start" />
        {screen.tone === 'primary' ? t('playBoard', { name: t(board) }) : screen.action}
      </Button>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Skull, Star, Trophy } from 'lucide-react';

import { Game, type GameStatus, type Scores } from '@/apps/balancly/game';
import { VIEWS, type View } from '@/apps/balancly/camera';
import { MODES, type Mode } from '@/apps/balancly/levels';
import { t } from '@/apps/balancly/lib/i18n';
import { meta } from '@/apps/balancly/meta';
import { AppHeader } from '@/components/app-header';
import { GameOverlay, TiltControlHints, type GameScreen } from '@/components/game-overlay';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { GameStat, GameStats } from '@/game/game-view';
import { useDocumentMeta } from '@/hooks/use-document-meta';
import { storageKey } from '@/lib/storage';

const MODE_KEY = storageKey('balancly', 'mode');
const VIEW_KEY = storageKey('balancly', 'view');

function stored<T extends string>(key: string, values: readonly T[]): T {
  const value = localStorage.getItem(key);
  return values.find((candidate) => candidate === value) ?? values[0];
}

function screenFor(status: Exclude<GameStatus, 'playing'>, mode: Mode, score: number): GameScreen {
  switch (status) {
    case 'ready':
      return {
        icon: Play,
        tone: 'primary',
        title: meta.title,
        description: mode === 'arena' ? t('readyArena') : t('readyParcours'),
        action: t('start'),
        actionIcon: Play,
      };
    case 'won':
      return { icon: Trophy, tone: 'success', title: t('wonTitle'), description: t('wonText'), action: t('playAgain'), actionIcon: RotateCcw };
    case 'lost':
      return {
        icon: Skull,
        tone: 'destructive',
        title: t('overTitle'),
        description: mode === 'parcours' ? t('fellText') : score === 1 ? t('overOne') : t('overMany', { n: score }),
        action: t('playAgain'),
        actionIcon: RotateCcw,
      };
  }
}

export default function BalanclyApp() {
  useDocumentMeta({ title: meta.title });
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [scores, setScores] = useState<Scores>({ score: 0, best: 0 });
  const [mode, setMode] = useState<Mode>(() => stored(MODE_KEY, MODES));
  const [view, setView] = useState<View>(() => stored(VIEW_KEY, VIEWS));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const game = new Game(container, mode, view, { onStatus: setStatus, onScores: setScores });
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
    // The game is created once; mode and view changes go through the handlers below.
  }, []);

  const changeMode = (value: string) => {
    const next = MODES.find((candidate) => candidate === value);
    if (!next) return;
    setMode(next);
    localStorage.setItem(MODE_KEY, next);
    gameRef.current?.setMode(next);
  };

  const toggleView = () => {
    const next = view === '2d' ? '3d' : '2d';
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
    gameRef.current?.setView(next);
  };

  const start = () => void gameRef.current?.start();
  const playing = status === 'playing';

  return (
    <div className="game-surface pt-safe-top">
      <AppHeader
        title={meta.title}
        center={
          mode === 'arena' && (
            <GameStats>
              <GameStat icon={Star} label={t('score', { n: scores.score })}>{scores.score}</GameStat>
              <GameStat icon={Trophy} label={t('best', { n: scores.best })}>{scores.best}</GameStat>
            </GameStats>
          )
        }
        end={
          <>
            <Button variant="outline" size="icon" className="font-semibold" onClick={toggleView} aria-label={view === '2d' ? t('view3d') : t('view2d')}>
              {view === '2d' ? '3D' : '2D'}
            </Button>
            {/* The arena's scores leave no room for it on a phone; there a run ends quickly anyway. */}
            {playing && mode === 'parcours' && (
              <Button variant="outline" size="icon" onClick={start} aria-label={t('restart')}>
                <RotateCcw />
              </Button>
            )}
          </>
        }
      />
      <main className="relative min-h-0 flex-1">
        <div ref={containerRef} className="absolute inset-0" />
        {!playing && (
          <GameOverlay screen={screenFor(status, mode, scores.score)} onAction={start}>
            <div className="flex flex-col gap-4">
              <ToggleGroup type="single" variant="outline" value={mode} onValueChange={changeMode} aria-label={t('mode')} className="w-full">
                {MODES.map((value) => (
                  <ToggleGroupItem key={value} value={value} className="flex-1">
                    {t(value)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {status === 'ready' && <TiltControlHints />}
            </div>
          </GameOverlay>
        )}
      </main>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Flag, Play, RotateCcw, Skull, Star, Trophy } from 'lucide-react';

import { Game, type GameStatus, type Scores } from '@/apps/balancly/game';
import { VIEWS, type View } from '@/apps/balancly/camera';
import { ARENA, MODES, PARCOURS, type Level, type Mode } from '@/apps/balancly/levels';
import { t } from '@/apps/balancly/lib/i18n';
import { meta } from '@/apps/balancly/meta';
import { AppHeader } from '@/components/app-header';
import { GameOverlay, TiltControlHints, type GameScreen } from '@/components/game-overlay';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { GameStat, GameStats, MusicButton } from '@/game/game-view';
import { useGameMusic } from '@/game/music';
import { useDocumentMeta } from '@/hooks/use-document-meta';
import { storageKey } from '@/lib/storage';

const MODE_KEY = storageKey('balancly', 'mode');
const VIEW_KEY = storageKey('balancly', 'view');
/** The chosen parcours (index) and how many are unlocked: one more with every parcours finished. */
const STAGE_KEY = storageKey('balancly', 'stage');
const UNLOCKED_KEY = storageKey('balancly', 'unlocked');

function stored<T extends string>(key: string, values: readonly T[]): T {
  const value = localStorage.getItem(key);
  return values.find((candidate) => candidate === value) ?? values[0];
}

/** A whole number from localStorage, kept between `min` and `max`. */
function storedCount(key: string, min: number, max: number): number {
  const value = parseInt(localStorage.getItem(key) ?? '', 10);
  return Number.isNaN(value) ? min : Math.min(max, Math.max(min, value));
}

const levelFor = (mode: Mode, stage: number): Level => (mode === 'arena' ? ARENA : (PARCOURS[stage] ?? PARCOURS[0]));
const hasNext = (stage: number) => stage + 1 < PARCOURS.length;

function screenFor(status: Exclude<GameStatus, 'playing'>, mode: Mode, stage: number, score: number): GameScreen {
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
      return hasNext(stage)
        ? { icon: Trophy, tone: 'success', title: t('levelWon', { n: stage + 1 }), description: t('levelWonText'), action: t('nextLevel'), actionIcon: ArrowRight }
        : { icon: Trophy, tone: 'success', title: t('allWonTitle'), description: t('allWonText'), action: t('playAgain'), actionIcon: RotateCcw };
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
  const [unlocked, setUnlocked] = useState(() => storedCount(UNLOCKED_KEY, 1, PARCOURS.length));
  const [stage, setStage] = useState(() => storedCount(STAGE_KEY, 0, unlocked - 1));
  const music = useGameMusic();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const game = new Game(container, levelFor(mode, stage), view, { onStatus: setStatus, onScores: setScores });
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
    // The game is created once; mode, level and view changes go through the handlers below.
  }, []);

  // A finished parcours unlocks the next one.
  useEffect(() => {
    if (status !== 'won' || mode !== 'parcours' || stage + 1 < unlocked || !hasNext(stage)) return;
    setUnlocked(stage + 2);
    localStorage.setItem(UNLOCKED_KEY, String(stage + 2));
  }, [status, mode, stage, unlocked]);

  const changeMode = (value: string) => {
    const next = MODES.find((candidate) => candidate === value);
    if (!next) return;
    setMode(next);
    localStorage.setItem(MODE_KEY, next);
    gameRef.current?.setLevel(levelFor(next, stage));
  };

  const changeStage = (next: number) => {
    setStage(next);
    localStorage.setItem(STAGE_KEY, String(next));
    gameRef.current?.setLevel(levelFor(mode, next));
  };

  const toggleView = () => {
    const next = view === '2d' ? '3d' : '2d';
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
    gameRef.current?.setView(next);
  };

  const start = () => {
    music.play();
    // After a finished parcours the card leads straight into the next one.
    if (status === 'won' && mode === 'parcours' && hasNext(stage)) changeStage(stage + 1);
    void gameRef.current?.start();
  };
  const playing = status === 'playing';

  return (
    <div className="game-surface pt-safe-top">
      <AppHeader
        title={meta.title}
        center={
          <GameStats>
            {mode === 'arena' ? (
              <>
                <GameStat icon={Star} label={t('score', { n: scores.score })}>{scores.score}</GameStat>
                <GameStat icon={Trophy} label={t('best', { n: scores.best })}>{scores.best}</GameStat>
              </>
            ) : (
              <GameStat icon={Flag} label={t('level', { n: stage + 1, max: PARCOURS.length })}>
                {stage + 1}/{PARCOURS.length}
              </GameStat>
            )}
          </GameStats>
        }
        end={
          <>
            <MusicButton {...music} />
            <Button variant="outline" size="icon" className="font-semibold" onClick={toggleView} aria-label={view === '2d' ? t('view3d') : t('view2d')}>
              {view === '2d' ? '3D' : '2D'}
            </Button>
          </>
        }
      />
      <main className="relative min-h-0 flex-1">
        <div ref={containerRef} className="absolute inset-0" />
        {!playing && (
          <GameOverlay screen={screenFor(status, mode, stage, scores.score)} onAction={start}>
            <div className="flex flex-col gap-4">
              <ToggleGroup type="single" variant="outline" value={mode} onValueChange={changeMode} aria-label={t('mode')} className="w-full">
                {MODES.map((value) => (
                  <ToggleGroupItem key={value} value={value} className="flex-1">
                    {t(value)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {mode === 'parcours' && (
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={String(stage)}
                  onValueChange={(value) => value && changeStage(Number(value))}
                  aria-label={t('levelPicker')}
                  className="w-full"
                >
                  {PARCOURS.map((_, index) => (
                    <ToggleGroupItem
                      key={index}
                      value={String(index)}
                      disabled={index >= unlocked}
                      aria-label={t('level', { n: index + 1, max: PARCOURS.length })}
                      className="flex-1 tabular-nums"
                    >
                      {index + 1}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              )}
              {status === 'ready' && <TiltControlHints />}
            </div>
          </GameOverlay>
        )}
      </main>
    </div>
  );
}

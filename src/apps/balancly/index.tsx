import { useEffect, useRef, useState } from 'react';
import { CalendarCheck, Play, RotateCcw, Skull, Star, Timer, Trophy } from 'lucide-react';

import { Game, type GameStatus, type Scores } from '@/apps/balancly/game';
import { VIEWS, type View } from '@/apps/balancly/camera';
import { ARENA, MODES, PARCOURS, type Level, type Mode } from '@/apps/balancly/levels';
import { formatTime } from '@/apps/balancly/lib/time';
import { t } from '@/apps/balancly/lib/i18n';
import { meta } from '@/apps/balancly/meta';
import { AppHeader } from '@/components/app-header';
import { GameOverlay, TiltControlHints, type GameScreen } from '@/components/game-overlay';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { GameStat, GameStats, MusicButton } from '@/game/game-view';
import { useGameMusic } from '@/game/music';
import { BestResult, type Bests } from '@/game/records';
import { useDocumentMeta } from '@/hooks/use-document-meta';
import { storageKey } from '@/lib/storage';

const MODE_KEY = storageKey('balancly', 'mode');
const VIEW_KEY = storageKey('balancly', 'view');
/** The fastest runs through the parcours, of today and of all time. */
const bestTime = new BestResult('balancly', 'time', 'lower');

function stored<T extends string>(key: string, values: readonly T[]): T {
  const value = localStorage.getItem(key);
  return values.find((candidate) => candidate === value) ?? values[0];
}

const levelFor = (mode: Mode): Level => (mode === 'arena' ? ARENA : PARCOURS);
const timeOrDash = (seconds: number | null) => (seconds === null ? '–' : formatTime(seconds));

/** The parcours run that just ended: its time and whether it beat the all-time best. */
type Finish = { time: number; record: boolean };

function screenFor(status: Exclude<GameStatus, 'playing'>, mode: Mode, score: number, finish: Finish): GameScreen {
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
      return {
        icon: Trophy,
        tone: 'success',
        title: finish.record ? t('recordTitle') : t('wonTitle'),
        description: t(finish.record ? 'recordText' : 'wonText', { time: formatTime(finish.time) }),
        action: t('playAgain'),
        actionIcon: RotateCcw,
      };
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
  const [time, setTime] = useState(0);
  const [bests, setBests] = useState<Bests>(() => bestTime.bests);
  const [finish, setFinish] = useState<Finish>({ time: 0, record: false });
  const timeRef = useRef(0);
  const music = useGameMusic();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onTime = (seconds: number) => {
      timeRef.current = seconds;
      setTime(seconds);
    };
    // Only the parcours can be won: its time counts for the bests.
    const onStatus = (next: GameStatus) => {
      if (next === 'won') {
        const record = bestTime.beats(timeRef.current, bestTime.bests.ever);
        setBests(bestTime.submit(timeRef.current));
        setFinish({ time: timeRef.current, record });
      }
      setStatus(next);
    };
    const game = new Game(container, levelFor(mode), view, { onStatus, onScores: setScores, onTime });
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
    gameRef.current?.setLevel(levelFor(next));
  };

  const toggleView = () => {
    const next = view === '2d' ? '3d' : '2d';
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
    gameRef.current?.setView(next);
  };

  const start = () => {
    music.play();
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
              <>
                <GameStat icon={Timer} label={t('time', { time: formatTime(time) })}>{formatTime(time)}</GameStat>
                {/* Today's and the all-time best, stacked: the header has room for them even on small phones. */}
                <div className="flex flex-col">
                  <GameStat icon={CalendarCheck} label={t('todayBest', { time: timeOrDash(bests.today) })} compact>
                    {timeOrDash(bests.today)}
                  </GameStat>
                  <GameStat icon={Trophy} label={t('everBest', { time: timeOrDash(bests.ever) })} compact>
                    {timeOrDash(bests.ever)}
                  </GameStat>
                </div>
              </>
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
          <GameOverlay screen={screenFor(status, mode, scores.score, finish)} onAction={start}>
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

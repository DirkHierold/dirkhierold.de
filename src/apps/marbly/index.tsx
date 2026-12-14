import { useEffect, useRef, useState } from 'react';
import { Keyboard, Play, RotateCcw, Smartphone, Trophy } from 'lucide-react';

import { Game, type GameStatus } from './Game';
import { AppHeader } from '@/components/app-header';
import { GameOverlay, TiltControlHints, type GameScreen } from '@/components/game-overlay';
import { useTheme } from '@/components/theme-provider';
import { useDocumentMeta } from '@/hooks/use-document-meta';
import { Button } from '@/components/ui/button';

const SCREENS: Record<Exclude<GameStatus, 'playing'>, GameScreen> = {
  ready: {
    icon: Play,
    tone: 'primary',
    title: 'Marbly',
    description: 'Roll die Murmel über die Rampe in den Zielring. Fällst du runter, ist das Spiel vorbei.',
    action: 'Spiel starten',
    actionIcon: Play,
  },
  won: {
    icon: Trophy,
    tone: 'success',
    title: 'Geschafft!',
    description: 'Du hast das Ziel erreicht.',
    action: 'Nochmal spielen',
    actionIcon: RotateCcw,
  },
  lost: {
    icon: RotateCcw,
    tone: 'destructive',
    title: 'Game Over',
    description: 'Die Murmel ist von der Plattform gefallen.',
    action: 'Nochmal versuchen',
    actionIcon: RotateCcw,
  },
};

export default function MarblyApp() {
  useDocumentMeta({ title: 'Marbly' });
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [usingGyro, setUsingGyro] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const game = new Game(container, theme, setStatus);
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
    // The game is created once; theme changes are applied by the effect below.
  }, []);

  useEffect(() => {
    gameRef.current?.setTheme(theme);
  }, [theme]);

  const start = async () => {
    const game = gameRef.current;
    if (!game) return;
    await game.start();
    // The first orientation event can arrive a moment after permission is granted.
    window.setTimeout(() => setUsingGyro(game.isUsingGyroscope()), 300);
  };

  const playing = status === 'playing';

  return (
    <div className="game-surface pt-safe-top">
      <AppHeader
        title="Marbly"
        center={playing && <ControlBadge usingGyro={usingGyro} />}
        end={
          playing && (
            <Button variant="outline" size="icon" onClick={start} aria-label="Neu starten">
              <RotateCcw />
            </Button>
          )
        }
      />
      <main className="relative min-h-0 flex-1">
        <div ref={containerRef} className="absolute inset-0" />
        {!playing && (
          <GameOverlay screen={SCREENS[status]} onAction={start}>
            {status === 'ready' && <TiltControlHints />}
          </GameOverlay>
        )}
      </main>
    </div>
  );
}

function ControlBadge({ usingGyro }: { usingGyro: boolean }) {
  const Icon = usingGyro ? Smartphone : Keyboard;
  return (
    <span className="flex h-9 items-center gap-1 text-xs font-semibold text-muted-foreground">
      <Icon className="size-4" aria-hidden="true" />
      {usingGyro ? 'Neigen' : 'WASD'}
    </span>
  );
}

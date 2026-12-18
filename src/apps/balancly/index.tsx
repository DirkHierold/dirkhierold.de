import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Skull, Trophy } from 'lucide-react';

import { Game, type Scores } from './game';
import { AppHeader } from '@/components/app-header';
import { GameOverlay, TiltControlHints, type GameScreen } from '@/components/game-overlay';
import { useDocumentMeta } from '@/hooks/use-document-meta';
import { t } from '@/apps/balancly/lib/i18n';

type Status = 'ready' | 'playing' | 'over';

const READY: GameScreen = {
  icon: Play,
  tone: 'primary',
  title: 'Balancly',
  description: t('readyText'),
  action: t('start'),
  actionIcon: Play,
};

function gameOverScreen(score: number): GameScreen {
  return {
    icon: Skull,
    tone: 'destructive',
    title: t('overTitle'),
    description: score === 1 ? t('overOne') : t('overMany', { n: score }),
    action: t('newGame'),
    actionIcon: RotateCcw,
  };
}

export default function BalanclyApp() {
  useDocumentMeta({ title: 'Balancly' });
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [status, setStatus] = useState<Status>('ready');
  const [scores, setScores] = useState<Scores>({ score: 0, highscore: 0 });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const game = new Game(canvas, container, {
      onScores: setScores,
      onGameOver: () => setStatus('over'),
    });
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, []);

  const start = async () => {
    await gameRef.current?.start();
    setStatus('playing');
  };

  const restart = () => {
    gameRef.current?.restart();
    setStatus('playing');
  };

  return (
    <div className="game-surface pt-safe-top">
      <AppHeader
        title="Balancly"
        center={
          <span className="flex items-center gap-1.5 text-sm font-medium tabular-nums" aria-label={t('highscore', { n: scores.highscore })}>
            <Trophy className="size-4 text-muted-foreground" />
            {scores.highscore}
          </span>
        }
      />
      <main ref={containerRef} className="relative flex min-h-0 flex-1 items-center justify-center">
        <canvas ref={canvasRef} className="block rounded-md border-2 border-border" />
        {status === 'ready' && (
          <GameOverlay screen={READY} onAction={start}>
            <TiltControlHints />
          </GameOverlay>
        )}
        {status === 'over' && <GameOverlay screen={gameOverScreen(scores.score)} onAction={restart} />}
      </main>
    </div>
  );
}

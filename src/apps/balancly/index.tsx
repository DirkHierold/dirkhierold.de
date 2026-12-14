import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Skull } from 'lucide-react';

import { Game, type Scores } from './game';
import { AppHeader } from '@/components/app-header';
import { GameOverlay, TiltControlHints, type GameScreen } from '@/components/game-overlay';
import { useDocumentMeta } from '@/hooks/use-document-meta';

type Status = 'ready' | 'playing' | 'over';

const READY: GameScreen = {
  icon: Play,
  tone: 'primary',
  title: 'Balancly',
  description: 'Sammle die gelben Kugeln. Jede bringt einen neuen roten Gegner – berührst du einen, ist das Spiel vorbei.',
  action: 'Spiel starten',
  actionIcon: Play,
};

function gameOverScreen(score: number): GameScreen {
  return {
    icon: Skull,
    tone: 'destructive',
    title: 'Game Over',
    description: `Du hast ${score} ${score === 1 ? 'Kugel' : 'Kugeln'} gesammelt.`,
    action: 'Neues Spiel',
    actionIcon: RotateCcw,
  };
}

export default function BalanclyApp() {
  useDocumentMeta({ title: 'Balancly' });
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [status, setStatus] = useState<Status>('ready');
  const [scores, setScores] = useState<Scores>({ score: 0, highscore: 0, alltime: 0 });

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
      <AppHeader title="Balancly" />
      <main ref={containerRef} className="relative flex min-h-0 flex-1 items-center justify-center">
        <canvas ref={canvasRef} className="block rounded-md border-2 border-border" />
        <ScoreBoard scores={scores} />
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

function ScoreBoard({ scores }: { scores: Scores }) {
  return (
    <div className="pointer-events-none absolute bottom-[max(env(safe-area-inset-bottom),1.5rem)] left-1/2 flex -translate-x-1/2 gap-4 rounded-lg whitespace-nowrap bg-background/80 px-4 py-2 text-sm font-medium tabular-nums backdrop-blur-sm">
      <span>Punkte: {scores.score}</span>
      <span>Rekord: {scores.highscore}</span>
      <span className="text-muted-foreground">Gesamt: {scores.alltime}</span>
    </div>
  );
}

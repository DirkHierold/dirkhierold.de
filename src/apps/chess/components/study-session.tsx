import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { Navigate, useNavigate, useParams } from 'react-router';

import { paths } from '@/apps/chess/lib/paths';
import { calculateSM2, getNextReviewDate } from '@/apps/chess/lib/sm2';
import { getRepertoire, updateFlashcard, updateRepertoireStats } from '@/apps/chess/lib/storage';
import type { Arrow, Flashcard, Move, Square } from '@/apps/chess/types';
import { AppHeader } from '@/components/app-header';
import { cn } from '@/lib/utils';
import { t } from '@/apps/chess/lib/i18n';

type MoveAnnotations = Pick<Move, 'comment' | 'highlightedSquares' | 'arrows'>;
type PlayedMove = { san: string; color: 'w' | 'b'; moveNumber: number };
type BoardArrow = { startSquare: string; endSquare: string; color: string };

const AUTO_PLAY_START_DELAY = 500;
const AUTO_PLAY_MOVE_DELAY = 1000;
const OPPONENT_REPLY_DELAY = 800;
const PLAYED_MOVES_KEPT = 12;
const COMPLETE_MOVES_SHOWN = 5;

const COLORS: Record<Square['color'], string> = {
  Y: 'rgb(255, 255, 0)',
  R: 'rgb(255, 0, 0)',
  G: 'rgb(0, 255, 0)',
  B: 'rgb(0, 0, 255)',
};

const annotationsOf = (move: Move): MoveAnnotations => ({
  comment: move.comment,
  highlightedSquares: move.highlightedSquares,
  arrows: move.arrows,
});

/** Validates the route and hands a loaded chapter to the board. */
export function StudySession() {
  const { repertoireId, chapterId } = useParams<{ repertoireId: string; chapterId: string }>();
  if (!repertoireId || !chapterId) return <Navigate to={paths.home} replace />;
  const repertoire = getRepertoire(repertoireId);
  if (!repertoire) return <Navigate to={paths.home} replace />;
  const card = repertoire.flashcards.find((flashcard) => flashcard.id === chapterId);
  if (!card) return <Navigate to={paths.repertoire(repertoireId)} replace />;
  return <StudyBoard key={card.id} repertoireId={repertoireId} card={card} />;
}

function StudyBoard({ repertoireId, card }: { repertoireId: string; card: Flashcard }) {
  const navigate = useNavigate();
  const [chess] = useState(() => new Chess(card.startFen));
  const [boardPosition, setBoardPosition] = useState(card.startFen);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastWhiteMove, setLastWhiteMove] = useState<MoveAnnotations | null>(null);
  const [lastBlackMove, setLastBlackMove] = useState<MoveAnnotations | null>(null);
  const [playedMoves, setPlayedMoves] = useState<PlayedMove[]>([]);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  // Session bookkeeping that is saved at the end, not rendered: refs always hold the latest values.
  const mistakes = useRef(new Set(card.mistakeIndices ?? []));
  const sessionCorrect = useRef(0);
  const sessionIncorrect = useRef(0);

  // Pending timers die with the component, so leaving mid-line never plays moves on an unmounted board.
  const timers = useRef(new Set<number>());
  const disposed = useRef(false);
  const later = useCallback((callback: () => void, delay: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      if (!disposed.current) callback();
    }, delay);
    timers.current.add(id);
  }, []);
  const wait = useCallback((delay: number) => new Promise<void>((resolve) => later(resolve, delay)), [later]);

  useEffect(() => {
    disposed.current = false;
    const pending = timers.current;
    return () => {
      disposed.current = true;
      for (const id of pending) window.clearTimeout(id);
      pending.clear();
    };
  }, []);

  const addPlayed = (moves: PlayedMove[]) => setPlayedMoves((prev) => [...prev, ...moves].slice(-PLAYED_MOVES_KEPT));

  // Replay the line up to (not including) the first white move that had a mistake last time.
  useEffect(() => {
    const firstMistake = [...mistakes.current].sort((a, b) => a - b).find((index) => index < card.moves.length);
    if (firstMistake === undefined) return;

    const autoPlay = async () => {
      await wait(AUTO_PLAY_START_DELAY);
      setIsAutoPlaying(true);
      for (let index = 0; index < firstMistake; index++) {
        const move = card.moves[index];
        try {
          chess.move(move.san);
        } catch (error) {
          console.error('Failed to auto-play move:', error);
          break;
        }
        addPlayed([{ san: move.san, color: move.color, moveNumber: Math.floor(index / 2) + 1 }]);
        if (move.color === 'w') {
          setLastWhiteMove(annotationsOf(move));
          setLastBlackMove(null);
        } else {
          setLastBlackMove(annotationsOf(move));
        }
        setBoardPosition(chess.fen());
        setCurrentMoveIndex(index + 1);
        await wait(AUTO_PLAY_MOVE_DELAY);
      }
      setIsAutoPlaying(false);
    };
    void autoPlay();
  }, [card, chess, wait]);

  // The next move the user has to find (always a White move).
  const expected = useMemo(() => {
    for (let index = currentMoveIndex; index < card.moves.length; index++) {
      if (card.moves[index].color === 'w') return { move: card.moves[index], index };
    }
    return null;
  }, [card, currentMoveIndex]);

  // Full move number in chess notation (1 full move = White + Black).
  const currentFullMove = useMemo(() => {
    let whiteMoves = 0;
    for (let index = 0; index <= currentMoveIndex && index < card.moves.length; index++) {
      if (card.moves[index].color === 'w') whiteMoves++;
    }
    return whiteMoves;
  }, [card, currentMoveIndex]);

  // Only complete moves (with a White move) are shown; older ones drop off entirely.
  const formattedPlayedMoves = useMemo(() => {
    const groups = new Map<number, { white?: string; blacks: string[] }>();
    for (const move of playedMoves) {
      const group = groups.get(move.moveNumber) ?? { blacks: [] };
      if (move.color === 'w') group.white = move.san;
      else group.blacks.push(move.san);
      groups.set(move.moveNumber, group);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a - b)
      .filter(([, group]) => group.white)
      .map(([number, group]) => `${number}. ${group.white}${group.blacks.length ? ` ${group.blacks.join(' ')}` : ''}`)
      .slice(-COMPLETE_MOVES_SHOWN)
      .join(' ');
  }, [playedMoves]);

  const annotations = useMemo(() => {
    const squares: Record<string, CSSProperties> = {};
    const arrows: BoardArrow[] = [];

    // Hints after a wrong move: first the source square, from the second error also the arrow.
    if (expected && showFeedback && errorCount > 0) {
      try {
        const hint = new Chess(chess.fen()).move(expected.move.san);
        squares[hint.from] = { backgroundColor: 'rgba(255, 0, 0, 0.5)' };
        if (errorCount >= 2) arrows.push({ startSquare: hint.from, endSquare: hint.to, color: 'rgb(0, 200, 0)' });
      } catch {
        // No hint if the expected move cannot be played here.
      }
    }

    // PGN annotations of the last White and Black move; Black's win on overlap.
    for (const annotation of [lastWhiteMove, lastBlackMove]) {
      for (const square of annotation?.highlightedSquares ?? []) {
        squares[square.square] = { backgroundColor: COLORS[square.color] };
      }
      for (const arrow of annotation?.arrows ?? ([] as Arrow[])) {
        arrows.push({ startSquare: arrow.from, endSquare: arrow.to, color: COLORS[arrow.color] });
      }
    }
    return { squares, arrows };
    // boardPosition: hints depend on the position held by the mutable chess instance.
  }, [expected, showFeedback, errorCount, lastWhiteMove, lastBlackMove, chess, boardPosition]);

  const completeSession = (success: boolean, updateCard: boolean) => {
    const mistakeIndices = [...mistakes.current];
    if (updateCard) {
      const sm2 = calculateSM2(success ? 1 : 0, card.easinessFactor, card.interval, card.repetitions);
      updateFlashcard(repertoireId, {
        ...card,
        easinessFactor: sm2.easinessFactor,
        interval: sm2.interval,
        repetitions: sm2.repetitions,
        nextReviewDate: getNextReviewDate(sm2.interval),
        lastReviewed: Date.now(),
        mistakeIndices,
      });
    } else {
      // Leaving early keeps the schedule but remembers the mistakes.
      updateFlashcard(repertoireId, { ...card, mistakeIndices });
    }
    updateRepertoireStats(repertoireId, sessionCorrect.current, sessionIncorrect.current, sessionIncorrect.current > 0);
    navigate(paths.repertoire(repertoireId));
  };

  const playOpponentMoves = (fromIndex: number, moveNumber: number) => {
    let nextIndex = fromIndex + 1;
    const blackMoves: PlayedMove[] = [];
    let lastBlack: Move | null = null;
    while (nextIndex < card.moves.length && card.moves[nextIndex].color === 'b') {
      const move = card.moves[nextIndex];
      try {
        chess.move(move.san);
      } catch (error) {
        console.error('Failed to play opponent move:', error);
        break;
      }
      blackMoves.push({ san: move.san, color: 'b', moveNumber });
      lastBlack = move;
      nextIndex++;
    }
    if (blackMoves.length > 0) addPlayed(blackMoves);
    if (lastBlack) setLastBlackMove(annotationsOf(lastBlack));
    setBoardPosition(chess.fen());
    setCurrentMoveIndex(nextIndex);
    setShowFeedback(false);

    if (nextIndex >= card.moves.length) {
      // Line complete: a session without errors clears all remembered mistakes.
      if (sessionIncorrect.current === 0) mistakes.current.clear();
      completeSession(true, true);
    }
  };

  const handleCorrectMove = () => {
    if (!expected) return;
    setBoardPosition(chess.fen());
    setShowFeedback(true);
    sessionCorrect.current++;
    // Only a move found without hints leaves the mistake list.
    if (errorCount === 0) mistakes.current.delete(expected.index);
    setErrorCount(0);
    addPlayed([{ san: expected.move.san, color: 'w', moveNumber: currentFullMove }]);
    setLastWhiteMove(annotationsOf(expected.move));
    setLastBlackMove(null);
    const { index } = expected;
    const moveNumber = currentFullMove;
    later(() => playOpponentMoves(index, moveNumber), OPPONENT_REPLY_DELAY);
  };

  const handleIncorrectMove = () => {
    setErrorCount((count) => count + 1);
    setShowFeedback(true);
    sessionIncorrect.current++;
    if (expected) mistakes.current.add(expected.index);
  };

  const handleSquareClick = ({ square }: { square: string }) => {
    if (!expected || isAutoPlaying) return;
    const piece = chess.board().flat().find((entry) => entry?.square === square);
    const hasWhitePiece = piece?.color === 'w';

    if (!selectedSquare) {
      if (hasWhitePiece) setSelectedSquare(square);
      return;
    }
    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }
    if (hasWhitePiece) {
      setSelectedSquare(square);
      return;
    }

    try {
      const move = chess.move({ from: selectedSquare, to: square, promotion: 'q' });
      if (move.san === expected.move.san) {
        handleCorrectMove();
      } else {
        chess.undo();
        handleIncorrectMove();
      }
    } catch {
      // Illegal move: just drop the selection.
    }
    setSelectedSquare(null);
  };

  const feedback = showFeedback ? (errorCount === 0 ? 'correct' : 'incorrect') : null;

  return (
    <div className="app-surface flex flex-col pt-safe-top">
      <AppHeader title={card.name || t('chapterFallback')} back={() => completeSession(false, false)} />
      <div className="mx-auto w-full max-w-[min(600px,calc(100dvh-12rem))] shrink-0 px-2">
        <div
          className={cn(
            'rounded-lg transition-shadow duration-300',
            feedback === 'correct' && 'ring-4 ring-success',
            feedback === 'incorrect' && 'ring-4 ring-destructive'
          )}
        >
          <Chessboard
            options={{
              position: boardPosition,
              onSquareClick: handleSquareClick,
              allowDragging: false,
              arrows: annotations.arrows,
              squareStyles: {
                ...annotations.squares,
                ...(selectedSquare ? { [selectedSquare]: { backgroundColor: 'rgba(255, 255, 0, 0.4)' } } : {}),
              },
              boardOrientation: 'white',
              boardStyle: { borderRadius: '8px', overflow: 'hidden' },
            }}
          />
        </div>
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-[600px] flex-1 flex-col gap-2 overflow-y-auto px-4 pt-3 pb-safe-bottom">
        <p className="min-h-5 font-mono text-sm text-muted-foreground">
          {isAutoPlaying ? t('autoPlaying') : formattedPlayedMoves || ' '}
        </p>
        {[lastWhiteMove?.comment, lastBlackMove?.comment]
          .filter((comment): comment is string => !!comment)
          .map((comment, index) => (
            <p key={index} className="rounded-lg bg-muted p-3 text-sm select-text">
              {comment}
            </p>
          ))}
      </div>
    </div>
  );
}

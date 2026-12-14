import { Navigate, useNavigate, useParams } from 'react-router';

import { ChessPage } from '@/apps/chess/components/chess-page';
import { StatGrid } from '@/apps/chess/components/stat-grid';
import { paths } from '@/apps/chess/lib/paths';
import { getRepertoire } from '@/apps/chess/lib/storage';
import type { Flashcard } from '@/apps/chess/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const isDue = (chapter: Flashcard): boolean => chapter.nextReviewDate <= Date.now();

function formatNextReview(timestamp: number): string {
  const now = Date.now();
  if (timestamp <= now) return 'Due now';
  const diffDays = Math.ceil((timestamp - now) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < 7) return `In ${diffDays} days`;
  if (diffDays < 30) return `In ${Math.ceil(diffDays / 7)} weeks`;
  return `In ${Math.ceil(diffDays / 30)} months`;
}

export function ChapterSelection() {
  const { repertoireId } = useParams<{ repertoireId: string }>();
  const navigate = useNavigate();
  const repertoire = repertoireId ? getRepertoire(repertoireId) : undefined;
  if (!repertoireId || !repertoire) return <Navigate to={paths.home} replace />;

  const { name, flashcards: chapters } = repertoire;
  const dueCount = chapters.filter(isDue).length;

  return (
    <ChessPage title={name} back={paths.home}>
      <p className="text-sm text-muted-foreground">
        {dueCount} of {chapters.length} due for review
      </p>
      {chapters.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">No chapters found</p>
      ) : (
        <div className="flex flex-col gap-3">
          {chapters.map((chapter, index) => {
            const due = isDue(chapter);
            const open = () => navigate(paths.chapter(repertoireId, chapter.id));
            return (
              <Card
                key={chapter.id}
                role="link"
                tabIndex={0}
                onClick={open}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') open();
                }}
                className={cn('cursor-pointer transition-colors hover:bg-muted/50', due && 'ring-2 ring-primary/40')}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{chapter.name || `Chapter ${index + 1}`}</span>
                    {due && <Badge>Due</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <StatGrid
                    stats={[
                      { label: 'Mistakes', value: chapter.mistakeIndices?.length ?? 0 },
                      { label: 'Completed', value: chapter.repetitions },
                    ]}
                  />
                </CardContent>
                <CardFooter className="text-xs text-muted-foreground">
                  Next review: {formatNextReview(chapter.nextReviewDate)}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </ChessPage>
  );
}

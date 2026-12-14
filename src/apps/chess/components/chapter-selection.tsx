import { Navigate, useNavigate, useParams } from 'react-router';

import { ChessPage } from '@/apps/chess/components/chess-page';
import { StatGrid } from '@/apps/chess/components/stat-grid';
import { paths } from '@/apps/chess/lib/paths';
import { getRepertoire } from '@/apps/chess/lib/storage';
import type { Flashcard } from '@/apps/chess/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { formatNextReview, t } from '@/apps/chess/lib/i18n';

const isDue = (chapter: Flashcard): boolean => chapter.nextReviewDate <= Date.now();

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
        {t('dueOf', { due: dueCount, total: chapters.length })}
      </p>
      {chapters.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t('noChapters')}</p>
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
                    <span className="truncate">{chapter.name || t('chapter', { n: index + 1 })}</span>
                    {due && <Badge>{t('due')}</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <StatGrid
                    stats={[
                      { label: t('mistakes'), value: chapter.mistakeIndices?.length ?? 0 },
                      { label: t('completed'), value: chapter.repetitions },
                    ]}
                  />
                </CardContent>
                <CardFooter className="text-xs text-muted-foreground">
                  {t('nextReview', { when: formatNextReview(chapter.nextReviewDate) })}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </ChessPage>
  );
}

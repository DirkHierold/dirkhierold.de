import { useState, type ChangeEvent } from 'react';
import { ClipboardPaste, Flame, LoaderCircle, Trash2, TriangleAlert, Upload } from 'lucide-react';
import { useNavigate } from 'react-router';

import { ChessPage } from '@/apps/chess/components/chess-page';
import { StatGrid } from '@/apps/chess/components/stat-grid';
import { paths } from '@/apps/chess/lib/paths';
import { getRepertoireName, parsePGNToFlashcards } from '@/apps/chess/lib/pgn-parser';
import { deleteRepertoire, getAllRepertoires, getDueFlashcards, saveRepertoire } from '@/apps/chess/lib/storage';
import type { Repertoire } from '@/apps/chess/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatPastDate, t } from '@/apps/chess/lib/i18n';
import { locale } from '@/lib/i18n';

type InputMode = 'file' | 'text';

export function HomePage() {
  const navigate = useNavigate();
  const [repertoires, setRepertoires] = useState<Repertoire[]>(getAllRepertoires);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [mode, setMode] = useState<InputMode>('file');
  const [pgnText, setPgnText] = useState('');

  const reload = () => setRepertoires(getAllRepertoires());

  const processPGNContent = (content: string, fileName?: string) => {
    const flashcards = parsePGNToFlashcards(content);
    if (flashcards.length === 0) {
      setUploadError(t('errNoMoves'));
      return;
    }
    saveRepertoire({
      id: crypto.randomUUID(),
      name: fileName || t('repertoireName', { date: new Date().toLocaleDateString(locale) }),
      flashcards,
      createdAt: Date.now(),
      totalCards: flashcards.length,
      streak: 0,
      longestStreak: 0,
      stats: { totalReviews: 0, correctReviews: 0, accuracy: 0 },
    });
    reload();
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      processPGNContent(await file.text(), getRepertoireName(file));
      event.target.value = '';
    } catch (error) {
      console.error('Failed to parse PGN:', error);
      setUploadError(t('errParseFile'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleTextSubmit = () => {
    if (!pgnText.trim()) {
      setUploadError(t('errEmptyText'));
      return;
    }
    setIsUploading(true);
    setUploadError(null);
    try {
      processPGNContent(pgnText);
      setPgnText('');
    } catch (error) {
      console.error('Failed to parse PGN:', error);
      setUploadError(t('errParseText'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (repertoireId: string) => {
    if (confirm(t('confirmDelete'))) {
      deleteRepertoire(repertoireId);
      reload();
    }
  };

  return (
    <ChessPage title="Chess">
      <div className="flex flex-col gap-1 py-2 text-center">
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('importTitle')}</CardTitle>
          <CardDescription>{t('importText')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={mode}
            onValueChange={(value) => {
              if (value === 'file' || value === 'text') setMode(value);
            }}
            className="w-full"
          >
            <ToggleGroupItem value="file" className="flex-1">
              <Upload /> {t('uploadFile')}
            </ToggleGroupItem>
            <ToggleGroupItem value="text" className="flex-1">
              <ClipboardPaste /> {t('pasteText')}
            </ToggleGroupItem>
          </ToggleGroup>

          {mode === 'file' ? (
            <Button asChild size="lg" variant="secondary" disabled={isUploading}>
              <label htmlFor="pgn-upload" className="cursor-pointer">
                {isUploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
                {isUploading ? t('processing') : t('chooseFile')}
                <input
                  id="pgn-upload"
                  type="file"
                  accept=".pgn,text/plain,text/*"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="sr-only"
                />
              </label>
            </Button>
          ) : (
            <>
              <Textarea
                placeholder={t('pastePlaceholder')}
                value={pgnText}
                onChange={(event) => setPgnText(event.target.value)}
                disabled={isUploading}
                rows={8}
                className="font-mono text-xs"
              />
              <Button size="lg" onClick={handleTextSubmit} disabled={isUploading || !pgnText.trim()}>
                {isUploading ? t('processing') : t('importPgn')}
              </Button>
            </>
          )}

          {uploadError && (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertDescription>{uploadError}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {repertoires.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          <p>{t('emptyTitle')}</p>
          <p className="text-sm">{t('emptyText')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {repertoires.map((repertoire) => {
            const dueCount = getDueFlashcards(repertoire.id).length;
            return (
              <Card
                key={repertoire.id}
                role="link"
                tabIndex={0}
                onClick={() => navigate(paths.repertoire(repertoire.id))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') navigate(paths.repertoire(repertoire.id));
                }}
                className="cursor-pointer transition-colors hover:bg-muted/50"
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                    <span className="truncate">{repertoire.name}</span>
                    {dueCount > 0 && <Badge>{t('dueBadge', { n: dueCount })}</Badge>}
                  </CardTitle>
                  <CardAction>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('deleteRepertoire')}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDelete(repertoire.id);
                      }}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <Trash2 />
                    </Button>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <StatGrid
                    stats={[
                      { label: t('totalCards'), value: repertoire.totalCards },
                      { label: t('accuracy'), value: `${repertoire.stats.accuracy}%` },
                      {
                        label: repertoire.longestStreak > 0 ? t('streakBest', { n: repertoire.longestStreak }) : t('streak'),
                        value: (
                          <span className="inline-flex items-center gap-1">
                            <Flame className="size-4 text-orange-500" aria-hidden="true" />
                            {repertoire.streak}
                          </span>
                        ),
                      },
                    ]}
                  />
                </CardContent>
                {repertoire.lastStudied && (
                  <CardFooter className="text-xs text-muted-foreground">
                    {t('lastStudied', { when: formatPastDate(repertoire.lastStudied) })}
                  </CardFooter>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </ChessPage>
  );
}

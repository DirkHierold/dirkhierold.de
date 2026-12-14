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

type InputMode = 'file' | 'text';

function formatDate(timestamp: number): string {
  const diffDays = Math.floor((Date.now() - timestamp) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Date(timestamp).toLocaleDateString();
}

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
      setUploadError('No valid moves found in PGN file');
      return;
    }
    saveRepertoire({
      id: crypto.randomUUID(),
      name: fileName || `Repertoire ${new Date().toLocaleDateString()}`,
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
      setUploadError('Failed to parse PGN file. Please check the file format.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleTextSubmit = () => {
    if (!pgnText.trim()) {
      setUploadError('Please enter PGN text');
      return;
    }
    setIsUploading(true);
    setUploadError(null);
    try {
      processPGNContent(pgnText);
      setPgnText('');
    } catch (error) {
      console.error('Failed to parse PGN:', error);
      setUploadError('Failed to parse PGN text. Please check the format.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (repertoireId: string) => {
    if (confirm('Are you sure you want to delete this repertoire?')) {
      deleteRepertoire(repertoireId);
      reload();
    }
  };

  return (
    <ChessPage title="Chess">
      <div className="flex flex-col gap-1 py-2 text-center">
        <h1 className="text-2xl font-semibold">Chess Opening Trainer</h1>
        <p className="text-sm text-muted-foreground">Master your repertoire with spaced repetition</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Import a repertoire</CardTitle>
          <CardDescription>Each line of the PGN becomes a chapter you train as White.</CardDescription>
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
              <Upload /> Upload file
            </ToggleGroupItem>
            <ToggleGroupItem value="text" className="flex-1">
              <ClipboardPaste /> Paste text
            </ToggleGroupItem>
          </ToggleGroup>

          {mode === 'file' ? (
            <Button asChild size="lg" variant="secondary" disabled={isUploading}>
              <label htmlFor="pgn-upload" className="cursor-pointer">
                {isUploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
                {isUploading ? 'Processing…' : 'Choose PGN file'}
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
                placeholder="Paste your PGN text here…"
                value={pgnText}
                onChange={(event) => setPgnText(event.target.value)}
                disabled={isUploading}
                rows={8}
                className="font-mono text-xs"
              />
              <Button size="lg" onClick={handleTextSubmit} disabled={isUploading || !pgnText.trim()}>
                {isUploading ? 'Processing…' : 'Import PGN'}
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
          <p>No repertoires yet</p>
          <p className="text-sm">Upload a PGN file to get started</p>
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
                    {dueCount > 0 && <Badge>{dueCount} due</Badge>}
                  </CardTitle>
                  <CardAction>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete repertoire"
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
                      { label: 'Total cards', value: repertoire.totalCards },
                      { label: 'Accuracy', value: `${repertoire.stats.accuracy}%` },
                      {
                        label: repertoire.longestStreak > 0 ? `Streak (best ${repertoire.longestStreak})` : 'Streak',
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
                    Last studied: {formatDate(repertoire.lastStudied)}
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

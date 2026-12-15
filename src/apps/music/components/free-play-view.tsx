import { useEffect, useRef, useState } from 'react';

import { audioEngine } from '@/apps/music/audio-engine';
import { displayNote } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { CHROMATIC_NOTES, MAJOR_SCALES, NOTE_COLORS } from '@/apps/music/types';
import { cn } from '@/lib/utils';

// Generate chromatic scale with note names and MIDI numbers
function generateNoteGrid(rows: number = 8, cols: number = 12) {
  const grid: Array<{ note: string; octave: number; pitch: string }> = [];

  // Start from C3 (MIDI 48)
  const startMidi = 48;

  // Generate grid column by column (left to right)
  // Within each column, go from bottom to top (row 0 = bottom)
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      // Isomorphic layout:
      // - Each column = whole tone (2 semitones right)
      // - Each row = semitone up (1 semitone up)
      const midiNote = startMidi + (col * 2) + row;
      const noteIndex = midiNote % 12;
      const octave = Math.floor(midiNote / 12) - 1;
      const note = CHROMATIC_NOTES[noteIndex];

      grid.push({
        note,
        octave,
        pitch: `${note}${octave}`
      });
    }
  }

  return grid;
}

export function FreePlayView() {
  const { song } = useStore();
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const scaleNotes = MAJOR_SCALES[song.key] || MAJOR_SCALES['C Major'];

  const noteGrid = generateNoteGrid(8, 12);

  // Initialize audio engine
  useEffect(() => {
    audioEngine.initialize();
  }, []);

  const isNoteInScale = (note: string): boolean => {
    // Normalize notes for comparison (convert sharps to flats or vice versa)
    const normalizeNote = (n: string): string => {
      // Map of enharmonic equivalents
      const enharmonicMap: Record<string, string> = {
        'C#': 'Db', 'Db': 'C#',
        'D#': 'Eb', 'Eb': 'D#',
        'F#': 'Gb', 'Gb': 'F#',
        'G#': 'Ab', 'Ab': 'G#',
        'A#': 'Bb', 'Bb': 'A#',
      };
      return enharmonicMap[n] || n;
    };

    return scaleNotes.some(scaleNote => {
      return scaleNote === note || normalizeNote(scaleNote) === note;
    });
  };

  const getNoteColor = (note: string): string => {
    const noteBase = note.replace('#', '').replace('b', '');
    const color = NOTE_COLORS[noteBase];

    if (!color) return '#888';

    // Return pastel version of the color
    return color;
  };

  const handleNoteStart = (pitch: string) => {
    if (!activeNotes.has(pitch)) {
      setActiveNotes(prev => new Set(prev).add(pitch));
      audioEngine.playNote(pitch, 2); // Play for 2 seconds
    }
  };

  const handleNoteEnd = (pitch: string) => {
    // Only update state, don't play sound
    setActiveNotes(prev => {
      const newSet = new Set(prev);
      newSet.delete(pitch);
      return newSet;
    });
  };

  // Mouse events
  const handleMouseDown = (pitch: string) => {
    handleNoteStart(pitch);
  };

  const handleMouseUp = (pitch: string) => {
    handleNoteEnd(pitch);
  };

  // Touch events - simple touch without sliding
  const handleTouchStart = (e: React.TouchEvent, pitch: string) => {
    e.preventDefault();
    handleNoteStart(pitch);
  };

  const handleTouchEnd = (e: React.TouchEvent, pitch: string) => {
    e.preventDefault();
    handleNoteEnd(pitch);
  };

  return (
    <div ref={containerRef} className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-card p-1">
      {/* Flipped vertically so the lowest note sits bottom-left; the buttons flip back. */}
      <div className="grid flex-1 -scale-y-100 grid-flow-col grid-cols-12 grid-rows-8 gap-0.75 overflow-hidden">
        {noteGrid.map((noteData, index) => {
          const inScale = isNoteInScale(noteData.note);
          const color = getNoteColor(noteData.note);
          const isActive = activeNotes.has(noteData.pitch);

          return (
            <button
              type="button"
              key={index}
              data-pitch={noteData.pitch}
              className={cn(
                'flex size-full touch-none items-center justify-center rounded-md border-2 text-sm font-bold text-white transition-[transform,opacity] duration-75 select-none hover:opacity-100',
                isActive ? 'scale-x-115 -scale-y-115' : '-scale-y-100',
                inScale ? 'opacity-100' : 'border-border bg-muted text-muted-foreground opacity-50',
              )}
              style={inScale ? { backgroundColor: color + '80', borderColor: color } : undefined}
              onMouseDown={() => handleMouseDown(noteData.pitch)}
              onMouseUp={() => handleMouseUp(noteData.pitch)}
              onMouseLeave={() => handleMouseUp(noteData.pitch)}
              onTouchStart={(e) => handleTouchStart(e, noteData.pitch)}
              onTouchEnd={(e) => handleTouchEnd(e, noteData.pitch)}
              onTouchCancel={(e) => handleTouchEnd(e, noteData.pitch)}
            >
              {displayNote(noteData.note)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';

import { audioEngine } from '@/apps/music/audio-engine';
import { displayNote, keyName, t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { CHROMATIC_NOTES, MAJOR_SCALES, NOTE_COLORS, durationToComponents, getChordInfo, type NoteDuration, type Roman } from '@/apps/music/types';
import { Switch } from '@/components/ui/switch';
import { Toggle } from '@/components/ui/toggle';
import { cn } from '@/lib/utils';

const durations: { value: NoteDuration; label: string }[] = [
  { value: 0.25, label: '1/4' },
  { value: 0.5, label: '1/2' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 4, label: '4' },
];

const chords: Roman[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export function NoteButtons() {
  const { song, isChromatic, setIsChromatic, setSelectedDuration, selectedNoteId, selectedChordId, updateNote, updateChord, setCursorPosition, addNote, addChord } = useStore();
  const [selectedComponents, setSelectedComponents] = useState<NoteDuration[]>([1]); // Start with 1 beat selected

  const notes = isChromatic
    ? CHROMATIC_NOTES
    : MAJOR_SCALES[song.key] || MAJOR_SCALES['C Major'];

  // Sync selectedComponents when a note or chord is selected
  useEffect(() => {
    if (selectedNoteId) {
      const note = song.notes.find(n => n.id === selectedNoteId);
      if (note) {
        // Use stored durationComponents or calculate from duration
        const components = note.durationComponents || durationToComponents(note.duration);
        setSelectedComponents(components);
        setSelectedDuration(note.duration as NoteDuration);
      }
    } else if (selectedChordId) {
      const chord = song.chords.find(c => c.id === selectedChordId);
      if (chord) {
        // Use stored durationComponents or calculate from duration
        const components = chord.durationComponents || durationToComponents(chord.duration);
        setSelectedComponents(components);
        setSelectedDuration(chord.duration as NoteDuration);
      }
    }
  }, [selectedNoteId, selectedChordId, song.notes, song.chords]);

  const handleNoteClick = async (noteName: string) => {
    await audioEngine.initialize();
    // Read the store after the await: a click during the await already moved the cursor.
    const { song, isPlaying, currentBeat, cursorPosition, selectedDuration } = useStore.getState();

    // Calculate the correct octave based on the current key
    const getCorrectOctave = (noteName: string, key: string): number => {
      const scaleNotes = MAJOR_SCALES[key] || MAJOR_SCALES['C Major'];
      const rootNote = scaleNotes[0];

      const pitchOrder = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const rootIndex = pitchOrder.indexOf(rootNote.replace('b', '#'));
      const noteIndex = pitchOrder.indexOf(noteName.replace('b', '#'));

      // Base octave is 4 for all keys
      const baseOctave = 4;

      // If the note comes before the root note in chromatic order, it's in the next octave
      return noteIndex < rootIndex ? baseOctave + 1 : baseOctave;
    };

    const correctOctave = getCorrectOctave(noteName, song.key);
    const pitch = `${noteName}${correctOctave}`;

    audioEngine.playNote(pitch, selectedDuration);

    const insertPosition = isPlaying ? currentBeat : cursorPosition;

    const overlappingNotes = song.notes.filter(
      n => n.pitch === pitch && n.startTime >= insertPosition && n.startTime < insertPosition + selectedDuration
    );

    if (overlappingNotes.length > 0) {
      const pushAmount = (insertPosition + selectedDuration) - overlappingNotes[0].startTime;
      song.notes
        .filter(n => n.startTime >= overlappingNotes[0].startTime)
        .forEach(n => {
          const { updateNote } = useStore.getState();
          updateNote(n.id, { startTime: n.startTime + pushAmount });
        });
    }

    addNote({
      pitch,
      startTime: insertPosition,
      duration: selectedDuration,
      durationComponents: selectedComponents,
    });
  };

  const handleChordClick = async (roman: Roman) => {
    await audioEngine.initialize();
    // Read the store after the await: a click during the await already moved the cursor.
    const { song, isPlaying, currentBeat, cursorPosition, selectedDuration } = useStore.getState();

    // Play chord preview
    audioEngine.playChord(roman, song.key, selectedDuration);

    const insertPosition = isPlaying ? currentBeat : cursorPosition;

    const overlappingChords = song.chords.filter(
      c => c.startTime >= insertPosition && c.startTime < insertPosition + selectedDuration
    );

    if (overlappingChords.length > 0) {
      const pushAmount = (insertPosition + selectedDuration) - overlappingChords[0].startTime;
      song.chords
        .filter(c => c.startTime >= overlappingChords[0].startTime)
        .forEach(c => {
          const { updateChord } = useStore.getState();
          updateChord(c.id, { startTime: c.startTime + pushAmount });
        });
    }

    addChord({
      roman,
      startTime: insertPosition,
      duration: selectedDuration,
      durationComponents: selectedComponents,
    });
  };

  // Calculate maximum available duration for the selected note or chord
  const getMaxAvailableDuration = (): number | null => {
    if (selectedNoteId) {
      const note = song.notes.find(n => n.id === selectedNoteId);
      if (!note) return null;

      const nextNoteOnSameRow = song.notes
        .filter(n => n.id !== selectedNoteId && n.pitch === note.pitch && n.startTime > note.startTime)
        .sort((a, b) => a.startTime - b.startTime)[0];

      return nextNoteOnSameRow
        ? nextNoteOnSameRow.startTime - note.startTime
        : null; // No limit if no next note
    } else if (selectedChordId) {
      const chord = song.chords.find(c => c.id === selectedChordId);
      if (!chord) return null;

      const nextChordOnSameRow = song.chords
        .filter(c => c.id !== selectedChordId && c.startTime > chord.startTime)
        .sort((a, b) => a.startTime - b.startTime)[0];

      return nextChordOnSameRow
        ? nextChordOnSameRow.startTime - chord.startTime
        : null; // No limit if no next chord
    }
    return null;
  };

  // Function to check if adding a duration would exceed the limit
  const isDurationDisabled = (duration: NoteDuration): boolean => {
    const maxAvailableDuration = getMaxAvailableDuration();

    // If no note or chord selected, or no limit, don't disable
    if (maxAvailableDuration === null) {
      // Still enforce max duration of 7.75 beats (sum of all available durations)
      const MAX_DURATION = 7.75;
      const totalDuration = selectedComponents.reduce((sum, d) => sum + d, 0);
      if (selectedComponents.includes(duration)) return false;
      return (totalDuration + duration) > MAX_DURATION;
    }

    // If already selected, never disable (user can deselect)
    if (selectedComponents.includes(duration)) return false;

    // Calculate what the total would be if we add this duration
    const totalDuration = selectedComponents.reduce((sum, d) => sum + d, 0);
    const potentialTotal = totalDuration + duration;

    return potentialTotal > maxAvailableDuration;
  };

  const handleDurationClick = (duration: NoteDuration) => {
    let newComponents: NoteDuration[];

    if (selectedComponents.includes(duration)) {
      // Trying to remove this duration
      // Only allow if there's more than one component selected
      if (selectedComponents.length > 1) {
        newComponents = selectedComponents.filter(d => d !== duration);
      } else {
        // Can't remove the last duration - do nothing
        return;
      }
    } else {
      // Adding this duration
      newComponents = [...selectedComponents, duration].sort((a, b) => b - a); // Sort descending
    }

    // Calculate total duration
    const totalDuration = newComponents.reduce((sum, d) => sum + d, 0);

    // Enforce max duration of 7.75 beats (sum of all available durations)
    const MAX_DURATION = 7.75;
    if (totalDuration > MAX_DURATION) {
      return; // Don't allow exceeding max duration
    }

    setSelectedComponents(newComponents);
    setSelectedDuration(totalDuration as NoteDuration);

    if (selectedNoteId) {
      const note = song.notes.find(n => n.id === selectedNoteId);
      if (!note) return;

      // Find the next note on the same row (same pitch)
      const nextNoteOnSameRow = song.notes
        .filter(n => n.id !== selectedNoteId && n.pitch === note.pitch && n.startTime > note.startTime)
        .sort((a, b) => a.startTime - b.startTime)[0];

      // Limit duration to not exceed the next note's start time
      const maxDuration = nextNoteOnSameRow
        ? nextNoteOnSameRow.startTime - note.startTime
        : totalDuration;

      const finalDuration = Math.min(totalDuration, maxDuration);

      updateNote(selectedNoteId, { duration: finalDuration, durationComponents: newComponents });
      setCursorPosition(note.startTime + finalDuration);
    } else if (selectedChordId) {
      const chord = song.chords.find(c => c.id === selectedChordId);
      if (!chord) return;

      // Find the next chord on the same row (chord row)
      const nextChordOnSameRow = song.chords
        .filter(c => c.id !== selectedChordId && c.startTime > chord.startTime)
        .sort((a, b) => a.startTime - b.startTime)[0];

      // Limit duration to not exceed the next chord's start time
      const maxDuration = nextChordOnSameRow
        ? nextChordOnSameRow.startTime - chord.startTime
        : totalDuration;

      const finalDuration = Math.min(totalDuration, maxDuration);

      updateChord(selectedChordId, { duration: finalDuration, durationComponents: newComponents });
      setCursorPosition(chord.startTime + finalDuration);
    }
  };

  const totalDuration = selectedComponents.reduce((sum, d) => sum + d, 0);

  return (
    <div className="flex flex-wrap items-end gap-5">
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4 px-1">
          <SectionTitle>{t('notesIn', { key: keyName(song.key) })}</SectionTitle>
          <label className="flex items-center gap-2 text-xs">
            {t('chromatic')}
            <Switch checked={isChromatic} onCheckedChange={setIsChromatic} />
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {notes.map((note) => (
            <ColorButton
              key={note}
              color={NOTE_COLORS[note.replace('#', '').replace('b', '')] || '#888'}
              onClick={() => handleNoteClick(note)}
            >
              {displayNote(note)}
            </ColorButton>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle className="px-1">{t('chordsIn', { key: keyName(song.key) })}</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {chords.map((roman) => {
            const chordInfo = getChordInfo(roman, song.key);
            const qualitySuffix = chordInfo.quality === 'minor' ? 'm' : chordInfo.quality === 'diminished' ? '°' : '';
            return (
              <ColorButton key={roman} color={chordInfo.color} onClick={() => handleChordClick(roman)}>
                <span className="text-sm">{roman}</span>
                <span className="text-[10px] opacity-80">{displayNote(chordInfo.name)}{qualitySuffix}</span>
              </ColorButton>
            );
          })}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle className="px-1">{t('duration', { n: totalDuration })}</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {durations.map(({ value, label }) => (
            <Toggle
              key={value}
              variant="outline"
              className="size-14 text-sm font-bold"
              pressed={selectedComponents.includes(value)}
              disabled={isDurationDisabled(value)}
              onPressedChange={() => handleDurationClick(value)}
            >
              {label}
            </Toggle>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return <h2 className={cn('text-xs text-muted-foreground', className)} {...props} />;
}

/** A note or chord button in the note's colour (C red … B magenta). */
function ColorButton({ color, className, ...props }: React.ComponentProps<'button'> & { color: string }) {
  return (
    <button
      type="button"
      className={cn(
        'flex size-14 flex-col items-center justify-center gap-0.5 rounded-md font-bold text-white transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        className,
      )}
      style={{ backgroundColor: color }}
      {...props}
    />
  );
}

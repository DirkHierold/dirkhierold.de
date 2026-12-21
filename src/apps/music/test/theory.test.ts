import { describe, expect, it } from 'vitest';

import {
  CHORDS, KEY_ROOTS, chordId, chordPitchClasses, chordVoicing, inScale, noteId, noteName, scale, transpose,
} from '@/apps/music/lib/theory';

const ids = (keyRoot: number) => CHORDS.map((_, index) => chordId(index, keyRoot));

describe('keys and chords', () => {
  it('lists the twelve keys around the circle of fifths', () => {
    expect(KEY_ROOTS.map((root) => noteName(root, root))).toEqual(['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F']);
  });

  it('spells notes with sharps or flats as the key does', () => {
    expect(scale(2).map((pc) => noteName(pc, 2))).toEqual(['D', 'E', 'F#', 'G', 'A', 'B', 'C#']);
    expect(scale(5).map((pc) => noteName(pc, 5))).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
    expect(noteId(60, 0)).toBe('C4');
    expect(noteId(70, 3)).toBe('Bb4');
  });

  it('puts the six chords of a key like a slice of the circle of fifths: IV I V over ii vi iii', () => {
    expect(ids(0)).toEqual(['F', 'C', 'G', 'Dm', 'Am', 'Em']);
    expect(ids(7)).toEqual(['C', 'G', 'D', 'Am', 'Em', 'Bm']);
    expect(CHORDS.map((c) => c.fn)).toEqual(['S', 'T', 'D', 'S', 'T', 'D']);
  });

  it('builds triads from the scale', () => {
    expect(chordPitchClasses(0, 0)).toEqual([5, 9, 0]);
    expect(chordPitchClasses(3, 0)).toEqual([2, 5, 9]);
  });

  it('voices chords with a bass root and a close triad above it', () => {
    expect(chordVoicing(1, 0)).toEqual([48, 60, 64, 67]);
    expect(chordVoicing(0, 0)).toEqual([41, 53, 57, 60]);
    for (const voicing of CHORDS.map((_, index) => chordVoicing(index, 11))) {
      expect(voicing[1]).toBeGreaterThanOrEqual(52);
      expect(voicing[1]).toBeLessThan(64);
    }
  });

  it('knows which notes belong to a key', () => {
    expect(inScale(66, 7)).toBe(true);
    expect(inScale(65, 7)).toBe(false);
  });

  it('transposes melodies by the shortest way', () => {
    expect(transpose(60, 0, 7)).toBe(55);
    expect(transpose(60, 0, 2)).toBe(62);
    expect(transpose(64, 9, 9)).toBe(64);
  });
});

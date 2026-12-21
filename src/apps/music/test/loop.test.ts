import { describe, expect, it } from 'vitest';

import {
  addChord, addHit, addNote, chordEventAt, chordLength, emptyLoop, quantize, resize, totalSteps, undoTake,
} from '@/apps/music/lib/loop';

describe('the loop', () => {
  it('has sixteen steps per bar', () => {
    expect(totalSteps(4)).toBe(64);
  });

  it('rounds to the grid and wraps at the end', () => {
    expect(quantize(5.4, 4, 64)).toBe(4);
    expect(quantize(6.1, 4, 64)).toBe(8);
    expect(quantize(63.6, 1, 64)).toBe(0);
  });

  it('records chords on beats, a new one replacing the one on the same beat', () => {
    let loop = addChord(emptyLoop(1), 0.4, 1, 1);
    loop = addChord(loop, 9.2, 0, 1);
    loop = addChord(loop, 7.8, 2, 2);
    expect(loop.chords).toEqual([{ step: 0, chord: 1, take: 1 }, { step: 8, chord: 2, take: 2 }]);
  });

  it('lets a chord ring until the next one, wrapping around', () => {
    const { chords } = addChord(addChord(emptyLoop(1), 4, 1, 1), 12, 2, 1);
    expect(chordEventAt(chords, 2)?.chord).toBe(2);
    expect(chordEventAt(chords, 5)?.chord).toBe(1);
    expect(chordLength(chords, 4, 16)).toBe(8);
    expect(chordLength(chords, 12, 16)).toBe(8);
    expect(chordLength([{ step: 0, chord: 1, take: 1 }], 0, 16)).toBe(16);
  });

  it('keeps one note per step and pitch, and one hit per step and drum', () => {
    let loop = addNote(emptyLoop(1), { step: 2, length: 1, midi: 60, take: 1 });
    loop = addNote(loop, { step: 2, length: 3, midi: 60, take: 2 });
    loop = addHit(addHit(loop, 3.2, 'kick', 1), 2.9, 'kick', 2);
    expect(loop.melody).toEqual([{ step: 2, length: 3, midi: 60, take: 2 }]);
    expect(loop.rhythm).toEqual([{ step: 3, drum: 'kick', take: 2 }]);
  });

  it('undoes only the newest take of a track', () => {
    let loop = addHit(emptyLoop(1), 0, 'kick', 1);
    loop = addHit(loop, 4, 'snare', 2);
    loop = addChord(loop, 0, 1, 3);
    loop = undoTake(loop, 'rhythm');
    expect(loop.rhythm).toEqual([{ step: 0, drum: 'kick', take: 1 }]);
    expect(loop.chords).toHaveLength(1);
  });

  it('repeats the music when the loop grows and cuts it when it shrinks', () => {
    const loop = addHit(addHit(emptyLoop(1), 0, 'kick', 1), 8, 'snare', 1);
    expect(resize(loop, 2).rhythm.map((h) => h.step)).toEqual([0, 8, 16, 24]);
    expect(resize(resize(loop, 2), 1).rhythm.map((h) => h.step)).toEqual([0, 8]);
  });
});

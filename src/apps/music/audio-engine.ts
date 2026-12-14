import * as Tone from 'tone';

import { MAJOR_SCALES, type Chord, type Note, type Roman } from '@/apps/music/types';

/** Salamander Grand Piano samples (CC BY 3.0, Alexander Holm), self-hosted; other pitches are pitch-shifted. */
const SAMPLE_BASE_URL = '/music-assets/piano/';

class AudioEngine {
  private sampler: Tone.Sampler | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private updateInterval: ReturnType<typeof setInterval> | null = null;
  private practiceAnimationId: number | null = null;

  private getChordNotes(roman: Roman, key: string): string[] {
    const scaleNotes = MAJOR_SCALES[key] || MAJOR_SCALES['C Major'];

    // Map Roman numeral to scale degree index
    const romanToIndex: Record<Roman, number> = {
      'I': 0, 'II': 1, 'III': 2, 'IV': 3, 'V': 4, 'VI': 5, 'VII': 6
    };

    const rootIndex = romanToIndex[roman];
    const root = scaleNotes[rootIndex];
    const third = scaleNotes[(rootIndex + 2) % 7];
    const fifth = scaleNotes[(rootIndex + 4) % 7];

    // Determine chord quality based on scale degree in major key
    // I, IV, V are major; II, III, VI are minor; VII is diminished
    let thirdNote = third;
    let fifthNote = fifth;

    // For minor chords (II, III, VI), lower the third by a semitone
    if (roman === 'II' || roman === 'III' || roman === 'VI') {
      thirdNote = this.lowerBySemitone(third);
    }

    // For diminished chord (VII), lower both third and fifth by a semitone
    if (roman === 'VII') {
      thirdNote = this.lowerBySemitone(third);
      fifthNote = this.lowerBySemitone(fifth);
    }

    // Add octave 4 to all notes (or 5 for wrapped notes)
    const rootOctave = 4;
    const thirdOctave = this.needsOctaveAdjustment(root, thirdNote) ? 5 : 4;
    const fifthOctave = this.needsOctaveAdjustment(root, fifthNote) ? 5 : 4;

    return [`${root}${rootOctave}`, `${thirdNote}${thirdOctave}`, `${fifthNote}${fifthOctave}`];
  }

  private lowerBySemitone(note: string): string {
    const chromaticScale = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

    // Normalize sharp to flat
    const normalizedNote = note.replace('#', 'b');

    // Find note in chromatic scale
    let noteIndex = chromaticScale.findIndex(n => {
      const baseNote = n.replace('b', '');
      const inputBaseNote = normalizedNote.replace('b', '').replace('#', '');
      return baseNote === inputBaseNote &&
             ((n.includes('b') && normalizedNote.includes('b')) ||
              (!n.includes('b') && !normalizedNote.includes('b')));
    });

    if (noteIndex === -1) {
      // Try to find by base note only
      const baseNote = note.charAt(0);
      noteIndex = chromaticScale.findIndex(n => n.charAt(0) === baseNote);
    }

    if (noteIndex === -1) return note; // Fallback

    // Lower by semitone
    const newIndex = (noteIndex - 1 + 12) % 12;
    return chromaticScale[newIndex];
  }

  private needsOctaveAdjustment(root: string, other: string): boolean {
    const noteOrder = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const rootIndex = noteOrder.indexOf(root.charAt(0));
    const otherIndex = noteOrder.indexOf(other.charAt(0));

    // If the other note comes before the root in the scale, it needs octave adjustment
    return otherIndex < rootIndex;
  }

  /** Loads the piano samples once; falls back to a synth if they fail or take longer than 5 s. */
  initialize(): Promise<void> {
    if (this.initPromise) return this.initPromise;

    // A previous visit of the app closed its context: start with a fresh one.
    if (Tone.getContext().state === 'closed') {
      Tone.setContext(new Tone.Context());
    }

    this.initPromise = new Promise<void>((resolve) => {
      const done = () => {
        this.isInitialized = true;
        resolve();
      };
      this.sampler = new Tone.Sampler({
        urls: { C3: 'C3.mp3', C4: 'C4.mp3', C5: 'C5.mp3' },
        baseUrl: SAMPLE_BASE_URL,
        onload: done,
        onerror: (error) => {
          console.warn('Sampler loading failed, using fallback:', error);
          done(); // Don't reject, playNote uses the synth fallback
        },
      }).toDestination();

      setTimeout(done, 5000);
    });
    return this.initPromise;
  }

  private ensureRunning() {
    // Only start the Tone.js context if needed (non-blocking)
    if (Tone.getContext().state !== 'running') {
      void Tone.start();
    }
  }

  private playWithFallback(pitches: string[], duration: number) {
    if (!this.sampler || !this.isInitialized) return;
    this.ensureRunning();

    try {
      this.sampler.triggerAttackRelease(pitches, duration);
    } catch {
      // Fallback to basic oscillators if the samples fail
      try {
        const synths = pitches.map(() => new Tone.Synth().toDestination());
        synths.forEach((synth, i) => synth.triggerAttackRelease(pitches[i], duration));
        setTimeout(() => synths.forEach(synth => synth.dispose()), (duration + 0.1) * 1000);
      } catch {
        // Both failed - continue silently
      }
    }
  }

  playNote(pitch: string, duration: number = 1) {
    this.playWithFallback([pitch], duration);
  }

  playChord(roman: Roman, key: string, duration: number = 1) {
    this.playWithFallback(this.getChordNotes(roman, key), duration);
  }

  async startPlayback(notes: Note[], chords: Chord[], key: string, tempo: number, onBeat: (beat: number) => void, onComplete: (endPosition?: number) => void, startPosition: number = 0) {
    await Tone.start();
    const transport = Tone.getTransport();
    transport.stop();
    transport.cancel();
    transport.bpm.value = tempo;

    // Only notes that start after the current position are played
    notes.filter(note => note.startTime >= startPosition).forEach((note) => {
      transport.schedule((time) => {
        const durationInSeconds = (note.duration * 60) / tempo;
        this.sampler?.triggerAttackRelease(note.pitch, durationInSeconds, time);
      }, `0:${note.startTime - startPosition}`);
    });

    chords.filter(chord => chord.startTime >= startPosition).forEach((chord) => {
      transport.schedule((time) => {
        const durationInSeconds = (chord.duration * 60) / tempo;
        this.sampler?.triggerAttackRelease(this.getChordNotes(chord.roman, key), durationInSeconds, time);
      }, `0:${chord.startTime - startPosition}`);
    });

    const maxNoteTime = notes.reduce((max, note) => Math.max(max, note.startTime + note.duration), 0);
    const maxChordTime = chords.reduce((max, chord) => Math.max(max, chord.startTime + chord.duration), 0);
    const maxTime = Math.max(maxNoteTime, maxChordTime);

    // Schedule completion based on the original song length, adjusted for start position
    const playbackDuration = Math.max(0, maxTime - startPosition);

    transport.schedule((time) => {
      Tone.getDraw().schedule(() => {
        this.stopPlayback();
        onComplete(maxTime);
      }, time);
    }, `0:${playbackDuration}`);

    transport.start();

    this.updateInterval = setInterval(() => {
      onBeat(startPosition + (transport.seconds * (tempo / 60)));
    }, 50);
  }

  stopPlayback() {
    if (this.updateInterval !== null) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    Tone.getTransport().stop();

    if (this.practiceAnimationId !== null) {
      cancelAnimationFrame(this.practiceAnimationId);
      this.practiceAnimationId = null;
    }
  }

  /** Practice mode: only the beat counter runs, the ukulele roll plays the notes itself. */
  async startPlaybackWithoutAudio(tempo: number, onBeat: (beat: number) => void, onComplete: () => void, startPosition: number = 0) {
    await Tone.start();
    this.stopPlayback();

    const startTime = performance.now();
    const beatsPerSecond = tempo / 60;

    const updateLoop = () => {
      const elapsedSeconds = (performance.now() - startTime) / 1000;
      try {
        onBeat(startPosition + (elapsedSeconds * beatsPerSecond));
      } catch {
        // Error in onBeat callback - continue silently
      }

      // Auto-complete after 10 minutes
      if (elapsedSeconds > 600) {
        this.stopPlayback();
        onComplete();
        return;
      }

      // Continue the loop while practice is still running
      if (this.practiceAnimationId !== null) {
        this.practiceAnimationId = requestAnimationFrame(updateLoop);
      }
    };

    this.practiceAnimationId = requestAnimationFrame(updateLoop);
  }

  rewind() {
    Tone.getTransport().position = 0;
  }

  /** Called when the app unmounts: stops everything and closes the AudioContext. */
  dispose() {
    this.stopPlayback();
    Tone.getTransport().cancel();
    this.sampler?.dispose();
    this.sampler = null;
    this.isInitialized = false;
    this.initPromise = null;
    const context = Tone.getContext();
    if (context instanceof Tone.Context) void context.close();
  }
}

export const audioEngine = new AudioEngine();

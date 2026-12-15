import { cn } from '@/lib/utils';
import { useEffect, useRef } from 'react';

import { displayNote, t } from '@/apps/music/lib/i18n';
import { NOTE_COLORS } from '@/apps/music/types';

export interface NoteOption {
  pitch: string | null; // null for empty note
  fret: number;
  noteName: string;
}

interface NoteRondelProps {
  x: number;
  y: number;
  stringIndex: number;
  options: NoteOption[];
  onSelect: (option: NoteOption) => void;
  onClose: () => void;
}

export function NoteRondel({ x, y, options, onSelect, onClose }: NoteRondelProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  return (
    <div
      ref={containerRef}
      className="absolute z-50 flex gap-2 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg"
      style={{ left: x, top: y - 50 }}
    >
      {options.map((option, index) => {
        const isEmpty = option.pitch === null;
        const color = isEmpty
          ? 'transparent'
          : NOTE_COLORS[option.noteName.replace('#', '').replace('b', '')] || '#888';

        return (
          <button
            type="button"
            key={`${option.pitch}-${option.fret}-${index}`}
            aria-label={isEmpty ? t('emptyNote') : `${displayNote(option.noteName)}, ${option.fret === 0 ? t('openString') : t('fret', { n: option.fret })}`}
            className={cn(
              'flex size-9 items-center justify-center rounded-full border-2 text-xs font-bold shadow-sm transition-transform hover:scale-115',
              isEmpty ? 'border-muted-foreground text-muted-foreground' : 'border-white text-white',
            )}
            style={{ backgroundColor: color }}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(option);
            }}
          >
            {isEmpty ? '—' : (option.fret === 0 ? 'O' : option.fret)}
          </button>
        );
      })}
    </div>
  );
}

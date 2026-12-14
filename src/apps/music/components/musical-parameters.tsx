import { useId, type ReactNode } from 'react';

import { keyName, t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { MAJOR_SCALES } from '@/apps/music/types';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const KEYS = Object.keys(MAJOR_SCALES);

/** Calls `apply` only with whole numbers, so clearing the field does not store NaN. */
const onNumber = (apply: (value: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
  const value = parseInt(e.target.value);
  if (Number.isFinite(value)) apply(value);
};

function Parameter({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">{label}</label>
      {children(id)}
    </div>
  );
}

/** Beats per measure, key and tempo of the song. */
export function MusicalParameters() {
  const { song, setTempo, setMeter, setKey } = useStore();

  return (
    <div className="flex items-end gap-3">
      <Parameter label={t('beats')}>
        {(id) => (
          <Input id={id} type="number" className="w-20" value={song.meter.beatsPerMeasure} onChange={onNumber(setMeter)} min={1} max={16} />
        )}
      </Parameter>
      <Parameter label={t('key')}>
        {(id) => (
          <Select value={song.key} onValueChange={setKey}>
            <SelectTrigger id={id} className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KEYS.map((key) => (
                <SelectItem key={key} value={key}>{keyName(key)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Parameter>
      <Parameter label={t('tempo')}>
        {(id) => (
          <Input id={id} type="number" className="w-20" value={song.tempo} onChange={onNumber(setTempo)} min={40} max={240} />
        )}
      </Parameter>
    </div>
  );
}

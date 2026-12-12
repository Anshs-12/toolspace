import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { applyGain, gainForPeak, gainToDb, peakOf } from '@/lib/audioEdit';
import { wavBytes } from '@/lib/audioTrim';
import { Button } from '@/components/ui/button';
import { StatusLine } from './shared';
import ToolBar from './ToolBar';
import { AudioDrop, AudioSource, bufferChannels, sampleTone, saveWav, useAudioFile, wavName } from './audioShared';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const TARGETS = [
  { value: '-1', label: 'Loud (-1 dBFS)' },
  { value: '-3', label: 'Balanced (-3 dBFS)' },
  { value: '-6', label: 'Cautious (-6 dBFS)' },
];

export default function NormaliseAudioTool() {
  const { pick, error, busy, take, clear, setError } = useAudioFile();
  const [target, setTarget] = useState('-1');

  const targetDb = Number(target);
  const channels = pick ? bufferChannels(pick.buffer) : null;
  const peak = channels ? peakOf(channels) : 0;
  const gain = channels ? gainForPeak(channels, Number.isFinite(targetDb) ? targetDb : -1) : 0;
  const silent = pick !== null && peak === 0;

  const save = () => {
    if (!pick || !channels) return;
    try {
      saveWav(applyGain(channels, gain), pick.facts.sampleRate, wavName(pick.file.name, '-normalised'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The WAV could not be built');
    }
  };

  useToolRun(pick ? `${target}\u0000${silent ? 'silent' : 'ok'}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(sampleTone());
          } catch {
            toast.error('Couldn’t build the sample tone');
          }
        }}
      />

      {!pick ? (
        <AudioDrop onPick={(file) => void take(file)} />
      ) : (
        <>
          <AudioSource pick={pick} onClear={clear} />
          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Bring the peak to
              <select
                value={TARGETS.some((t) => t.value === target) ? target : ''}
                onChange={(e) => setTarget(e.target.value)}
                aria-label="Target level"
                className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring"
              >
                {!TARGETS.some((t) => t.value === target) && <option value="">{target} dBFS</option>}
                {TARGETS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Or a level (dBFS)
              <input value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Target dBFS" inputMode="decimal" className={field} />
            </label>
            <Button size="sm" onClick={save} disabled={busy || silent}>
              <Download /> Save WAV
            </Button>
          </div>
          <StatusLine tone={silent ? 'warn' : 'muted'}>
            {silent
              ? 'Every sample in this file is zero, so there is no level to lift.'
              : `The loudest sample is at ${gainToDb(peak).toFixed(1)} dBFS, so the whole file goes ${gain >= 1 ? 'up' : 'down'} by ${Math.abs(
                  gainToDb(gain),
                ).toFixed(1)} dB: a WAV of about ${(
                  wavBytes(Math.round(pick.facts.seconds * pick.facts.sampleRate), pick.facts.channels) /
                  1024 /
                  1024
                ).toFixed(1)} MB`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}

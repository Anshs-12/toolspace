import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { changeSpeed, spedFrames } from '@/lib/audioEdit';
import { formatTime, wavBytes } from '@/lib/audioTrim';
import { Button } from '@/components/ui/button';
import { StatusLine } from './shared';
import ToolBar from './ToolBar';
import { AudioDrop, AudioSource, bufferChannels, sampleTone, saveWav, useAudioFile, wavName } from './audioShared';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const STEPS = ['0.75', '1.25', '1.5', '2'];

export default function AudioSpeedTool() {
  const { pick, error, busy, take, clear, setError } = useAudioFile();
  const [factor, setFactor] = useState('1.5');

  const rate = Number(factor);
  const usable = Number.isFinite(rate) && rate >= 0.25 && rate <= 4;
  const newFrames = pick && usable ? spedFrames(Math.round(pick.facts.seconds * pick.facts.sampleRate), rate) : 0;

  const save = () => {
    if (!pick || !usable) return;
    try {
      const channels = changeSpeed(bufferChannels(pick.buffer), rate);
      saveWav(channels, pick.facts.sampleRate, wavName(pick.file.name, `-${rate}x`));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The WAV could not be built');
    }
  };

  useToolRun(pick ? `${factor}\u0000${usable ? 'ok' : 'bad'}` : null);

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
              Speed
              <input value={factor} onChange={(e) => setFactor(e.target.value)} aria-label="Speed" inputMode="decimal" className={field} />
            </label>
            {STEPS.map((step) => (
              <Button key={step} size="sm" variant="outline" onClick={() => setFactor(step)}>
                {step}x
              </Button>
            ))}
            <Button size="sm" onClick={save} disabled={busy || !usable}>
              <Download /> Save WAV
            </Button>
          </div>
          <StatusLine tone={!usable ? 'error' : 'muted'}>
            {!usable
              ? 'Speed takes a number from 0.25 to 4: 2 plays twice as fast, 0.5 twice as slow'
              : `${formatTime(pick.facts.seconds)} at ${rate}x comes out as ${formatTime(newFrames / pick.facts.sampleRate)}, a WAV of about ${(
                  wavBytes(newFrames, pick.facts.channels) /
                  1024 /
                  1024
                ).toFixed(1)} MB. Pitch moves with the speed, so a faster copy sounds higher.`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}

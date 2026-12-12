import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { applyFade } from '@/lib/audioEdit';
import { formatTime, wavBytes } from '@/lib/audioTrim';
import { Button } from '@/components/ui/button';
import { StatusLine } from './shared';
import ToolBar from './ToolBar';
import { AudioDrop, AudioSource, bufferChannels, sampleTone, saveWav, useAudioFile, wavName } from './audioShared';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function FadeAudioTool() {
  const { pick, error, busy, take, clear, setError } = useAudioFile();
  const [fadeIn, setFadeIn] = useState('1');
  const [fadeOut, setFadeOut] = useState('1');

  const inSeconds = Number(fadeIn);
  const outSeconds = Number(fadeOut);
  const usable = Number.isFinite(inSeconds) && Number.isFinite(outSeconds) && inSeconds >= 0 && outSeconds >= 0;
  const tooLong = pick ? inSeconds + outSeconds >= pick.facts.seconds : false;

  const save = () => {
    if (!pick) return;
    try {
      const channels = applyFade(bufferChannels(pick.buffer), pick.facts.sampleRate, inSeconds, outSeconds);
      saveWav(channels, pick.facts.sampleRate, wavName(pick.file.name, '-faded'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The WAV could not be built');
    }
  };

  useToolRun(pick ? `${fadeIn}\u0000${fadeOut}` : null);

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
              Fade in (seconds)
              <input value={fadeIn} onChange={(e) => setFadeIn(e.target.value)} aria-label="Fade in seconds" inputMode="decimal" className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Fade out (seconds)
              <input value={fadeOut} onChange={(e) => setFadeOut(e.target.value)} aria-label="Fade out seconds" inputMode="decimal" className={field} />
            </label>
            <Button size="sm" onClick={save} disabled={busy || !usable || tooLong}>
              <Download /> Save WAV
            </Button>
          </div>
          <StatusLine tone={!usable || tooLong ? 'error' : 'muted'}>
            {!usable
              ? 'Fade lengths are seconds: 0.5 or 2, not a time'
              : tooLong
                ? `The two fades add up to ${(inSeconds + outSeconds).toFixed(2)} s, which is the whole ${formatTime(pick.facts.seconds)} file, so nothing would be left`
                : `Fades the first ${inSeconds.toFixed(2)} s up from silence and the last ${outSeconds.toFixed(2)} s down to it: a WAV of about ${(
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

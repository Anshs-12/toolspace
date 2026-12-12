import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { formatTime, wavBytes } from '@/lib/audioTrim';
import { Button } from '@/components/ui/button';
import { StatusLine } from './shared';
import ToolBar from './ToolBar';
import { AudioDrop, AudioSource, bufferChannels, sampleTone, saveWav, useAudioFile } from './audioShared';
import { useToolRun } from '@/lib/analytics';

export default function AudioToWavTool() {
  const { pick, error, busy, take, clear, setError } = useAudioFile();

  const save = () => {
    if (!pick) return;
    try {
      const base = pick.file.name.replace(/\.[^.]+$/, '');
      saveWav(bufferChannels(pick.buffer), pick.facts.sampleRate, `${base}.wav`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The WAV could not be built');
    }
  };

  useToolRun(pick ? `${pick.facts.channels}\u0000${pick.facts.sampleRate}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(sampleTone(3, 44100, 'sample.mp3'));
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
          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <Button size="sm" onClick={save} disabled={busy}>
              <Download /> Save WAV
            </Button>
          </div>
          <StatusLine tone="muted">
            {`${formatTime(pick.facts.seconds)} of ${pick.facts.channels === 1 ? 'mono' : pick.facts.channels === 2 ? 'stereo' : `${pick.facts.channels}-channel`} audio at ${(
              pick.facts.sampleRate / 1000
            ).toFixed(1)} kHz, written as a 16-bit WAV of about ${(
              wavBytes(Math.round(pick.facts.seconds * pick.facts.sampleRate), pick.facts.channels) /
              1024 /
              1024
            ).toFixed(1)} MB.`}
            {/\.wav$/i.test(pick.file.name) ? ' The file is already a WAV; this rewrites it as plain 16-bit PCM.' : ''}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}

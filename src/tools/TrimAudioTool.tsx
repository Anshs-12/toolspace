import { useEffect, useRef, useState } from 'react';
import { Download, FileUp, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_AUDIO_BYTES, cutBuffer, decodeAudio, encodeWav, formatTime, parseTime, trimFrames, wavBytes, type AudioFacts } from '@/lib/audioTrim';
import { mixToMono, peaks, timeShare } from '@/lib/audioWaveform';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** A three-second tone, built here, so the tool can be tried without a file. */
function tone(seconds = 3, sampleRate = 44100): File {
  const frames = seconds * sampleRate;
  const samples = new Float32Array(frames);
  for (let i = 0; i < frames; i++) samples[i] = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.25;
  const bytes = encodeWav([samples], sampleRate);
  return new File([bytes as unknown as BlobPart], 'tone.wav', { type: 'audio/wav' });
}

/**
 * The whole recording as a waveform, with the part being kept lit. Drawn on a
 * canvas from the decoded samples: no player element, because the page's
 * security policy allows no media source of any kind.
 */
function Waveform({ buffer, start, end }: { buffer: AudioBuffer; start: number; end: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const width = Math.max(120, Math.floor(canvas.clientWidth));
    const height = 64;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width, height);
    const ink = getComputedStyle(canvas).color || '#888';
    const from = timeShare(start, buffer.duration) * width;
    const to = timeShare(end, buffer.duration) * width;
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = ink;
    ctx.fillRect(from, 0, Math.max(1, to - from), height);
    const channels: Float32Array[] = [];
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) channels.push(buffer.getChannelData(channel));
    const folded = peaks(mixToMono(channels), width);
    ctx.globalAlpha = 0.75;
    const middle = height / 2;
    for (let x = 0; x < folded.length; x++) {
      const column = folded[x]!;
      const top = middle - column.max * middle;
      const bottom = middle - column.min * middle;
      ctx.fillRect(x, top, 1, Math.max(1, bottom - top));
    }
  }, [buffer, start, end]);
  return <canvas ref={ref} className="h-16 w-full text-foreground" role="img" aria-label="Waveform, with the part kept shaded" />;
}

export default function TrimAudioTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [facts, setFacts] = useState<AudioFacts | null>(null);
  const [start, setStart] = useState('0:00.000');
  const [end, setEnd] = useState('0:00.000');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      if (picked.size > MAX_AUDIO_BYTES) throw new Error('too big');
      const data = new Uint8Array(await picked.arrayBuffer());
      const decoded = await decodeAudio(data);
      setFacts({ seconds: decoded.duration, sampleRate: decoded.sampleRate, channels: decoded.numberOfChannels });
      setBuffer(decoded);
      setBytes(data);
      setFile(picked);
      setStart('0:00.000');
      setEnd(formatTime(decoded.duration));
    } catch (e) {
      setFile(null);
      setBytes(null);
      setBuffer(null);
      setFacts(null);
      setError(
        (e as Error)?.message === 'too big'
          ? `${picked.name} is over 100 MB; trim it in two passes or use a smaller copy`
          : `${picked.name} is not audio this browser can read. WAV, MP3, M4A, OGG and FLAC usually work; an MP4 or a video file does not.`,
      );
    }
    setBusy(false);
  };

  const startSeconds = parseTime(start);
  const endSeconds = parseTime(end);
  const range = facts && startSeconds !== null && endSeconds !== null ? trimFrames(facts, startSeconds, endSeconds) : null;

  const save = async () => {
    if (!buffer || !facts || !range || !file) return;
    setBusy(true);
    setError(null);
    try {
      const cut = cutBuffer(buffer, startSeconds!, endSeconds!);
      if (!cut) throw new Error('Those times leave nothing to save');
      const wav = encodeWav(cut.channels, cut.facts.sampleRate);
      downloadFile(new Blob([wav as unknown as BlobPart], { type: 'audio/wav' }), `${file.name.replace(/\.[^.]+$/, '')}-trimmed.wav`, 'audio/wav');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The WAV could not be built');
    }
    setBusy(false);
  };

  useToolRun(file ? `${facts?.channels ?? 'x'}\u0000${range ? 'trim' : 'none'}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(tone());
          } catch {
            toast.error('Couldn’t build the sample tone');
          }
        }}
      />

      {!file ? (
        <div className="p-4">
          <div
            onDragOver={(e) => {
              if (![...e.dataTransfer.types].includes('Files')) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
            }}
            onDrop={(e) => {
              e.preventDefault();
              const picked = [...e.dataTransfer.files][0];
              if (picked) void take(picked);
              else toast.error('Drop an audio file');
            }}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center"
          >
            <FileUp className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-[13.5px]">
              Drop an audio file here, or{' '}
              <label className="cursor-pointer font-medium underline underline-offset-4">
                choose a file
                <input
                  type="file"
                  accept="audio/*,.mp3,.m4a,.wav,.ogg,.oga,.flac,.aac,.opus,.webm"
                  className="sr-only"
                  aria-label="Choose an audio file"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (picked) void take(picked);
                  }}
                />
              </label>
            </p>
            <p className="font-mono text-[11.5px] text-faint">WAV, MP3, M4A, OGG or FLAC · read on your device</p>
            <div className="mt-1 flex justify-center">
              <LinkInput onFile={take} hint="Paste a direct link to an audio file." />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="audio-source">
            <span>
              {file.name} · {formatTime(facts!.seconds)} · {(facts!.sampleRate / 1000).toFixed(1)} kHz · {facts!.channels === 1 ? 'mono' : facts!.channels === 2 ? 'stereo' : `${facts!.channels} channels`}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another file" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="border-b px-4 py-3">
            <Waveform buffer={buffer!} start={startSeconds ?? 0} end={endSeconds ?? facts!.seconds} />
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Start
              <input value={start} onChange={(e) => setStart(e.target.value)} aria-label="Start" className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              End
              <input value={end} onChange={(e) => setEnd(e.target.value)} aria-label="End" className={field} />
            </label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setStart('0:00.000');
                setEnd(formatTime(facts!.seconds));
              }}
            >
              <RotateCcw /> The whole file
            </Button>
            <Button size="sm" onClick={() => void save()} disabled={busy || !range}>
              <Download /> Save WAV
            </Button>
          </div>

          <StatusLine tone={!range ? 'error' : 'muted'}>
            {startSeconds === null || endSeconds === null
              ? 'Start and End take a time like 1:23.5 or 83.5'
              : !range
                ? 'Those times leave nothing to save: End has to come after Start'
                : `Keeps ${formatTime(startSeconds)} to ${formatTime(endSeconds)}: ${(range.frames / facts!.sampleRate).toFixed(3)} s, a WAV of about ${(wavBytes(range.frames, facts!.channels) / 1024 / 1024).toFixed(1)} MB`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}

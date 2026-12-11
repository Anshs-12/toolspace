import { useEffect, useRef, useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_AUDIO_BYTES, decodeAudio, formatTime, type AudioFacts } from '@/lib/audioTrim';
import { mixToMono, peaks } from '@/lib/audioWaveform';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';

const STYLES = [
  { value: 'bars', label: 'Bars' },
  { value: 'filled', label: 'Filled' },
] as const;

const COLOURS = [
  { value: 'ink', label: 'Black' },
  { value: 'grey', label: 'Grey' },
  { value: 'blue', label: 'Blue' },
] as const;

const BACKDROPS = [
  { value: 'transparent', label: 'Transparent' },
  { value: 'white', label: 'White' },
] as const;

const INKS: Record<(typeof COLOURS)[number]['value'], string> = { ink: '#111111', grey: '#8a8a8a', blue: '#1d4ed8' };

const field =
  'h-9 w-[92px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** Draws the waveform into a canvas of the size asked for. */
function draw(canvas: HTMLCanvasElement, samples: Float32Array, width: number, height: number, style: 'bars' | 'filled', ink: string, backdrop: string) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  if (backdrop === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  const folded = peaks(samples, width);
  const middle = height / 2;
  ctx.fillStyle = ink;
  if (style === 'filled') {
    ctx.beginPath();
    ctx.moveTo(0, middle);
    folded.forEach((column, x) => ctx.lineTo(x, middle - column.max * middle * 0.96));
    for (let x = folded.length - 1; x >= 0; x--) ctx.lineTo(x, middle - folded[x]!.min * middle * 0.96);
    ctx.closePath();
    ctx.fill();
    return;
  }
  for (let x = 0; x < folded.length; x++) {
    const column = folded[x]!;
    const top = middle - column.max * middle * 0.96;
    const bottom = middle - column.min * middle * 0.96;
    ctx.fillRect(x, top, 1, Math.max(1, bottom - top));
  }
}

export default function AudioWaveformTool() {
  const [file, setFile] = useState<File | null>(null);
  const [facts, setFacts] = useState<AudioFacts | null>(null);
  const [samples, setSamples] = useState<Float32Array | null>(null);
  const [width, setWidth] = useState('1200');
  const [height, setHeight] = useState('300');
  const [style, setStyle] = useState<(typeof STYLES)[number]['value']>('bars');
  const [colour, setColour] = useState<(typeof COLOURS)[number]['value']>('ink');
  const [backdrop, setBackdrop] = useState<(typeof BACKDROPS)[number]['value']>('transparent');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);

  const outWidth = Math.min(4000, Math.max(120, Math.round(Number(width) || 1200)));
  const outHeight = Math.min(2000, Math.max(60, Math.round(Number(height) || 300)));

  useEffect(() => {
    if (!preview.current || !samples) return;
    draw(preview.current, samples, 900, Math.round((900 * outHeight) / outWidth), style, INKS[colour], backdrop);
  }, [samples, outWidth, outHeight, style, colour, backdrop]);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      if (picked.size > MAX_AUDIO_BYTES) throw new Error('too big');
      const data = new Uint8Array(await picked.arrayBuffer());
      const decoded = await decodeAudio(data);
      const channels: Float32Array[] = [];
      for (let channel = 0; channel < decoded.numberOfChannels; channel++) channels.push(decoded.getChannelData(channel));
      setSamples(mixToMono(channels));
      setFacts({ seconds: decoded.duration, sampleRate: decoded.sampleRate, channels: decoded.numberOfChannels });
      setFile(picked);
    } catch (e) {
      setFile(null);
      setSamples(null);
      setFacts(null);
      setError((e as Error)?.message === 'too big' ? `${picked.name} is over 100 MB` : `${picked.name} is not audio this browser can read. WAV, MP3, M4A, OGG and FLAC usually work.`);
    }
    setBusy(false);
  };

  const save = async () => {
    if (!samples || !file) return;
    setBusy(true);
    setError(null);
    try {
      const canvas = document.createElement('canvas');
      draw(canvas, samples, outWidth, outHeight, style, INKS[colour], backdrop);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((result) => resolve(result), 'image/png'));
      if (!blob) throw new Error('The picture could not be made');
      downloadFile(blob, `${file.name.replace(/\.[^.]+$/, '')}-waveform.png`, 'image/png');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The picture could not be made');
    }
    setBusy(false);
  };

  useToolRun(file ? `${style}\u0000${colour}\u0000${backdrop}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            const sampleRate = 44100;
            const frames = sampleRate * 4;
            const tone = new Float32Array(frames);
            for (let i = 0; i < frames; i++) tone[i] = Math.sin((2 * Math.PI * 220 * i) / sampleRate) * (0.15 + 0.6 * (i / frames));
            const { encodeWav } = await import('@/lib/audioTrim');
            await take(new File([encodeWav([tone], sampleRate) as unknown as BlobPart], 'tone.wav', { type: 'audio/wav' }));
          } catch {
            toast.error('Couldn’t build the sample');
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
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="waveform-source">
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
            <canvas ref={preview} className="h-auto w-full rounded-lg border" style={{ aspectRatio: `${outWidth} / ${outHeight}` }} role="img" aria-label="Waveform preview" />
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Width, px
              <input value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width" inputMode="numeric" className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Height, px
              <input value={height} onChange={(e) => setHeight(e.target.value)} aria-label="Height" inputMode="numeric" className={field} />
            </label>
            <Choice label="Style" value={style} onChange={setStyle} options={[...STYLES]} />
            <Choice label="Colour" value={colour} onChange={setColour} options={[...COLOURS]} />
            <Choice label="Background" value={backdrop} onChange={setBackdrop} options={[...BACKDROPS]} />
            <Button size="sm" onClick={() => void save()} disabled={busy}>
              <Download /> Save PNG
            </Button>
          </div>

          <StatusLine tone="muted">{`A ${outWidth} × ${outHeight} PNG of the whole recording, drawn from ${samples!.length.toLocaleString()} samples`}</StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}

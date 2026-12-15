import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LinkInput, StatusLine } from './shared';
import { encodeGif, type GifFrame } from '@/lib/gif';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[100px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const MAX_BYTES = 200 * 1024 * 1024;
const MAX_FRAMES = 120;
const ACCEPT = 'video/*,.mp4,.m4v,.mov,.webm,.ogv';

export default function GifTool() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [fps, setFps] = useState('10');
  const [width, setWidth] = useState('480');
  const [start, setStart] = useState('0');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [gif, setGif] = useState<{ url: string; bytes: number; frames: number; seconds: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const drop = useRef<HTMLInputElement | null>(null);

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );

  useEffect(
    () => () => {
      if (gif) URL.revokeObjectURL(gif.url);
    },
    [gif],
  );

  const take = (picked: File | undefined) => {
    if (!picked) return;
    if (picked.size > MAX_BYTES) {
      setError('That clip is over 200 MB. A GIF is made from a few seconds, so trim the clip first.');
      return;
    }
    setError(null);
    setGif(null);
    setStart('0');
    setEnd('');
    setFile(picked);
    setDuration(0);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(picked);
    });
  };

  const clear = () => {
    setFile(null);
    setDuration(0);
    setGif(null);
    setError(null);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  };

  const seekTo = (v: HTMLVideoElement, seconds: number) =>
    new Promise<void>((resolve) => {
      // Seeking to the time it is already at fires no event, which would hang the run.
      if (Math.abs(v.currentTime - seconds) < 0.001) {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        v.removeEventListener('seeked', done);
        resolve();
      };
      v.addEventListener('seeked', done);
      // A clip that never fires seeked must not stall the whole set.
      setTimeout(done, 2000);
      v.currentTime = seconds;
    });

  const make = async () => {
    const v = video.current;
    if (!v || !duration) return;
    const rate = Number(fps);
    const targetWidth = Number(width);
    const from = Number(start);
    const to = Number(end === '' ? duration : end);
    if (!Number.isFinite(rate) || rate < 1 || rate > 30) {
      setError('Frames per second must be between 1 and 30. Ten is a good balance for a GIF.');
      return;
    }
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || from < 0) {
      setError(`Type a start and an end inside the clip: 0 to ${duration.toFixed(2)} seconds.`);
      return;
    }
    const span = to - from;
    const count = Math.min(Math.round(span * rate), MAX_FRAMES);
    if (count < 1) {
      setError('That range is too short for one frame. Make it longer, or raise the frame rate.');
      return;
    }
    setBusy(true);
    setError(null);
    if (gif) URL.revokeObjectURL(gif.url);
    setGif(null);
    try {
      const aspect = v.videoHeight / v.videoWidth;
      const w = Math.max(2, Math.round(targetWidth));
      const h = Math.max(2, Math.round(w * aspect));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('This browser could not draw the frames');
      const frames: GifFrame[] = [];
      const step = span / count;
      for (let i = 0; i < count; i++) {
        await seekTo(v, from + i * step);
        ctx.drawImage(v, 0, 0, w, h);
        frames.push({ pixels: ctx.getImageData(0, 0, w, h).data });
      }
      const bytes = encodeGif(frames, { width: w, height: h, delayCs: Math.max(2, Math.round(100 / rate)) });
      setGif({
        url: URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: 'image/gif' })),
        bytes: bytes.length,
        frames: count,
        seconds: span,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The GIF could not be built');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!gif || !file) return;
    const link = document.createElement('a');
    link.href = gif.url;
    link.download = `${file.name.replace(/\.[^.]+$/, '')}.gif`;
    link.click();
  };

  useToolRun(file ? `${fps}\u0000${width}\u0000${start}\u0000${end}` : null);

  return (
    <>
      {!file ? (
        <div
          className="flex flex-col items-center gap-3 border-b px-4 py-10 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            take(e.dataTransfer.files[0]);
          }}
        >
          <p className="text-[15px]">Drop a clip here, or</p>
          <Button onClick={() => drop.current?.click()}>
            Choose a video <Download className="rotate-180" />
          </Button>
          <p className="max-w-[46ch] text-[13px] text-muted-foreground">
            MP4, MOV or WebM from your device, up to 200 MB. A few seconds makes a sensible GIF; the clip is read in this tab and never uploaded.
          </p>
          <input
            ref={drop}
            type="file"
            accept={ACCEPT}
            className="hidden"
            aria-label="Choose a video file"
            onChange={(e) => take(e.target.files?.[0])}
          />

          <LinkInput onFile={take} />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 border-b px-4 py-2 text-[13px]">
            <span className="truncate font-mono">{file.name}</span>
            <button onClick={clear} aria-label="Remove the clip" className="text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Frames a second
              <input value={fps} onChange={(e) => setFps(e.target.value)} aria-label="Frames per second" inputMode="numeric" className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Width (px)
              <input value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width in pixels" inputMode="numeric" className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              From (s)
              <input value={start} onChange={(e) => setStart(e.target.value)} aria-label="Start in seconds" inputMode="decimal" className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              To (s)
              <input
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                placeholder={duration ? duration.toFixed(2) : ''}
                aria-label="End in seconds"
                inputMode="decimal"
                className={field}
              />
            </label>
            <Button onClick={() => void make()} disabled={busy || !duration}>
              <Download /> {busy ? 'Reading frames…' : 'Make the GIF'}
            </Button>
          </div>

          <video
            ref={video}
            src={url ?? undefined}
            className="hidden"
            playsInline
            muted
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          />

          {gif ? (
            <div className="flex flex-wrap items-center gap-4 border-b px-4 py-4">
              <img src={gif.url} alt="The GIF just made" className="max-h-[240px] rounded-lg border" />
              <div className="flex flex-col items-start gap-2 text-[13px]">
                <span>
                  {gif.frames} frames, {gif.seconds.toFixed(2)} s, {(gif.bytes / 1024).toFixed(0)} KB
                </span>
                <Button variant="outline" size="sm" onClick={save}>
                  <Download /> Save the GIF
                </Button>
              </div>
            </div>
          ) : null}

          <StatusLine tone="muted">
            {busy
              ? 'Stepping through the clip a frame at a time and compressing each one. A few seconds of video takes a few seconds.'
              : `A GIF holds 256 colours and no sound, so it is much bigger than the clip for the same length: a few seconds at ${width || '480'} px is usually the right size. Up to ${MAX_FRAMES} frames.`}
          </StatusLine>
        </>
      )}

      {error ? <StatusLine tone="error">{error}</StatusLine> : null}
    </>
  );
}

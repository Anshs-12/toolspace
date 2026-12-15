import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LinkInput, StatusLine } from './shared';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const MAX_BYTES = 200 * 1024 * 1024;
const MAX_FRAMES = 60;
const ACCEPT = 'video/*,.mp4,.m4v,.mov,.webm,.ogv';

interface Frame {
  seconds: number;
  url: string;
  width: number;
  height: number;
}

export default function FramesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [interval, setIntervalSeconds] = useState('1');
  const [frames, setFrames] = useState<Frame[]>([]);
  const [busy, setBusy] = useState(false);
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
      frames.forEach((f) => URL.revokeObjectURL(f.url));
    },
    [frames],
  );

  const take = (picked: File | undefined) => {
    if (!picked) return;
    if (picked.size > MAX_BYTES) {
      setError('That clip is over 200 MB. A shorter clip is quicker to read and gives the same frames.');
      return;
    }
    setError(null);
    setFrames([]);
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
    setFrames([]);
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

  const extract = async () => {
    const v = video.current;
    const step = Number(interval);
    if (!v || !duration || !Number.isFinite(step) || step <= 0) {
      setError('Type how many seconds apart the frames should be, for example 1 or 0.5.');
      return;
    }
    const times: number[] = [];
    for (let t = 0; t < duration && times.length < MAX_FRAMES; t += step) times.push(Number(t.toFixed(3)));
    if (times.length === 0) times.push(0);
    setBusy(true);
    setError(null);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const made: Frame[] = [];
    try {
      for (const seconds of times) {
        await seekTo(v, seconds);
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        if (!ctx) throw new Error('This browser could not draw the frames');
        ctx.drawImage(v, 0, 0);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('A frame could not be encoded');
        made.push({ seconds, url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height });
      }
      setFrames((old) => {
        old.forEach((f) => URL.revokeObjectURL(f.url));
        return made;
      });
    } catch (e) {
      made.forEach((f) => URL.revokeObjectURL(f.url));
      setError(e instanceof Error ? e.message : 'The frames could not be read');
    } finally {
      setBusy(false);
    }
  };

  const save = (frame: Frame) => {
    const link = document.createElement('a');
    link.href = frame.url;
    link.download = `${(file?.name ?? 'frame').replace(/\.[^.]+$/, '')}-${frame.seconds.toFixed(2)}s.png`;
    link.click();
  };

  useToolRun(file ? `${interval}\u0000${frames.length}` : null);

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
            MP4, MOV or WebM from your device, up to 200 MB. The clip is read in this tab and never uploaded.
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
              Seconds between frames
              <input
                value={interval}
                onChange={(e) => setIntervalSeconds(e.target.value)}
                aria-label="Seconds between frames"
                inputMode="decimal"
                className={field}
              />
            </label>
            <Button onClick={() => void extract()} disabled={busy || !duration}>
              <Download /> {busy ? 'Reading frames…' : 'Extract frames'}
            </Button>
            <span className="text-[13px] text-muted-foreground">
              {duration ? `${duration.toFixed(2)} s of video, at most ${MAX_FRAMES} frames` : 'Reading the clip…'}
            </span>
          </div>

          <video
            ref={video}
            src={url ?? undefined}
            className="hidden"
            playsInline
            muted
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          />

          {frames.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 px-4 py-4 sm:grid-cols-3 lg:grid-cols-4">
              {frames.map((frame) => (
                <figure key={frame.seconds} className="flex flex-col gap-2 rounded-lg border p-2">
                  <img src={frame.url} alt={`Frame at ${frame.seconds.toFixed(2)} seconds`} className="w-full rounded" />
                  <figcaption className="flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
                    <span className="font-mono">{frame.seconds.toFixed(2)} s</span>
                    <span>
                      {frame.width}×{frame.height}
                    </span>
                  </figcaption>
                  <Button variant="outline" size="sm" onClick={() => save(frame)}>
                    <Download /> Save PNG
                  </Button>
                </figure>
              ))}
            </div>
          ) : null}

          <StatusLine tone="muted">
            {frames.length
              ? `${frames.length} frames at their original size, saved as PNG. Each Save button downloads one file; the browser may ask before saving several.`
              : 'Pick a clip, choose how far apart the frames should be, then extract. The frames come out at the video\'s own resolution.'}
          </StatusLine>
        </>
      )}

      {error ? <StatusLine tone="error">{error}</StatusLine> : null}
    </>
  );
}

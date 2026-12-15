import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LinkInput, StatusLine } from './shared';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** WhatsApp takes static stickers at 512 px on the long side, as WebP. */
const STICKER_SIZE = 512;
const MAX_BYTES = 200 * 1024 * 1024;
const ACCEPT = 'video/*,.mp4,.m4v,.mov,.webm,.ogv';

export default function StickerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const video = useRef<HTMLVideoElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const drop = useRef<HTMLInputElement | null>(null);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const take = (picked: File | undefined) => {
    if (!picked) return;
    if (picked.size > MAX_BYTES) {
      setError('That clip is over 200 MB. A short clip is all a sticker needs.');
      return;
    }
    setError(null);
    setFile(picked);
    setTime(0);
    setDuration(0);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(picked);
    });
  };

  const clear = () => {
    setFile(null);
    setDuration(0);
    setTime(0);
    setError(null);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  };

  /** Draws the frame at the current time into a square canvas, centre-cropped. */
  const drawFrame = () => {
    const v = video.current;
    const c = canvas.current;
    if (!v || !c || !v.videoWidth) return;
    const side = Math.min(v.videoWidth, v.videoHeight);
    const sx = (v.videoWidth - side) / 2;
    const sy = (v.videoHeight - side) / 2;
    c.width = STICKER_SIZE;
    c.height = STICKER_SIZE;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);
    ctx.drawImage(v, sx, sy, side, side, 0, 0, STICKER_SIZE, STICKER_SIZE);
  };

  const seek = (next: number) => {
    const v = video.current;
    if (!v || !Number.isFinite(next)) return;
    const clamped = Math.max(0, Math.min(next, duration || next));
    v.currentTime = clamped;
    setTime(clamped);
  };

  const save = async () => {
    const c = canvas.current;
    if (!c || !file) return;
    setSaving(true);
    try {
      drawFrame();
      const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/webp', 0.92));
      if (!blob) throw new Error('The sticker could not be encoded');
      const name = `${file.name.replace(/\.[^.]+$/, '')}-sticker.webp`;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The sticker could not be built');
    } finally {
      setSaving(false);
    }
  };

  useToolRun(file ? `${time.toFixed(2)}` : null);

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
          <p className="text-[15px]">Drop a short clip here, or</p>
          <Button onClick={() => drop.current?.click()}>
            Choose a video <Download className="rotate-180" />
          </Button>
          <p className="max-w-[46ch] text-[13px] text-muted-foreground">
            MP4, MOV or WebM from your device, up to 200 MB. The clip plays from your own machine; nothing is uploaded.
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

          <div className="grid gap-4 border-b px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex flex-col gap-2">
              <video
                ref={video}
                src={url ?? undefined}
                className="w-full rounded-lg border bg-black"
                playsInline
                muted
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setDuration(v.duration || 0);
                  setTime(0);
                  drawFrame();
                }}
                onSeeked={drawFrame}
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={Math.max(duration, 0.1)}
                  step={0.05}
                  value={time}
                  aria-label="Frame position in seconds"
                  onChange={(e) => seek(Number(e.target.value))}
                  className="min-w-[160px] flex-1"
                />
                <input
                  value={time.toFixed(2)}
                  aria-label="Time in seconds"
                  inputMode="decimal"
                  onChange={(e) => seek(Number(e.target.value))}
                  className={field}
                />
                <Button variant="outline" size="sm" onClick={() => seek(time - 0.1)}>
                  -0.1 s
                </Button>
                <Button variant="outline" size="sm" onClick={() => seek(time + 0.1)}>
                  +0.1 s
                </Button>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <canvas ref={canvas} width={STICKER_SIZE} height={STICKER_SIZE} className="size-[160px] rounded-lg border bg-[repeating-conic-gradient(#0001_0%_25%,transparent_0%_50%)] bg-[length:16px_16px]" />
              <Button onClick={() => void save()} disabled={saving || !duration}>
                <Download /> Save sticker
              </Button>
            </div>
          </div>

          <StatusLine tone="muted">
            {duration
              ? `Frame at ${time.toFixed(2)} s of ${duration.toFixed(2)} s, cut to a ${STICKER_SIZE}×${STICKER_SIZE} square from the middle and saved as WebP.`
              : 'Reading the clip…'}
          </StatusLine>
        </>
      )}

      {error ? (
        <StatusLine tone="error">{error}</StatusLine>
      ) : null}
    </>
  );
}

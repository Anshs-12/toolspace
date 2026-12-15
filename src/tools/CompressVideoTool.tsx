import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LinkInput, StatusLine } from './shared';
import { useToolRun } from '@/lib/analytics';

/** Resolves when playback reaches `seconds`, or after `ceilingMs` if it never does. */
function waitUntil(v: HTMLVideoElement, seconds: number, ceilingMs: number) {
  return new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      v.removeEventListener('timeupdate', onTime);
      clearTimeout(guard);
      resolve();
    };
    const onTime = () => {
      if (v.currentTime >= seconds || v.ended) finish();
    };
    v.addEventListener('timeupdate', onTime);
    // timeupdate rather than requestAnimationFrame: a background or headless tab
    // stops painting, and a frame-driven loop then never finishes.
    const guard = setTimeout(finish, Math.max(3000, ceilingMs));
  });
}

/** KB below a megabyte, so a small clip does not read "0.0 MB from 0.0 MB". */
function size(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const MAX_BYTES = 200 * 1024 * 1024;
const ACCEPT = 'video/*,.mp4,.m4v,.mov,.webm,.ogv';

type Capturable = HTMLVideoElement & { captureStream?: (fps?: number) => MediaStream };

const PRESETS = [
  { id: 'light', label: 'Smaller (720p, 1.5 Mbit/s)', height: 720, bitrate: 1_500_000 },
  { id: 'balanced', label: 'Balanced (720p, 3 Mbit/s)', height: 720, bitrate: 3_000_000 },
  { id: 'sharp', label: 'Sharper (1080p, 6 Mbit/s)', height: 1080, bitrate: 6_000_000 },
] as const;

function recorderType(): string | undefined {
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return candidates.find((type) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type));
}

export default function CompressVideoTool() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [preset, setPreset] = useState<(typeof PRESETS)[number]['id']>('balanced');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; bytes: number; before: number } | null>(null);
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
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );

  const take = (picked: File | undefined) => {
    if (!picked) return;
    if (picked.size > MAX_BYTES) {
      setError('That clip is over 200 MB. Compress a shorter section, or trim it first.');
      return;
    }
    setError(null);
    setResult(null);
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
    setResult(null);
    setError(null);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  };

  const compress = async () => {
    const v = video.current;
    if (!v || !duration) return;
    const chosen = PRESETS.find((p) => p.id === preset) ?? PRESETS[1];
    const type = recorderType();
    const source = v as Capturable;
    if (!type || typeof source.captureStream !== 'function') {
      setError('This browser cannot record a clip in the tab. Chrome, Edge and Firefox can; Safari cannot.');
      return;
    }
    setBusy(true);
    setError(null);
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);
    try {
      v.currentTime = 0;
      const stream = source.captureStream!(30);
      const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: chosen.bitrate });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const finished = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });
      recorder.start();
      await v.play();
      await waitUntil(v, duration - 0.02, duration * 1000 + 5000);
      v.pause();
      recorder.stop();
      await finished;
      const blob = new Blob(chunks, { type: 'video/webm' });
      if (blob.size === 0) throw new Error('The browser recorded nothing. Try a different clip.');
      setResult({ url: URL.createObjectURL(blob), bytes: blob.size, before: file?.size ?? 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The clip could not be compressed');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!result || !file) return;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = `${file.name.replace(/\.[^.]+$/, '')}-smaller.webm`;
    link.click();
  };

  useToolRun(file ? preset : null);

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
            MP4, MOV or WebM from your device, up to 200 MB. The clip is played and re-recorded in this tab, so nothing is uploaded.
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

          <video ref={video} src={url ?? undefined} className="max-h-[320px] w-full border-b bg-black" controls playsInline onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)} />

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Target
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value as (typeof PRESETS)[number]['id'])}
                aria-label="Compression target"
                className="h-9 rounded-lg border bg-background px-2 text-[14px]"
              >
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <Button onClick={() => void compress()} disabled={busy || !duration}>
              <Download /> {busy ? 'Re-recording…' : 'Compress the clip'}
            </Button>
            <span className="text-[13px] text-muted-foreground">
              {duration ? `${duration.toFixed(2)} s long, ${size(file?.size ?? 0)} now` : 'Reading the clip…'}
            </span>
          </div>

          {result ? (
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <span className="text-[13px]">
                {size(result.bytes)} from {size(result.before)}, WebM
              </span>
              <Button variant="outline" size="sm" onClick={save}>
                <Download /> Save the clip
              </Button>
            </div>
          ) : null}

          <StatusLine tone="muted">
            {busy
              ? 'Playing the whole clip and recording it again. Leave the tab in front until it finishes.'
              : 'Compressing re-records the clip at a lower bitrate, so it takes as long as the clip plays and the picture gets softer. A clip already smaller than the target may come out bigger; the page shows both sizes before you save.'}
          </StatusLine>
        </>
      )}

      {error ? <StatusLine tone="error">{error}</StatusLine> : null}
    </>
  );
}

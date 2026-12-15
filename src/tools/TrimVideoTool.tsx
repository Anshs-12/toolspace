import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LinkInput, StatusLine } from './shared';
import { useToolRun } from '@/lib/analytics';

const field =
  'h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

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

const MAX_BYTES = 200 * 1024 * 1024;
const ACCEPT = 'video/*,.mp4,.m4v,.mov,.webm,.ogv';

/** captureStream is not in the DOM typings yet; every current browser has it. */
type Capturable = HTMLVideoElement & { captureStream?: (fps?: number) => MediaStream };

/** The best container this browser will record, preferring VP9 then VP8. */
function recorderType(): string | undefined {
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return candidates.find((type) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type));
}

export default function TrimVideoTool() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState('0');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; bytes: number; seconds: number } | null>(null);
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
      setError('That clip is over 200 MB. Trim it in two passes, or start from a smaller file.');
      return;
    }
    setError(null);
    setResult(null);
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
    setResult(null);
    setError(null);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  };

  const trim = async () => {
    const v = video.current;
    if (!v || !duration) return;
    const from = Number(start);
    const to = Number(end === '' ? duration : end);
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || from < 0 || to > duration + 0.05) {
      setError(`Type a start and an end inside the clip: 0 to ${duration.toFixed(2)} seconds, with the end after the start.`);
      return;
    }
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
      v.currentTime = from;
      const stream = source.captureStream!(30);
      const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const finished = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });
      recorder.start();
      await v.play();
      await waitUntil(v, to, (to - from) * 1000 + 5000);
      v.pause();
      recorder.stop();
      await finished;
      const blob = new Blob(chunks, { type: 'video/webm' });
      if (blob.size === 0) throw new Error('The browser recorded nothing. Try a different clip.');
      setResult({ url: URL.createObjectURL(blob), bytes: blob.size, seconds: to - from });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The clip could not be trimmed');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!result || !file) return;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = `${file.name.replace(/\.[^.]+$/, '')}-trimmed.webm`;
    link.click();
  };

  useToolRun(file ? `${start}\u0000${end}` : null);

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
            MP4, MOV or WebM from your device, up to 200 MB. The clip is played and re-recorded inside this tab, so nothing is uploaded.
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
              Start (seconds)
              <input value={start} onChange={(e) => setStart(e.target.value)} aria-label="Start in seconds" inputMode="decimal" className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              End (seconds)
              <input
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                placeholder={duration ? duration.toFixed(2) : ''}
                aria-label="End in seconds"
                inputMode="decimal"
                className={field}
              />
            </label>
            <Button onClick={() => void trim()} disabled={busy || !duration}>
              <Download /> {busy ? 'Recording…' : 'Trim the clip'}
            </Button>
            <span className="text-[13px] text-muted-foreground">{duration ? `${duration.toFixed(2)} s long` : 'Reading the clip…'}</span>
          </div>

          {result ? (
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <span className="text-[13px]">
                {result.seconds.toFixed(2)} s recorded, {(result.bytes / 1024).toFixed(0)} KB, WebM
              </span>
              <Button variant="outline" size="sm" onClick={save}>
                <Download /> Save the clip
              </Button>
            </div>
          ) : null}

          <StatusLine tone="muted">
            {busy
              ? 'Playing the part you chose and recording it as it plays. Leave the tab open until it finishes.'
              : 'Trimming re-records the clip in real time, so it takes as long as the part you keep. The result is WebM at about 4 Mbit/s: smaller than the original and slightly softer, because it is re-encoded rather than cut.'}
          </StatusLine>
        </>
      )}

      {error ? <StatusLine tone="error">{error}</StatusLine> : null}
    </>
  );
}

import '@/lib/copyFeedback';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { CircleAlert, CircleCheck, Copy, Download, FolderOpen, Link2, Trash2, TriangleAlert } from 'lucide-react';
import { checkJson, type JsonCheck } from '@/lib/json';
import { parseJson, scanJson, type JsonScan } from '@/lib/jsonValue';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useSaved } from './saved';

/** Inputs above this size are parsed after a short pause instead of on every keystroke. */
const LARGE_INPUT = 200_000;
const MAX_FILE_BYTES = 50 * 1024 * 1024;

export type Parsed =
  | { status: 'empty' }
  | { status: 'valid'; value: unknown; scan: JsonScan }
  | { status: 'invalid'; check: Extract<JsonCheck, { status: 'invalid' }> };

/** JSON text plus its parsed value (or the error), re-parsed as the text changes. Saved in this browser (see saved.ts). */
export function useJsonInput(initial = '') {
  const [text, setText] = useSaved('input', initial);
  const [settled, setSettled] = useState(text);

  useEffect(() => {
    if (text.length < LARGE_INPUT) {
      setSettled(text);
      return;
    }
    const t = setTimeout(() => setSettled(text), 250);
    return () => clearTimeout(t);
  }, [text]);

  const parsed = useMemo<Parsed>(() => {
    if (!settled.trim()) return { status: 'empty' };
    try {
      const value = parseJson(settled);
      return { status: 'valid', value, scan: scanJson(settled) };
    } catch {
      const check = checkJson(settled);
      return check.status === 'invalid'
        ? { status: 'invalid', check }
        : { status: 'invalid', check: { status: 'invalid', message: 'Invalid JSON', line: null, column: null } };
    }
  }, [settled]);

  return { text, setText, parsed };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const byteLength = (s: string) => new TextEncoder().encode(s).length;

/** Reads a dropped or picked file as text, refusing files over 50 MB. */
export async function readTextFile(file: File): Promise<string | null> {
  if (file.size > MAX_FILE_BYTES) {
    toast.error(`${file.name} is larger than 50 MB`);
    return null;
  }
  return file.text();
}

/**
 * A labelled box holding an editor, with actions in its header. With `onFile`,
 * a text file dropped anywhere on the box is read (locally) into the input.
 */
export function Panel({
  title,
  meta,
  actions,
  children,
  className,
  onFile,
}: {
  title: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  onFile?: (text: string) => void;
}) {
  const [over, setOver] = useState(false);
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');
  const drop = onFile
    ? {
        onDragOverCapture: (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          setOver(true);
        },
        onDragLeave: (e: React.DragEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
        },
        onDropCapture: async (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          // The file replaces the input; the editor mustn't also insert it
          e.preventDefault();
          e.stopPropagation();
          setOver(false);
          const file = e.dataTransfer.files[0];
          if (!file) return;
          const text = await readTextFile(file);
          if (text != null) onFile(text);
        },
      }
    : {};
  return (
    <div className={cn('relative flex min-w-0 flex-col', className)} {...drop}>
      {over && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center border-2 border-dashed border-foreground/40 bg-background/80 text-[13px] font-medium" aria-hidden="true">
          Drop the file to open it
        </div>
      )}
      <div className="flex h-11 items-center gap-2 border-b px-3">
        <span className="font-mono text-[12.5px] text-muted-foreground">{title}</span>
        {meta && <span className="font-mono text-[11.5px] text-faint tabular-nums">{meta}</span>}
        <div className="ml-auto flex items-center gap-0.5">{actions}</div>
      </div>
      {children}
    </div>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="size-7 text-muted-foreground" aria-label={label} onClick={onClick} disabled={disabled}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Open (or clear) the input; files are read locally. */
export function InputActions({
  onLoad,
  onClear,
  canClear,
  accept = '.json,application/json,text/plain',
}: {
  onLoad: (text: string) => void;
  onClear: () => void;
  canClear: boolean;
  /** File types offered in the picker. */
  accept?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Loads a pasted link as if it had been opened from the device. The fetch runs
   * here in the tab, straight to the site hosting the file, so the file never
   * passes through a server of ours. A site that refuses the read says so.
   */
  async function loadFromLink(event: React.FormEvent) {
    event.preventDefault();
    const raw = value.trim();
    if (!raw) return;
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      setError('That is not a link. Paste the whole address, starting with https://');
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      setError('Only http and https links can be loaded.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url.href, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
      if (!res.ok) {
        setError(`That link answered ${res.status}. Open it in a tab to check it, then open the file instead.`);
        return;
      }
      const name = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || 'from-link');
      const text = await readTextFile(new File([await res.blob()], name, { type: res.headers.get('content-type') ?? '' }));
      if (text == null) return;
      onLoad(text);
      setValue('');
      setLinkOpen(false);
    } catch {
      setError('That site will not let a page read its file, so the link cannot be loaded here. Open it, save the file, and open that instead.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="relative">
        <IconButton label="Load from a link" onClick={() => (setLinkOpen((was) => !was), setError(null))}>
          <Link2 />
        </IconButton>
        {linkOpen && (
          <form
            onSubmit={loadFromLink}
            className="absolute top-full right-0 z-30 mt-1.5 w-[min(340px,calc(100vw-2rem))] rounded-lg border bg-popover p-2 shadow-lg"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="url"
                value={value}
                autoFocus
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
                placeholder="https://…"
                aria-label="Link to a file"
                className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 font-mono text-[12.5px] outline-none focus-visible:border-ring"
              />
              <Button type="submit" size="sm" variant="outline" disabled={busy || !value.trim()}>
                {busy ? 'Loading…' : 'Load'}
              </Button>
            </div>
            <p role={error ? 'alert' : undefined} className={error ? 'mt-1.5 text-[12px] text-del' : 'mt-1.5 text-[11.5px] text-muted-foreground'}>
              {error ?? 'Fetched straight from that site into this tab.'}
            </p>
          </form>
        )}
      </div>
      <IconButton label="Open a file" onClick={() => inputRef.current?.click()}>
        <FolderOpen />
      </IconButton>
      <IconButton label="Clear" onClick={onClear} disabled={!canClear}>
        <Trash2 />
      </IconButton>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={accept}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const text = await readTextFile(file);
          if (text != null) onLoad(text);
        }}
      />
    </>
  );
}

/**
 * A link field for tools that take a file: paste a direct link to an mp4, webm,
 * mov, gif, webp, png or jpg and it is fetched straight into this tab as a File,
 * exactly as if it had been picked from the device. The request goes from the
 * browser to the site hosting the file, so the file never passes through a server
 * of ours. Many sites (X and Instagram among them) refuse that read, and then the
 * only honest answer is to say so and ask for the file instead.
 */
export function LinkInput({
  onFile,
  hint = 'Paste a direct link to the file (mp4, webm, mov, gif, webp, png, jpg).',
}: {
  onFile: (file: File) => void;
  hint?: string;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(event: React.FormEvent) {
    event.preventDefault();
    const raw = value.trim();
    if (!raw) return;
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      setError('That is not a link. Paste the whole address, starting with https://');
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      setError('Only http and https links can be loaded.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url.href, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
      if (!res.ok) {
        setError(`That link answered ${res.status}. Open it in a tab to check it, then drop the file here.`);
        return;
      }
      const blob = await res.blob();
      const name = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || 'from-link');
      onFile(new File([blob], name, { type: blob.type }));
      setValue('');
    } catch {
      // A CORS refusal and a dead link both land here, and neither can be told apart from the page
      setError('That site will not let a page read its file, so the link cannot be loaded here. Open it, save the file, and drop it in instead.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={load} className="flex w-full max-w-[46ch] flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Link2 className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="url"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            placeholder="https://…"
            aria-label="Link to a file"
            className="h-9 w-full rounded-lg border bg-background pr-2 pl-8 font-mono text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </div>
        <Button type="submit" variant="outline" disabled={busy || !value.trim()}>
          {busy ? 'Loading…' : 'Load link'}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-left text-[12.5px] text-del">
          {error}
        </p>
      ) : (
        <p className="text-left text-[12px] text-muted-foreground">{hint} It is fetched straight from that site into this tab.</p>
      )}
    </form>
  );
}

/** Copy text, with a toast either way. */
export async function copyText(text: string, what = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(what);
  } catch {
    toast.error('Clipboard unavailable');
  }
}

/** Save text or bytes as a file. */
export function downloadFile(data: BlobPart, fileName: string, mime: string) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Copy and download buttons for an output. `bom` starts the downloaded file with a UTF-8 byte order mark (for Excel). */
export function OutputActions({ text, fileName, mime, bom = false }: { text: string; fileName: string; mime: string; bom?: boolean }) {
  return (
    <>
      <IconButton
        label="Copy"
        disabled={!text}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            toast.success('Copied');
          } catch {
            toast.error('Clipboard unavailable');
          }
        }}
      >
        <Copy />
      </IconButton>
      <IconButton
        label={`Download ${fileName}`}
        disabled={!text}
        onClick={() => {
          const url = URL.createObjectURL(new Blob(bom ? ['\uFEFF', text] : [text], { type: `${mime};charset=utf-8` }));
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 0);
        }}
      >
        <Download />
      </IconButton>
    </>
  );
}

/** A one-line status under a tool's options: neutral, success or error, with an optional action. */
export function StatusLine({
  tone,
  children,
  action,
  label = 'Status',
}: {
  tone: 'muted' | 'ok' | 'error' | 'warn';
  children: React.ReactNode;
  action?: React.ReactNode;
  label?: string;
}) {
  const Icon = tone === 'ok' ? CircleCheck : tone === 'error' ? CircleAlert : tone === 'warn' ? TriangleAlert : null;
  const color = { muted: 'text-faint', ok: 'text-add', error: 'text-del', warn: 'text-amber-700 dark:text-amber-400' }[tone];
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2 font-mono text-[12.5px]" aria-live="polite" aria-label={label}>
      <span className={cn('inline-flex items-center gap-1.5', color)}>
        {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
        {children}
      </span>
      {action}
    </div>
  );
}

/** Things about valid JSON that the tools can't keep as written. */
function warnings(scan: JsonScan): string[] {
  const out: string[] = [];
  if (scan.duplicateCount) {
    const d = scan.duplicates[0]!;
    const more = scan.duplicateCount > 1 ? ` (and ${scan.duplicateCount - 1} more)` : '';
    out.push(`Duplicate key ${JSON.stringify(d.key)} at line ${d.line}, column ${d.column}${more}: only the last value is kept`);
  }
  if (scan.reorderedKeys) out.push('Number-like keys ("1", "42") are listed first in their object; browsers always order them that way');
  return out;
}

/** One-line status under the toolbar: valid / empty / the error with its position. */
export function JsonStatusLine({
  parsed,
  onJump,
  validNote,
}: {
  parsed: Parsed;
  onJump?: (line: number, column: number) => void;
  validNote?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2 font-mono text-[12.5px]" aria-live="polite" aria-label="JSON status">
      {parsed.status === 'empty' && <span className="text-faint">Paste JSON, open a file, or load the example.</span>}
      {parsed.status === 'valid' && (
        <>
          <span className="inline-flex items-center gap-1.5 text-add">
            <CircleCheck className="size-3.5" aria-hidden="true" /> Valid JSON
          </span>
          {validNote && <span className="text-muted-foreground">{validNote}</span>}
          {warnings(parsed.scan).map((w) => (
            <span key={w} className="inline-flex basis-full items-start gap-1.5 text-amber-700 dark:text-amber-400">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> {w}
            </span>
          ))}
        </>
      )}
      {parsed.status === 'invalid' && (
        <>
          <span className="inline-flex items-center gap-1.5 text-del">
            <CircleAlert className="size-3.5" aria-hidden="true" />
            {parsed.check.message}
            {parsed.check.line != null && ` at line ${parsed.check.line}, column ${parsed.check.column}`}
          </span>
          {onJump && parsed.check.line != null && (
            <Button variant="outline" size="xs" onClick={() => onJump(parsed.check.line!, parsed.check.column ?? 1)}>
              Go to error
            </Button>
          )}
        </>
      )}
    </div>
  );
}

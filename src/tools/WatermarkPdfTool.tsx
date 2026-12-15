import { useState } from 'react';
import { Download, FileUp, ImageUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageCount } from '@/lib/pdfMerge';
import { addWatermark, type WatermarkAngle, type WatermarkColour, type WatermarkLayout } from '@/lib/pdfWatermark';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const KINDS = [
  { value: 'text', label: 'Text' },
  { value: 'image', label: 'Logo image' },
] as const;

const COLOURS: { value: WatermarkColour; label: string }[] = [
  { value: 'grey', label: 'Grey' },
  { value: 'black', label: 'Black' },
  { value: 'red', label: 'Red' },
  { value: 'blue', label: 'Blue' },
];

const ANGLES: { value: string; label: string }[] = [
  { value: '45', label: 'Diagonal' },
  { value: '0', label: 'Level' },
  { value: '90', label: 'Up the page' },
];

const LAYOUTS: { value: WatermarkLayout; label: string }[] = [
  { value: 'centre', label: 'One, in the middle' },
  { value: 'tile', label: 'Repeated across the page' },
];

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const small =
  'h-9 w-[74px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function WatermarkPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [kind, setKind] = useSaved<(typeof KINDS)[number]['value']>('kind', 'text', (v) => KINDS.some((k) => k.value === v));
  const [text, setText] = useSaved('text', 'CONFIDENTIAL');
  const [size, setSize] = useSaved('size', '48');
  const [colour, setColour] = useSaved<WatermarkColour>('colour', 'grey', (v) => COLOURS.some((c) => c.value === v));
  const [opacity, setOpacity] = useSaved('opacity', '20');
  const [angle, setAngle] = useSaved('angle', '45', (v) => ANGLES.some((a) => a.value === v));
  const [layout, setLayout] = useSaved<WatermarkLayout>('layout', 'centre', (v) => LAYOUTS.some((l) => l.value === v));
  const [scale, setScale] = useSaved('scale', '50');
  const [logo, setLogo] = useState<{ name: string; bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      setPageCount(await pdfPageCount(data));
      setFile(picked);
      setBytes(data);
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const takeLogo = async (picked: File) => {
    const mime = picked.type === 'image/png' ? 'image/png' : picked.type === 'image/jpeg' ? 'image/jpeg' : null;
    if (!mime) {
      toast.error('A logo has to be a PNG or a JPEG');
      return;
    }
    setLogo({ name: picked.name, bytes: new Uint8Array(await picked.arrayBuffer()), mime });
  };

  const words = text.trim();
  const ready = kind === 'text' ? words.length > 0 : logo !== null;

  const save = async () => {
    if (!bytes || !file || !ready) return;
    setBusy(true);
    setError(null);
    try {
      const out =
        kind === 'text'
          ? await addWatermark(bytes, {
              kind: 'text',
              text: words,
              size: Number(size),
              colour,
              opacity: Number(opacity) / 100,
              angle: Number(angle) as WatermarkAngle,
              layout,
            })
          : await addWatermark(bytes, {
              kind: 'image',
              image: logo!.bytes,
              mime: logo!.mime,
              scale: Number(scale) / 100,
              opacity: Number(opacity) / 100,
              layout,
            });
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-watermarked.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be built');
    }
    setBusy(false);
  };

  const marks = layout === 'tile' ? 12 : 1;

  useToolRun(file ? `${kind}\u0000${layout}\u0000${angle}\u0000${colour}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('report.pdf', 5));
          } catch {
            toast.error('Couldn’t build the sample PDF');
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
              const picked = [...e.dataTransfer.files].find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
              if (picked) void take(picked);
              else toast.error('Drop a PDF file');
            }}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center"
          >
            <FileUp className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-[13.5px]">
              Drop a PDF here, or{' '}
              <label className="cursor-pointer font-medium underline underline-offset-4">
                choose a file
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  aria-label="Choose a PDF"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (picked) void take(picked);
                  }}
                />
              </label>
            </p>
            <LinkInput onFile={take} hint="Paste a direct link to a PDF." />
            <p className="font-mono text-[11.5px] text-faint">PDF only · read on your device</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="watermark-source">
            <span>
              {file.name} · {pageCount.toLocaleString()} page{pageCount === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <Choice label="Mark" value={kind} onChange={setKind} options={[...KINDS]} />
            {kind === 'text' ? (
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
                Words
                <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Words" placeholder="CONFIDENTIAL" className={field} />
              </label>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[13px]">
                  <ImageUp className="size-4" aria-hidden="true" />
                  {logo ? logo.name : 'Choose a PNG or JPEG'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="sr-only"
                    aria-label="Choose a logo"
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      e.target.value = '';
                      if (picked) void takeLogo(picked);
                    }}
                  />
                </label>
                {logo && (
                  <IconButton label="Remove the logo" onClick={() => setLogo(null)}>
                    <X />
                  </IconButton>
                )}
              </div>
            )}
            <Button size="sm" onClick={() => void save()} disabled={busy || !ready}>
              <Download /> Save PDF
            </Button>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            {kind === 'text' ? (
              <>
                <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
                  Size
                  <input value={size} onChange={(e) => setSize(e.target.value)} aria-label="Size" inputMode="numeric" className={small} />
                </label>
                <Choice label="Colour" value={colour} onChange={setColour} options={COLOURS} />
                <Choice label="Turn" value={angle} onChange={setAngle} options={ANGLES} />
              </>
            ) : (
              <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
                Width, % of the page
                <input value={scale} onChange={(e) => setScale(e.target.value)} aria-label="Width" inputMode="numeric" className={small} />
              </label>
            )}
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Opacity, %
              <input value={opacity} onChange={(e) => setOpacity(e.target.value)} aria-label="Opacity" inputMode="numeric" className={small} />
            </label>
            <Choice label="How many" value={layout} onChange={setLayout} options={LAYOUTS} />
          </div>

          <StatusLine tone={ready ? 'muted' : 'error'}>
            {!ready
              ? kind === 'text'
                ? 'Type the words to repeat on every page'
                : 'Choose a PNG or JPEG for the logo'
              : kind === 'text'
                ? `Writes "${words}" ${marks === 1 ? 'in the middle of' : `${marks} times across`} all ${pageCount} page${pageCount === 1 ? '' : 's'}, at ${Math.max(0, Math.min(100, Math.round(Number(opacity))))}% opacity`
                : `Places the logo ${marks === 1 ? 'in the middle of' : `${marks} times across`} all ${pageCount} page${pageCount === 1 ? '' : 's'}, at ${Math.max(0, Math.min(100, Math.round(Number(scale))))}% of the page width`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}

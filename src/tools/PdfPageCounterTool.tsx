import { useState } from 'react';
import { FileUp, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { buildImagePdf } from '@/lib/pdfImages';
import { pointsToIn, pointsToMm, readPdfInfo, sheetName, type PdfInfo } from '@/lib/pdfInfo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { canvasOf, ctx2d } from './imageShared';
import { IconButton, StatusLine, formatBytes } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';

const MAX_BYTES = 100 * 1024 * 1024;
/** Per-page rows shown before the list is summarised instead. */
const PAGE_ROWS = 40;

interface Item {
  id: number;
  name: string;
  size: number;
  info: PdfInfo | null;
  error: string | null;
}

let nextId = 1;

/** A real three-page PDF, made here so the tool can be tried without finding a file. */
async function samplePdf(): Promise<File> {
  const pictures = [
    { width: 600, height: 400, color: '#0f766e' },
    { width: 400, height: 600, color: '#7c2d12' },
    { width: 500, height: 500, color: '#1e3a8a' },
  ];
  const images = [];
  for (const picture of pictures) {
    const canvas = canvasOf(picture.width, picture.height);
    const ctx = ctx2d(canvas);
    ctx.fillStyle = picture.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '40px sans-serif';
    ctx.fillText(`${picture.width} × ${picture.height}`, 20, 60);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/jpeg', 0.9));
    images.push({ data: new Uint8Array(await blob.arrayBuffer()), width: picture.width, height: picture.height, components: 3 as const });
  }
  const pdf = buildImagePdf(images, { size: 'a4', orientation: 'auto', margin: 0, title: 'toolspace sample' });
  return new File([pdf as unknown as BlobPart], 'sample.pdf', { type: 'application/pdf' });
}

export default function PdfPageCounterTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  const add = async (files: File[]) => {
    setBusy(true);
    for (const file of files) {
      const id = nextId++;
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} is larger than 100 MB`);
        continue;
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const info = await readPdfInfo(bytes);
        setItems((list) => [...list, { id, name: file.name, size: file.size, info, error: null }]);
      } catch (e) {
        setItems((list) => [...list, { id, name: file.name, size: file.size, info: null, error: e instanceof Error ? e.message : 'This file could not be read' }]);
      }
    }
    setBusy(false);
  };

  const total = items.reduce((n, i) => n + (i.info?.pageCount ?? 0), 0);
  useToolRun(items.length ? items.map((i) => `${i.name}:${i.info?.pageCount ?? 0}:${i.info?.version ?? ''}`).join('\u0000') : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await add([await samplePdf()]);
          } catch {
            toast.error('Couldn’t build the sample PDF');
          }
        }}
      />

      <div className="p-4">
        <div
          onDragOver={(e) => {
            if (![...e.dataTransfer.types].includes('Files')) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(e) => {
            e.preventDefault();
            const files = [...e.dataTransfer.files].filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
            if (files.length) void add(files);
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
                multiple
                className="sr-only"
                aria-label="Choose a PDF"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = '';
                  if (files.length) void add(files);
                }}
              />
            </label>
          </p>
          <p className="font-mono text-[11.5px] text-faint">PDF only · up to 100 MB · read on your device</p>
        </div>
      </div>

      {items.length > 1 && (
        <StatusLine tone="ok">
          {items.length} files · {total.toLocaleString()} pages in total
        </StatusLine>
      )}
      {busy && <StatusLine tone="muted">Reading…</StatusLine>}

      {items.map((item) => (
        <section key={item.id} className="border-t" aria-label={item.name} data-testid="pdf-file">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14.5px] font-medium" title={item.name}>
                {item.name}
              </p>
              <p className="font-mono text-[12px] text-muted-foreground">
                {formatBytes(item.size)}
                {item.info && ` · PDF ${item.info.version}`}
                {item.info && ` · ${item.info.pageCount.toLocaleString()} page${item.info.pageCount === 1 ? '' : 's'}`}
              </p>
            </div>
            <IconButton label={`Remove ${item.name}`} onClick={() => setItems((list) => list.filter((i) => i.id !== item.id))}>
              <X />
            </IconButton>
          </div>

          {item.error && <StatusLine tone="error">{item.error}</StatusLine>}

          {item.info && <Report info={item.info} />}
        </section>
      ))}

      {items.length > 0 && (
        <div className="border-t p-4">
          <Button variant="ghost" size="sm" onClick={() => setItems([])}>
            <Trash2 /> Clear
          </Button>
        </div>
      )}
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9.5rem_minmax(0,1fr)] gap-2 py-1.5 text-[13px]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Report({ info }: { info: PdfInfo }) {
  const sheets = info.sizes.map((size) => {
    const name = sheetName(size.width, size.height);
    const turn = size.width > size.height ? 'landscape' : 'portrait';
    return { ...size, name, turn };
  });
  const shown = info.pages.slice(0, PAGE_ROWS);

  return (
    <div className="px-4 pb-4">
      <dl className="divide-y border-t">
        <Row label="Pages">{info.pageCount.toLocaleString()}</Row>
        <Row label="Page sizes">
          {sheets.length === 0 ? (
            <span className="text-faint">Not stated in the file</span>
          ) : (
            <ul className="space-y-0.5">
              {sheets.map((size) => (
                <li key={`${size.width}x${size.height}`} className="font-mono text-[12.5px]">
                  {size.count} × {size.width.toFixed(1)} × {size.height.toFixed(1)} pt
                  {' · '}
                  {pointsToMm(size.width).toFixed(0)} × {pointsToMm(size.height).toFixed(0)} mm
                  {' · '}
                  {pointsToIn(size.width).toFixed(2)} × {pointsToIn(size.height).toFixed(2)} in
                  {size.name && <span className="text-muted-foreground"> · {size.name} {size.turn}</span>}
                </li>
              ))}
            </ul>
          )}
        </Row>
        <Row label="PDF version">{info.version}</Row>
        <Row label="Encrypted">
          {info.encrypted ? 'Yes: some tools cannot open it without the password' : 'No'}
        </Row>
        <Row label="Linearized">{info.linearized ? 'Yes: built to open before it finishes downloading' : 'No'}</Row>
        <Row label="Tagged">{info.tagged ? 'Yes: it carries reading order for screen readers' : 'No'}</Row>
        <Row label="PDF/A">{info.pdfa ? `PDF/A-${info.pdfa}` : 'Not stated'}</Row>
        <Row label="XMP metadata">{info.xmp ? 'Present' : 'None'}</Row>
        <Row label="Title">{info.metadata.title ?? <span className="text-faint">Not set</span>}</Row>
        <Row label="Author">{info.metadata.author ?? <span className="text-faint">Not set</span>}</Row>
        <Row label="Subject">{info.metadata.subject ?? <span className="text-faint">Not set</span>}</Row>
        <Row label="Keywords">{info.metadata.keywords ?? <span className="text-faint">Not set</span>}</Row>
        <Row label="Creator">{info.metadata.creator ?? <span className="text-faint">Not set</span>}</Row>
        <Row label="Producer">{info.metadata.producer ?? <span className="text-faint">Not set</span>}</Row>
        <Row label="Created">{info.metadata.created ?? <span className="text-faint">Not set</span>}</Row>
        <Row label="Modified">{info.metadata.modified ?? <span className="text-faint">Not set</span>}</Row>
      </dl>

      {info.pages.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full max-w-xl text-[13px]" aria-label="Every page">
            <caption className="pb-1 text-left font-mono text-[12px] text-muted-foreground">
              every page{info.pages.length > PAGE_ROWS && `, first ${PAGE_ROWS} of ${info.pages.length}`}
            </caption>
            <thead>
              <tr className="border-b text-left font-mono text-[11.5px] text-faint">
                <th className="py-1.5 pr-4 font-normal">page</th>
                <th className="py-1.5 pr-4 font-normal">size (pt)</th>
                <th className="py-1.5 pr-4 font-normal">sheet</th>
                <th className="py-1.5 font-normal">rotation</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((page, i) => {
                const name = sheetName(page.width, page.height);
                return (
                  <tr key={i} className={cn('font-mono tabular-nums')}>
                    <td className="py-1 pr-4">{i + 1}</td>
                    <td className="py-1 pr-4">
                      {page.width.toFixed(1)} × {page.height.toFixed(1)}
                    </td>
                    <td className="py-1 pr-4 text-muted-foreground">{name ?? '—'}</td>
                    <td className="py-1">{page.rotation ? `${page.rotation}°` : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

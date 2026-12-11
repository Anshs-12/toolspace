import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { FIT_DPI, MARGINS, buildImagePdf, deflate, isJpeg, readJpeg, rgbaToRgb, type MarginName, type Orientation, type PageChoice, type PdfImage } from '@/lib/pdfImages';
import type { GridFit } from '@/lib/pdfGrid';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Choice, ImageDrop, blobToDataUrl, canvasOf, ctx2d, decodeImage, sampleFile } from './imageShared';
import { IconButton, StatusLine, downloadFile, formatBytes } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

/** Browsers run out of memory on the pixels of anything much larger than this. */
const MAX_PIXELS = 40_000_000;

const SIZES: { value: PageChoice; label: string }[] = [
  { value: 'a4', label: 'A4' },
  { value: 'letter', label: 'Letter' },
  { value: 'legal', label: 'Legal' },
  { value: 'fit', label: 'Fit image' },
];
const ORIENTATIONS: { value: Orientation; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
];
const GRID_FITS: { value: GridFit; label: string }[] = [
  { value: 'fit', label: 'Fit' },
  { value: 'fill', label: 'Fill' },
];
/** The ceiling a page can hold usefully; on A4 a 16 × 16 cell is about 12 mm wide. */
const MAX_CELLS = 16;
const cellCount = (n: number) => Math.min(MAX_CELLS, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)));

const MARGIN_CHOICES: { value: MarginName; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'small', label: '0.25in' },
  { value: 'large', label: '0.5in' },
];

interface Item {
  id: number;
  file: File;
  /** Thumbnail, read locally. */
  url: string;
  width: number;
  height: number;
  image: PdfImage;
  /** Whether the file went in byte for byte, or as its pixels. */
  how: 'as-is' | 'pixels';
  why: string | null;
}

let nextId = 1;

/** Reads one picture into the form the PDF needs, without losing anything it can keep. */
async function encode(file: File): Promise<{ image: PdfImage; width: number; height: number; how: 'as-is' | 'pixels'; why: string | null }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const jpeg = isJpeg(bytes) ? readJpeg(bytes) : null;
  if (jpeg && !jpeg.progressive && jpeg.orientation === 1 && (jpeg.components === 1 || jpeg.components === 3)) {
    return {
      image: { data: bytes, width: jpeg.width, height: jpeg.height, components: jpeg.components, filter: 'DCTDecode' },
      width: jpeg.width,
      height: jpeg.height,
      how: 'as-is',
      why: null,
    };
  }
  const why = !jpeg
    ? 'not a JPEG, so its pixels are stored'
    : jpeg.progressive
      ? 'a progressive JPEG, so its pixels are stored'
      : jpeg.orientation !== 1
        ? `rotated by its EXIF tag (${jpeg.orientation}), so it is stored upright`
        : 'a CMYK JPEG, so its pixels are stored';
  const bmp = await decodeImage(file);
  try {
    if (bmp.width * bmp.height > MAX_PIXELS) {
      throw new Error(`${file.name} is ${Math.round((bmp.width * bmp.height) / 1e6)} megapixels; this browser can’t hold that many pixels at once`);
    }
    const canvas = canvasOf(bmp.width, bmp.height);
    const ctx = ctx2d(canvas);
    // PDF has no transparency here: anything see-through becomes white
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    return {
      image: { data: await deflate(rgbaToRgb(rgba)), width: bmp.width, height: bmp.height, components: 3, filter: 'FlateDecode' },
      width: bmp.width,
      height: bmp.height,
      how: 'pixels',
      why,
    };
  } finally {
    bmp.close();
  }
}

export default function ImageToPdfTool() {
  const [size, setSize] = useSaved<PageChoice>('size', 'a4', (v) => SIZES.some((s) => s.value === v));
  const [orientation, setOrientation] = useSaved<Orientation>('orientation', 'auto', (v) => ORIENTATIONS.some((o) => o.value === v));
  const [margin, setMargin] = useSaved<MarginName>('margin', 'none', (v) => MARGIN_CHOICES.some((m) => m.value === v));
  const [columns, setColumns] = useSaved('columns', 1);
  const [rows, setRows] = useSaved('rows', 1);
  const [gridFit, setGridFit] = useSaved<GridFit>('gridFit', 'fit', (v) => v === 'fit' || v === 'fill');
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  const add = async (files: File[]) => {
    setBusy(true);
    for (const file of files) {
      try {
        const encoded = await encode(file);
        const url = await blobToDataUrl(file);
        setItems((list) => [...list, { id: nextId++, file, url, ...encoded }]);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : `${file.name} couldn’t be read`);
      }
    }
    setBusy(false);
  };

  const move = (id: number, by: -1 | 1) =>
    setItems((list) => {
      const at = list.findIndex((i) => i.id === id);
      const to = at + by;
      if (at < 0 || to < 0 || to >= list.length) return list;
      const next = [...list];
      const [moved] = next.splice(at, 1);
      next.splice(to, 0, moved!);
      return next;
    });

  const remove = (id: number) => setItems((list) => list.filter((i) => i.id !== id));

  const cols = cellCount(columns);
  const rowCount = cellCount(rows);
  const perPage = cols * rowCount;
  const gridOn = size !== 'fit' && perPage > 1;

  const pdf = useMemo(
    () =>
      items.length
        ? buildImagePdf(items.map((i) => i.image), {
            size,
            orientation,
            margin: MARGINS[margin],
            grid: size !== 'fit' && perPage > 1 ? { columns: cols, rows: rowCount, fit: gridFit } : undefined,
          })
        : null,
    [items, size, orientation, margin, cols, rowCount, perPage, gridFit],
  );
  const blob = useMemo(() => (pdf ? new Blob([pdf as unknown as BlobPart], { type: 'application/pdf' }) : null), [pdf]);
  const name = items.length > 1 ? 'images.pdf' : items[0] ? `${items[0].file.name.replace(/\.[^.]+$/, '')}.pdf` : 'images.pdf';

  useToolRun(pdf ? `${items.length}\u0000${size}\u0000${orientation}\u0000${margin}\u0000${cols}x${rowCount}\u0000${pdf.length}` : null);

  const kept = items.filter((i) => i.how === 'as-is').length;
  const pixels = items.length - kept;
  const fit = size === 'fit';

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await add([
              await sampleFile('sunset.jpg', 1600, 1000, 'jpeg', 0.95),
              await sampleFile('portrait.png', 900, 1400, 'png'),
            ]);
          } catch {
            toast.error('Couldn’t draw the example images');
          }
        }}
      >
        <Choice label="Page size" value={size} onChange={setSize} options={SIZES} />
        <Choice label="Orientation" value={orientation} onChange={setOrientation} options={ORIENTATIONS} disabled={fit} />
        <Choice label="Margin" value={margin} onChange={setMargin} options={MARGIN_CHOICES} disabled={fit} />
        {!fit && (
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              Columns
              <input
                type="number"
                min={1}
                max={MAX_CELLS}
                value={cols}
                aria-label="Columns"
                onChange={(e) => setColumns(cellCount(Number(e.target.value)))}
                className="h-8 w-14 rounded-lg border bg-background px-2 font-mono text-[13px]"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              Rows
              <input
                type="number"
                min={1}
                max={MAX_CELLS}
                value={rowCount}
                aria-label="Rows"
                onChange={(e) => setRows(cellCount(Number(e.target.value)))}
                className="h-8 w-14 rounded-lg border bg-background px-2 font-mono text-[13px]"
              />
            </label>
            <Choice label="In each cell" value={gridFit} onChange={setGridFit} options={GRID_FITS} disabled={perPage === 1} />
          </div>
        )}
      </ToolBar>

      {fit ? (
        <StatusLine tone="muted">
          Each page is cut to its image at {FIT_DPI} dots per inch, so a 960 × 960 picture makes a 10 × 10 inch page.
        </StatusLine>
      ) : gridOn ? (
        <StatusLine tone="muted">
          {cols} × {rowCount} = {perPage} pictures per page, in reading order.{' '}
          {gridFit === 'fit' ? 'Fit keeps each whole picture inside its cell.' : 'Fill covers the cell and crops whatever overflows, so there are no gaps.'}
          {perPage >= 100 && ' At this size a cell is about 12 mm wide on A4.'}
        </StatusLine>
      ) : (
        <StatusLine tone="muted">Pictures are centred on the sheet and scaled to fit, never stretched.</StatusLine>
      )}

      <div className="p-4">
        <ImageDrop multiple onFiles={(f) => void add(f)} hint="JPG, PNG or WebP · several at once · stays on your device" compact={items.length > 0} />
      </div>

      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" aria-label="PDF">
            <span>
              {items.length} picture{items.length === 1 ? '' : 's'} · {Math.ceil(items.length / (gridOn ? perPage : 1))} page
              {Math.ceil(items.length / (gridOn ? perPage : 1)) === 1 ? '' : 's'}
              {blob && ` · ${formatBytes(blob.size)}`}
            </span>
            <span className="text-muted-foreground">
              {kept} copied in as {kept === 1 ? 'it is' : 'they are'}
              {pixels > 0 && ` · ${pixels} stored as pixels`}
            </span>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" onClick={() => blob && downloadFile(blob, name, 'application/pdf')} disabled={!blob}>
                <Download /> Download PDF
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setItems([])} disabled={busy}>
                <Trash2 /> Clear
              </Button>
            </div>
          </div>

          <ul className="divide-y" aria-label="Pages">
            {items.map((it, i) => (
              <li key={it.id} className="flex items-center gap-3 p-3" data-testid="pdf-page">
                <span className="w-6 text-right font-mono text-[12.5px] text-faint tabular-nums">{i + 1}</span>
                <img src={it.url} alt={`Page ${i + 1}, ${it.file.name}`} className="h-16 w-16 shrink-0 rounded-md border bg-muted object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium" title={it.file.name}>
                    {it.file.name}
                  </p>
                  <p className="font-mono text-[12px] text-muted-foreground">
                    {it.width} × {it.height} · {formatBytes(it.file.size)}
                    {it.how === 'as-is' ? ' · copied in unchanged' : ` · ${it.why}`}
                  </p>
                </div>
                <div className={cn('flex items-center gap-0.5', items.length === 1 && 'hidden')}>
                  <IconButton label={`Move ${it.file.name} up`} onClick={() => move(it.id, -1)} disabled={i === 0}>
                    <ArrowUp />
                  </IconButton>
                  <IconButton label={`Move ${it.file.name} down`} onClick={() => move(it.id, 1)} disabled={i === items.length - 1}>
                    <ArrowDown />
                  </IconButton>
                </div>
                <IconButton label={`Remove ${it.file.name}`} onClick={() => remove(it.id)}>
                  <X />
                </IconButton>
              </li>
            ))}
          </ul>
        </>
      )}
      {busy && <StatusLine tone="muted">Reading the pictures…</StatusLine>}
      {blob && blob.size > 50 * 1024 * 1024 && (
        <StatusLine tone="warn">This PDF is over 50 MB. Some viewers will struggle to open it; fewer or smaller pictures will help.</StatusLine>
      )}
    </>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Download, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { cleanName, inspect, strip, withExampleExif } from '@/lib/imageMeta';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile, formatBytes } from './shared';
import ToolBar from './ToolBar';
import { ImageDrop, sampleFile } from './imageShared';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

interface Item {
  id: number;
  name: string;
  type: string;
  bytes: Uint8Array;
  url: string;
}
let nextId = 1;

const ORIENT: Record<number, string> = { 1: 'normal', 2: 'mirrored', 3: 'rotated 180°', 4: 'flipped', 5: 'transposed', 6: 'rotated 90° clockwise', 7: 'transversed', 8: 'rotated 90° counter-clockwise' };

export default function ExifTool() {
  const [keepOrientation, setKeep] = useSaved('keepOrientation', true, (v) => typeof v === 'boolean');
  const [items, setItems] = useState<Item[]>([]);

  const add = async (files: File[]) => {
    for (const file of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const info = inspect(bytes);
      if ('error' in info) {
        toast.error(`${file.name}: ${info.error}`);
        continue;
      }
      setItems((l) => [...l, { id: nextId++, name: file.name, type: file.type, bytes, url: URL.createObjectURL(file) }]);
    }
  };

  useEffect(() => () => items.forEach((i) => URL.revokeObjectURL(i.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(
    () =>
      items.map((it) => {
        const info = inspect(it.bytes);
        const out = strip(it.bytes, keepOrientation);
        return { it, info, out };
      }),
    [items, keepOrientation],
  );
  useToolRun(rows.length ? rows.map((r) => `${r.it.id}:${'error' in r.out ? 'x' : r.out.bytes.length}`).join(',') : null);

  const remove = (id: number) =>
    setItems((l) => {
      const gone = l.find((i) => i.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return l.filter((i) => i.id !== id);
    });
  const clear = () => {
    items.forEach((i) => URL.revokeObjectURL(i.url));
    setItems([]);
  };
  const download = (r: (typeof rows)[number]) => {
    if ('error' in r.out) return;
    downloadFile(r.out.bytes as BlobPart, cleanName(r.it.name), r.it.type || 'application/octet-stream');
  };
  const downloadAll = async () => {
    for (const r of rows) {
      download(r);
      await new Promise((res) => setTimeout(res, 350));
    }
  };

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            const f = await sampleFile('example-photo.jpg', 800, 500, 'jpeg', 0.9);
            const bytes = withExampleExif(new Uint8Array(await f.arrayBuffer()));
            await add([new File([bytes as BlobPart], 'example-photo.jpg', { type: 'image/jpeg' })]);
          } catch {
            toast.error('Couldn’t make the example image');
          }
        }}
      >
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <input type="checkbox" checked={keepOrientation} onChange={(e) => setKeep(e.target.checked)} />
          keep the rotation tag so photos stay upright
        </label>
      </ToolBar>
      <div className="p-4">
        <ImageDrop multiple accept="image/jpeg,image/png" onFiles={(f) => void add(f)} hint="JPG or PNG · several at once · stays on your device" compact={items.length > 0} />
      </div>
      <StatusLine tone="muted">The picture itself is not re-encoded, so quality does not change. The file is copied without the metadata blocks listed below.</StatusLine>
      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]">
            <span>
              {items.length} {items.length === 1 ? 'image' : 'images'}
            </span>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" onClick={() => void downloadAll()}>
                <Download /> Download all
              </Button>
              <Button variant="ghost" size="sm" onClick={clear}>
                <Trash2 /> Clear
              </Button>
            </div>
          </div>
          <ul className="divide-y" aria-label="Images">
            {rows.map(({ it, info, out }) => (
              <li key={it.id} className="grid gap-3 p-4 md:grid-cols-[10rem_minmax(0,1fr)]" data-testid="exif-item">
                <img src={it.url} alt={it.name} className="h-32 w-full rounded-lg border bg-muted object-contain" />
                <div className="min-w-0 space-y-2">
                  <div className="flex items-start gap-2">
                    <p className="min-w-0 flex-1 truncate text-[14px] font-medium" title={it.name}>
                      {it.name}
                    </p>
                    <IconButton label={`Remove ${it.name}`} onClick={() => remove(it.id)}>
                      <X />
                    </IconButton>
                  </div>
                  {'error' in info ? (
                    <p className="text-[13px] text-del">{info.error}</p>
                  ) : (
                    <>
                      <div className="text-[13px]">
                        <p className="mb-1 text-muted-foreground">Found in this file</p>
                        {info.fields.length === 0 && !info.hasXmp && info.other.length === 0 && !info.hasExif ? (
                          <p className="font-mono text-[12.5px]">No metadata found.</p>
                        ) : (
                          <ul className="space-y-0.5 font-mono text-[12.5px]">
                            {info.fields.map((f, i) => (
                              <li key={i}>
                                {f.label}: {f.value}
                              </li>
                            ))}
                            {info.orientation && <li>Rotation: {ORIENT[info.orientation]}</li>}
                            {info.hasXmp && <li>XMP block</li>}
                            {info.other.map((o, i) => (
                              <li key={`o${i}`}>{o}</li>
                            ))}
                            {info.hasExif && info.fields.length === 0 && !info.orientation && <li>Exif block with no common fields</li>}
                          </ul>
                        )}
                      </div>
                      {'error' in out ? (
                        <p className="text-[13px] text-del">{out.error}</p>
                      ) : (
                        <>
                          <p className="font-mono text-[12.5px] text-muted-foreground" aria-label="Size change">
                            {formatBytes(it.bytes.length)} → {formatBytes(out.bytes.length)}
                            {out.keptOrientation ? ` · kept rotation tag (${ORIENT[out.keptOrientation]})` : ''}
                          </p>
                          <Button variant="outline" size="sm" onClick={() => download({ it, info, out })}>
                            <Download /> Download {cleanName(it.name)}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="px-4 py-3 text-[12px] text-faint">
        This removes Exif, XMP, Photoshop/IPTC blocks and comments from JPEG files, and text notes, the time chunk and Exif from PNG files. Other parts of the file, such as the colour profile, stay. Metadata can also sit in the file name or in the picture itself, which this does not touch. WebP, HEIC and TIFF are not supported. Runs in your browser; nothing is uploaded.
      </p>
    </>
  );
}

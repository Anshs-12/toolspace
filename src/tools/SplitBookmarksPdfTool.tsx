import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { readBookmarks, sectionRanges, splitAtBookmarks, type Section } from '@/lib/pdfBookmarks';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useToolRun } from '@/lib/analytics';

export default function SplitBookmarksPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    setSections([]);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const total = await pdfPageTotal(data);
      const marks = await readBookmarks(data);
      setFile(picked);
      setBytes(data);
      setSections(sectionRanges(marks, total));
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const parts = await splitAtBookmarks(bytes, file.name);
      parts.forEach((part, at) => {
        setTimeout(() => downloadFile(new Blob([part.bytes as unknown as BlobPart], { type: 'application/pdf' }), part.name, 'application/pdf'), at * 350);
      });
      toast.success(`Saved ${parts.length} file${parts.length === 1 ? '' : 's'}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The file could not be split');
    }
    setBusy(false);
  };

  useToolRun(file ? `${sections.length}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          toast.message('The built-in sample has no bookmarks, so there is nothing to split. Use a book with chapters.');
        }}
      />

      {!file ? (
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="bookmark-source">
            <span>
              {file.name} · {sections.length} bookmark{sections.length === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          {sections.length > 0 && (
            <>
              <ul className="divide-y border-b" data-testid="bookmark-sections">
                {sections.map((section) => (
                  <li key={`${section.title}-${section.from}`} className="flex items-center gap-3 px-4 py-2 font-mono text-[12.5px]">
                    <span className="truncate">{section.title}</span>
                    <span className="ml-auto text-muted-foreground">
                      page{section.from === section.to ? '' : 's'} {section.from}
                      {section.to === section.from ? '' : `-${section.to}`}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
                <Button size="sm" onClick={() => void save()} disabled={busy}>
                  <Download /> Save {sections.length} files
                </Button>
              </div>
            </>
          )}

          <StatusLine tone={sections.length ? 'muted' : 'warn'}>
            {busy
              ? 'Reading the bookmarks…'
              : sections.length
                ? `Each bookmark starts a file that runs to the page before the next one, named after the chapter: ${sections.length} files in all.`
                : 'This PDF has no bookmarks, so there is nothing to split on. A reader shows bookmarks in its sidebar; if that list is empty, split by page ranges instead.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
    </>
  );
}

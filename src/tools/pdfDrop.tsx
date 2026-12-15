import { FileUp } from 'lucide-react';
import { toast } from 'sonner';
import { LinkInput } from './shared';

/** The drop target for a PDF, and the same choice as a button. */
export default function PdfDrop({ onPick }: { onPick: (file: File) => void }) {
  return (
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
          if (picked) onPick(picked);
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
                if (picked) onPick(picked);
              }}
            />
          </label>
        </p>
        <p className="font-mono text-[11.5px] text-faint">PDF only · read on your device</p>
      </div>
      <div className="mt-3 flex justify-center">
        <LinkInput onFile={onPick} hint="Paste a direct link to a PDF." />
      </div>
    </div>
  );
}

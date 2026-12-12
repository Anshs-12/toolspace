import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { fillForm, filledName, readForm, type FormField } from '@/lib/pdfForm';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

export default function FillFormPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const found = await readForm(data);
      if (!found.length) throw new Error('no fields');
      setFile(picked);
      setBytes(data);
      setFields(found);
      setAnswers(Object.fromEntries(found.map((field) => [field.name, field.value])));
    } catch (e) {
      setFile(null);
      setBytes(null);
      setFields([]);
      setError(
        (e as Error)?.message === 'no fields'
          ? `${picked.name} has no fillable fields. It is either a flat PDF or a scan, so there is nothing to type into.`
          : `${picked.name} is password-protected or not a PDF`,
      );
    }
    setBusy(false);
  };

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const { bytes: out, skipped } = await fillForm(bytes, answers);
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), filledName(file.name), 'application/pdf');
      if (skipped.length) toast.message(`Saved. ${skipped.join(', ')} kept its own options.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The answers could not be written in');
    }
    setBusy(false);
  };

  useToolRun(file ? `${fields.length}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('sample.pdf', 2));
          } catch {
            toast.error('Couldn’t build the sample PDF');
          }
        }}
      />

      {!file ? (
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="form-source">
            <span>
              {file.name} · {fields.length} field{fields.length === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="space-y-3 border-b px-4 py-3">
            {fields.map((field) => (
              <label key={field.name} className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="min-w-[140px] text-muted-foreground">{field.name}</span>
                {field.kind === 'checkbox' ? (
                  <input
                    type="checkbox"
                    className="size-4"
                    aria-label={field.name}
                    checked={answers[field.name] === 'yes'}
                    onChange={(e) => setAnswers({ ...answers, [field.name]: e.target.checked ? 'yes' : 'no' })}
                  />
                ) : field.kind === 'choice' ? (
                  <select
                    aria-label={field.name}
                    value={answers[field.name] ?? ''}
                    onChange={(e) => setAnswers({ ...answers, [field.name]: e.target.value })}
                    className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring"
                  >
                    <option value="">(leave as it is)</option>
                    {(field.options ?? []).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : field.kind === 'text' ? (
                  <input
                    aria-label={field.name}
                    value={answers[field.name] ?? ''}
                    onChange={(e) => setAnswers({ ...answers, [field.name]: e.target.value })}
                    className="h-9 min-w-[200px] flex-1 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring"
                  />
                ) : (
                  <span className="font-mono text-[12px] text-faint">this kind of field cannot be typed into here</span>
                )}
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <Button size="sm" onClick={() => void save()} disabled={busy}>
              <Download /> Save filled PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            Each answer is written into its own field and the form stays fillable. To make the answers fixed, flatten the saved file.
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}

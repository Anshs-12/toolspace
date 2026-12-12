/** Reading a fillable PDF's fields, and writing answers back into it. */
import { PDFCheckBox, PDFDocument, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField } from 'pdf-lib';

export type FieldKind = 'text' | 'checkbox' | 'choice' | 'other';

export interface FormField {
  name: string;
  kind: FieldKind;
  /** What the field holds now, as text. */
  value: string;
  /** For a choice field: the options it allows. */
  options?: string[];
}

/** Every field in the document, with what it holds now. */
export async function readForm(bytes: Uint8Array): Promise<FormField[]> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  return doc.getForm().getFields().map((field) => {
    const name = field.getName();
    if (field instanceof PDFTextField) return { name, kind: 'text' as const, value: field.getText() ?? '' };
    if (field instanceof PDFCheckBox) return { name, kind: 'checkbox' as const, value: field.isChecked() ? 'yes' : 'no' };
    if (field instanceof PDFDropdown) return { name, kind: 'choice' as const, value: (field.getSelected()[0] ?? ''), options: field.getOptions() };
    if (field instanceof PDFOptionList) return { name, kind: 'choice' as const, value: (field.getSelected()[0] ?? ''), options: field.getOptions() };
    if (field instanceof PDFRadioGroup) return { name, kind: 'choice' as const, value: field.getSelected() ?? '', options: field.getOptions() };
    return { name, kind: 'other' as const, value: '' };
  });
}

/**
 * Writes the answers in and saves. Fields that cannot take a value are left
 * alone; a choice only accepts one of its own options.
 */
export async function fillForm(bytes: Uint8Array, answers: Record<string, string>): Promise<{ bytes: Uint8Array; filled: number; skipped: string[] }> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const form = doc.getForm();
  let filled = 0;
  const skipped: string[] = [];
  for (const field of form.getFields()) {
    const name = field.getName();
    if (!(name in answers)) continue;
    const answer = answers[name]!;
    try {
      if (field instanceof PDFTextField) {
        field.setText(answer);
        filled++;
      } else if (field instanceof PDFCheckBox) {
        if (answer === 'yes') field.check();
        else field.uncheck();
        filled++;
      } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
        if (!answer) {
          field.clear();
        } else if (field.getOptions().includes(answer)) {
          field.select(answer);
        } else {
          skipped.push(name);
          continue;
        }
        filled++;
      } else if (field instanceof PDFRadioGroup) {
        if (field.getOptions().includes(answer)) field.select(answer);
        else {
          skipped.push(name);
          continue;
        }
        filled++;
      } else {
        skipped.push(name);
      }
    } catch {
      skipped.push(name);
    }
  }
  return { bytes: await doc.save(), filled, skipped };
}

export function filledName(source: string): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-filled.pdf`;
}

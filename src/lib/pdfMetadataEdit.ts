/**
 * Document metadata: the six fields a reader shows in its properties box, read
 * from the file and written back into it. The XMP block is dropped when a field
 * changes, because a reader that trusts XMP would otherwise keep showing the
 * old title over the new one.
 */
import { PDFDocument, PDFName, PDFRef, PDFString } from 'pdf-lib';

/** The fields a person can set, as typed. */
export interface MetadataFields {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}

export const BLANK: MetadataFields = { title: '', author: '', subject: '', keywords: '', creator: '', producer: '' };

export const FIELD_LABELS: Record<keyof MetadataFields, string> = {
  title: 'Title',
  author: 'Author',
  subject: 'Subject',
  keywords: 'Keywords',
  creator: 'Creator',
  producer: 'Producer',
};

/** The most a field can hold; the standard has no limit, but a huge one is a mistake. */
export const MAX_FIELD = 2000;

/** Keywords are typed as a comma-separated line and stored as a list. */
export function keywordList(text: string): string[] {
  return text
    .split(',')
    .map((word) => word.trim())
    .filter(Boolean);
}

/** Trims a typed field and keeps it inside a length a document can carry. */
export function cleanField(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, MAX_FIELD);
}

/** Which fields differ between what the file says and what has been typed. */
export function changedFields(before: MetadataFields, after: MetadataFields): (keyof MetadataFields)[] {
  return (Object.keys(FIELD_LABELS) as (keyof MetadataFields)[]).filter((key) => cleanField(before[key]) !== cleanField(after[key]));
}

/** A file's own fields, in the shape the form uses. */
export function fieldsFrom(info: { title: string | null; author: string | null; subject: string | null; keywords: string | null; creator: string | null; producer: string | null }): MetadataFields {
  return {
    title: info.title ?? '',
    author: info.author ?? '',
    subject: info.subject ?? '',
    keywords: info.keywords ?? '',
    creator: info.creator ?? '',
    producer: info.producer ?? '',
  };
}

/** Writes the fields into the document, and gives it back. */
export async function writeMetadata(bytes: Uint8Array, fields: MetadataFields): Promise<Uint8Array> {
  // updateMetadata: false keeps pdf-lib from writing its own Producer and dates
  // over the ones already in the file.
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  doc.setTitle(cleanField(fields.title));
  doc.setAuthor(cleanField(fields.author));
  doc.setSubject(cleanField(fields.subject));
  doc.setCreator(cleanField(fields.creator));
  doc.setProducer(cleanField(fields.producer));
  // Keywords are written here rather than through setKeywords, which joins the
  // list with spaces; a comma-separated line is what a reader shows back.
  const info = (doc as unknown as { getInfoDict: () => { set: (key: PDFName, value: PDFString) => void } }).getInfoDict();
  info.set(PDFName.of('Keywords'), PDFString.of(keywordList(fields.keywords).join(', ')));
  // A stale XMP block would win over these fields in readers that trust it, and
  // the block carries the old values in its own bytes, so it goes for good.
  const xmp = doc.catalog.get(PDFName.of('Metadata'));
  doc.catalog.delete(PDFName.of('Metadata'));
  if (xmp instanceof PDFRef) doc.context.delete(xmp);
  return doc.save();
}

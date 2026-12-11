import { describe, expect, it } from 'vitest';
import { PDFDocument, PDFName } from 'pdf-lib';
import { readPdfInfo } from './pdfInfo';
import { BLANK, changedFields, cleanField, fieldsFrom, keywordList, writeMetadata } from './pdfMetadataEdit';

const XMP = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/" rdf:about=""><dc:title><rdf:Alt><rdf:li xml:lang="x-default">Old title</rdf:li></rdf:Alt></dc:title></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;

/** A one-page PDF with some fields set, and optionally an XMP block. */
async function sample(opts: { xmp?: boolean } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  doc.setTitle('Quarterly report');
  doc.setAuthor('Ansh');
  doc.setKeywords(['invoice', 'q3']);
  doc.setProducer('Some scanner 4.2');
  if (opts.xmp) {
    const stream = doc.context.stream(XMP, { Type: 'Metadata', Subtype: 'XML' });
    doc.catalog.set(PDFName.of('Metadata'), doc.context.register(stream));
  }
  return doc.save();
}

describe('metadata fields', () => {
  it('reads keywords out of a comma-separated line', () => {
    expect(keywordList('invoice, q3 ,  ,report')).toEqual(['invoice', 'q3', 'report']);
    expect(keywordList('')).toEqual([]);
  });

  it('trims a typed field and flattens its whitespace', () => {
    expect(cleanField('  A   title \n here ')).toBe('A title here');
    expect(cleanField('x'.repeat(3000))).toHaveLength(2000);
  });

  it('names the fields that changed, ignoring padding', () => {
    const before = { ...BLANK, title: 'One', author: 'Two' };
    expect(changedFields(before, { ...before, title: ' One ' })).toEqual([]);
    expect(changedFields(before, { ...before, title: 'Three', subject: 'Four' })).toEqual(['title', 'subject']);
  });

  it('turns what a file says into the shape the form uses', () => {
    expect(fieldsFrom({ title: 'T', author: null, subject: 'S', keywords: null, creator: null, producer: 'P' })).toEqual({
      title: 'T',
      author: '',
      subject: 'S',
      keywords: '',
      creator: '',
      producer: 'P',
    });
  });
});

describe('writing metadata', () => {
  it('writes every field and reads them back', async () => {
    const out = await writeMetadata(await sample(), {
      title: 'Q3 report',
      author: 'Ansh S',
      subject: 'Numbers for the quarter',
      keywords: 'q3, report, finance',
      creator: 'toolspace',
      producer: 'Some scanner 4.2',
    });
    const info = await readPdfInfo(out);
    expect(info.pageCount).toBe(1);
    expect(info.metadata.title).toBe('Q3 report');
    expect(info.metadata.author).toBe('Ansh S');
    expect(info.metadata.subject).toBe('Numbers for the quarter');
    expect(info.metadata.keywords).toBe('q3, report, finance');
    expect(info.metadata.creator).toBe('toolspace');
    // the producer already in the file is kept, not replaced by the library
    expect(info.metadata.producer).toBe('Some scanner 4.2');
  });

  it('clears every field when asked for a blank set', async () => {
    const out = await writeMetadata(await sample(), BLANK);
    const info = await readPdfInfo(out);
    expect(info.metadata.title).toBeNull();
    expect(info.metadata.author).toBeNull();
    expect(info.metadata.keywords).toBeNull();
    expect(info.pageCount).toBe(1);
  });

  it('drops a stale XMP block so readers show the fields that were written', async () => {
    const withXmp = await sample({ xmp: true });
    expect((await readPdfInfo(withXmp)).xmp).toBe(true);
    const out = await writeMetadata(withXmp, { ...BLANK, title: 'New title' });
    const info = await readPdfInfo(out);
    expect(info.xmp).toBe(false);
    expect(info.metadata.title).toBe('New title');
  });

  it('keeps the pages exactly as they were', async () => {
    const before = await sample();
    const out = await writeMetadata(before, { ...BLANK, title: 'Renamed' });
    const beforeInfo = await readPdfInfo(before);
    const afterInfo = await readPdfInfo(out);
    expect(afterInfo.pages).toEqual(beforeInfo.pages);
    expect(afterInfo.pageCount).toBe(beforeInfo.pageCount);
  });
});

import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { extractJpegs, imageName } from './pdfImages2';

// a 1x1 white JPEG, small enough to keep in the test
const JPEG = Uint8Array.from(
  Buffer.from(
    '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwcJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPDs0NDT/wAALCAABAAEBAREA/8QAFAABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AmAA=',
    'base64',
  ),
);

async function pdfWithJpeg(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const image = await doc.embedJpg(JPEG);
  const page = doc.addPage([595, 842]);
  page.drawImage(image, { x: 50, y: 400, width: 100, height: 100 });
  const second = doc.addPage([595, 842]);
  second.drawImage(image, { x: 50, y: 400, width: 100, height: 100 });
  return doc.save();
}

describe('finding the JPEGs inside a PDF', () => {
  it('copies the JPEG out untouched, once, with the pages it is on', async () => {
    const found = await extractJpegs(await pdfWithJpeg());
    expect(found).toHaveLength(1);
    expect(Array.from(found[0]!.bytes.slice(0, 2))).toEqual([0xff, 0xd8]);
    expect(found[0]!.pages).toEqual([1, 2]);
    expect(found[0]!.width).toBe(1);
  });
  it('finds nothing in a PDF with no pictures', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    expect(await extractJpegs(await doc.save())).toEqual([]);
  });
  it('names the file after the PDF', () => {
    expect(imageName('report.pdf', 2)).toBe('report-image-2.jpg');
  });
});

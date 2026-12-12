import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { PDFArray, PDFDocument, PDFRawStream } from 'pdf-lib';
import { trackErrors, trackOutgoing } from './helpers';
import { readPdfInfo } from '../src/lib/pdfInfo';

/**
 * The text drawn into each page, in page order. pdf-lib writes drawn text as a
 * hex string in the page's own content stream, which it Flate-compresses.
 */
async function drawnLabels(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page) => {
    const contents = page.node.Contents();
    const refs = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
    const stream = refs
      .map((ref) => doc.context.lookup(ref))
      .map((drawn) => {
        if (!(drawn instanceof PDFRawStream)) return '';
        const raw = Buffer.from(drawn.getContents());
        try {
          return (raw[0] === 0x78 ? inflateSync(raw) : raw).toString('latin1');
        } catch {
          return raw.toString('latin1');
        }
      })
      .join('\n');
    return [...stream.matchAll(/<([0-9A-Fa-f]+)> Tj/g)].map((m) => Buffer.from(m[1]!, 'hex').toString('latin1')).join('');
  });
}

/**
 * Adds pictures through the file input, drawn here so the test needs no files.
 * `format` decides whether they arrive as a JPEG (which can go into the PDF as
 * it is) or as a PNG (which has to be stored as pixels).
 */
async function addPictures(page: Page, count: number, format: 'jpeg' | 'png') {
  await page.evaluate(
    async ({ count, format }) => {
      const files: File[] = [];
      for (let i = 0; i < count; i++) {
        const canvas = document.createElement('canvas');
        canvas.width = 400 + i * 120;
        canvas.height = 300;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = ['#1e3a8a', '#f97316', '#15803d'][i % 3]!;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = '40px sans-serif';
        ctx.fillText(`page ${i + 1}`, 20, 80);
        const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.9));
        files.push(new File([blob], `picture-${i + 1}.${format === 'jpeg' ? 'jpg' : 'png'}`, { type: blob.type }));
      }
      const input = document.querySelector('input[type=file]') as HTMLInputElement;
      const transfer = new DataTransfer();
      for (const file of files) transfer.items.add(file);
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { count, format },
  );
}

async function downloadPdf(page: Page): Promise<Buffer> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF' }).click()]);
  const path = await download.path();
  expect(path).toBeTruthy();
  return readFileSync(path!);
}

test('image to PDF turns pictures into one PDF, in the order they were added', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/image-to-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await addPictures(page, 2, 'jpeg');
  await expect(page.getByTestId('pdf-page')).toHaveCount(2);
  await expect(page.getByLabel('PDF', { exact: true })).toContainText('2 pages');

  const bytes = await downloadPdf(page);
  const text = bytes.toString('latin1');
  expect(text.startsWith('%PDF-1.4')).toBe(true);
  expect(text.match(/\/Type \/Page\b/g)).toHaveLength(2);
  // A baseline JPEG goes in as a JPEG stream, with the picture's own size
  expect(text.match(/\/Filter \/DCTDecode/g)).toHaveLength(2);
  expect(text).toContain('/ColorSpace /DeviceRGB');
  expect(text).toContain('/Count 2');
  expect(text.trimEnd().endsWith('%%EOF')).toBe(true);

  // Nothing left the browser
  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test('image to PDF keeps a PNG as its exact pixels, and follows the page size', async ({ page }) => {
  await page.goto('/image-to-pdf/', { waitUntil: 'networkidle' });
  await addPictures(page, 1, 'png');
  await expect(page.getByTestId('pdf-page')).toHaveCount(1);
  await expect(page.getByTestId('pdf-page')).toContainText('pixels are stored');

  const portrait = (await downloadPdf(page)).toString('latin1');
  expect(portrait).toContain('/Filter /FlateDecode');
  // The picture is wider than it is tall, so auto orientation turns the A4 sheet on its side
  expect(portrait).toContain('/MediaBox [0 0 841.89 595.28]');

  await page.getByRole('radio', { name: 'Letter' }).click();
  await expect(page.getByLabel('PDF', { exact: true })).toContainText('1 page');
  const letter = (await downloadPdf(page)).toString('latin1');
  expect(letter).toContain('/MediaBox [0 0 792 612]');
});

test('image to PDF builds a PDF from the example pictures, and pages can be reordered', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/image-to-pdf/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('pdf-page')).toHaveCount(2);
  await expect(page.getByTestId('pdf-page').first()).toContainText('sunset.jpg');

  await page.getByRole('button', { name: 'Move sunset.jpg down' }).click();
  await expect(page.getByTestId('pdf-page').first()).toContainText('portrait.png');

  const bytes = await downloadPdf(page);
  expect(bytes.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(2);
  expect(errors).toEqual([]);
});

test('PDF page counter reads a PDF made in the browser', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/pdf-page-counter/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  const file = page.getByTestId('pdf-file');
  await expect(file).toHaveCount(1);
  await expect(file).toContainText('sample.pdf');
  await expect(file).toContainText('3 pages');
  await expect(file).toContainText('PDF 1.4');
  await expect(file).toContainText('Encrypted');
  await expect(file).toContainText('PDF/ANot stated');
  // A4 both ways up, because the sample pictures are wide, tall and square
  await expect(file).toContainText('595.3 × 841.9 pt');
  await expect(file).toContainText('841.9 × 595.3 pt');
  await expect(file.getByRole('row')).toHaveCount(4); // header plus three pages
  await expect(file).toContainText('toolspace.tech');

  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test('PDF page counter says so when a file is not a PDF', async ({ page }) => {
  await page.goto('/pdf-page-counter/', { waitUntil: 'networkidle' });
  await page.getByLabel('Choose a PDF').setInputFiles({ name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('this is not a pdf at all') });
  const file = page.getByTestId('pdf-file');
  await expect(file).toContainText('notes.pdf');
  await expect(file).toContainText('does not start like a PDF');
});

async function downloadMerged(page: Page): Promise<Buffer> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download merged PDF' }).click()]);
  const path = await download.path();
  expect(path).toBeTruthy();
  return readFileSync(path!);
}

test('merge PDF joins the files in the order they are listed', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/merge-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('merge-item')).toHaveCount(2);
  await expect(page.getByTestId('merge-summary')).toContainText('2 files · 5 pages');

  const first = await downloadMerged(page);
  // pdf-lib writes compressed object streams, so the pages are read back with the reader
  const merged = await readPdfInfo(new Uint8Array(first));
  expect(merged.pageCount).toBe(5);
  expect(merged.sizes.map((s) => Math.round(s.width)).sort()).toEqual([595, 842]);

  // Moving a file changes the order but not the count
  await page.getByRole('button', { name: 'Move second.pdf up' }).click();
  await expect(page.getByTestId('merge-item').first()).toContainText('second.pdf');
  await expect(page.getByTestId('merge-summary')).toContainText('2 files · 5 pages');
  const reordered = await downloadMerged(page);
  expect((await readPdfInfo(new Uint8Array(reordered))).pageCount).toBe(5);

  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

async function downloadPart(page: Page, index = 0): Promise<Buffer> {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('split-part').nth(index).getByRole('button', { name: 'Download' }).click(),
  ]);
  const path = await download.path();
  expect(path).toBeTruthy();
  return readFileSync(path!);
}

test('split PDF makes one file per part, with the pages it holds', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/split-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('split-source')).toContainText('report.pdf');
  await expect(page.getByTestId('split-source')).toContainText('5 pages');

  await page.getByLabel('Page ranges').fill('1-2, 3');
  await page.getByRole('button', { name: 'Split' }).click();
  await expect(page.getByTestId('split-part')).toHaveCount(2);
  await expect(page.getByTestId('split-summary')).toContainText('2 files · 3 pages in total');
  await expect(page.getByTestId('split-part').first()).toContainText('report-pages-1-2.pdf');

  const first = await readPdfInfo(new Uint8Array(await downloadPart(page, 0)));
  expect(first.pageCount).toBe(2);
  const second = await readPdfInfo(new Uint8Array(await downloadPart(page, 1)));
  expect(second.pageCount).toBe(1);

  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test('split PDF gives one file per page, and extract keeps the order typed', async ({ page }) => {
  await page.goto('/split-pdf/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Load example' }).click();

  await page.getByRole('radio', { name: 'Single pages' }).click();
  await page.getByRole('button', { name: 'Split' }).click();
  await expect(page.getByTestId('split-part')).toHaveCount(5);

  await page.getByRole('radio', { name: 'Extract' }).click();
  await page.getByLabel('Pages to keep').fill('3, 1');
  await page.getByRole('button', { name: 'Split' }).click();
  await expect(page.getByTestId('split-part')).toHaveCount(1);
  const one = await readPdfInfo(new Uint8Array(await downloadPart(page, 0)));
  expect(one.pageCount).toBe(2);

  await page.getByLabel('Pages to keep').fill('9');
  await page.getByRole('button', { name: 'Split' }).click();
  await expect(page.getByText(/has 5 pages, so 9 is past the end/)).toBeVisible();
});

test('organize PDF deletes, duplicates and turns pages, then saves the result', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/organize-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('organize-row')).toHaveCount(5);
  await expect(page.getByTestId('organize-source')).toContainText('report.pdf');
  await expect(page.getByTestId('organize-source')).toContainText('5 in the result');

  await page.getByRole('button', { name: 'Delete page 2' }).click();
  await expect(page.getByTestId('organize-row')).toHaveCount(4);
  await page.getByRole('button', { name: 'Duplicate page 1' }).click();
  await expect(page.getByTestId('organize-row')).toHaveCount(5);
  await page.getByRole('button', { name: 'Turn page 1 right' }).click();
  await expect(page.getByTestId('organize-row').first()).toContainText('turned 90°');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('report-organized.pdf');
  const saved = await readPdfInfo(new Uint8Array(readFileSync((await download.path())!)));
  expect(saved.pageCount).toBe(5);

  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByTestId('organize-row')).toHaveCount(5);
  await expect(page.getByTestId('organize-row').first()).not.toContainText('turned');

  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test('rotate PDF turns every page, or only the pages listed', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/rotate-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('rotate-source')).toContainText('5 pages');
  await expect(page.getByText('Turns 5 pages a quarter turn to the right')).toBeVisible();

  const [all] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(all.suggestedFilename()).toBe('report-rotated.pdf');
  const every = await readPdfInfo(new Uint8Array(readFileSync((await all.path())!)));
  expect(every.pageCount).toBe(5);

  await page.getByLabel('Only these pages').fill('2-3');
  await expect(page.getByText('Turns 2 pages a quarter turn to the right')).toBeVisible();
  await page.getByRole('button', { name: 'Upside down' }).click();
  await expect(page.getByText('Turns 2 pages upside down')).toBeVisible();

  await page.getByLabel('Only these pages').fill('9');
  await expect(page.getByText('Those pages are not in this PDF')).toBeVisible();

  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test('delete PDF pages removes the pages listed, or keeps only them', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/delete-pdf-pages/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('delete-source')).toContainText('5 pages');
  await page.getByRole('textbox', { name: 'Pages' }).fill('2, 4-5');
  await expect(page.getByText('2 of 5 pages kept')).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('report-edited.pdf');
  expect((await readPdfInfo(new Uint8Array(readFileSync((await download.path())!)))).pageCount).toBe(2);

  await page.getByRole('radio', { name: 'Keep only these pages' }).click();
  await expect(page.getByText('3 of 5 pages kept')).toBeVisible();
  await page.getByRole('radio', { name: 'Delete these pages' }).click();
  await page.getByRole('textbox', { name: 'Pages' }).fill('1-5');
  await expect(page.getByText('That would leave no pages')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save PDF' })).toBeDisabled();

  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test('image to PDF puts several pictures on one page in a grid', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/image-to-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await addPictures(page, 4, 'jpeg');
  await expect(page.getByTestId('pdf-page')).toHaveCount(4);
  await expect(page.getByLabel('PDF', { exact: true })).toContainText('4 pages');

  await page.getByRole('spinbutton', { name: 'Columns' }).fill('2');
  await page.getByRole('spinbutton', { name: 'Rows' }).fill('2');
  await expect(page.getByLabel('PDF', { exact: true })).toContainText('4 pictures · 1 page');

  const grid = (await downloadPdf(page)).toString('latin1');
  expect(grid.match(/\/Type \/Page\b/g)).toHaveLength(1);
  expect(grid.match(/\/Im[0-3] Do/g)).toHaveLength(4);
  expect(grid).not.toContain(' re W n');

  await page.getByRole('radio', { name: 'Fill' }).click();
  expect((await downloadPdf(page)).toString('latin1')).toContain(' re W n');

  await page.getByRole('spinbutton', { name: 'Columns' }).fill('16');
  await page.getByRole('spinbutton', { name: 'Rows' }).fill('16');
  await expect(page.getByText(/about 12 mm wide on A4/)).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Columns' }).fill('20');
  await expect(page.getByRole('spinbutton', { name: 'Columns' })).toHaveValue('16');

  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test('PDF to image draws each page, and nothing leaves the browser', async ({ page }) => {
  const errors = trackErrors(page);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(`${r.method()} ${new URL(r.url()).pathname}`));

  await page.goto('/pdf-to-image/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('image-source')).toContainText('3 pages');

  await page.getByRole('button', { name: 'Render pages' }).click();
  await expect(page.getByTestId('image-row')).toHaveCount(3, { timeout: 30_000 });
  await expect(page.getByTestId('image-summary')).toContainText('3 images · 150 dpi');

  const src = await page.locator('img[alt="Page 1"]').first().getAttribute('src');
  expect(src?.startsWith('data:image/png;base64,')).toBe(true);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('image-row').first().getByRole('button', { name: 'Download' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('report-page-1.png');
  const png = readFileSync((await download.path())!);
  expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
  expect(png.readUInt32BE(16)).toBe(1754);
  expect(png.readUInt32BE(20)).toBe(1240);

  expect(requests.filter((r) => !r.startsWith('GET '))).toEqual([]);
  expect(errors).toEqual([]);
});

test('the pdf.js fallback files are served from this site, not a CDN', async ({ page }) => {
  await page.goto('/pdf-to-image/', { waitUntil: 'domcontentloaded' });
  const files = ['/pdfjs/standard_fonts/LiberationSans-Regular.ttf', '/pdfjs/cmaps/UniJIS-UCS2-H.bcmap', '/pdfjs/wasm/jbig2.wasm'];
  for (const path of files) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(200);
    expect((await res.body()).byteLength, path).toBeGreaterThan(100);
  }
});

test('add page numbers draws the number into the pages chosen, from the number chosen', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/add-page-numbers/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('numbers-source')).toContainText('5 pages');
  await expect(page.getByText('Stamps 5 of 5 pages, numbered 1 to 5')).toBeVisible();

  const [all] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(all.suggestedFilename()).toBe('report-numbered.pdf');
  const every = new Uint8Array(readFileSync((await all.path())!));
  expect((await readPdfInfo(every)).pageCount).toBe(5);
  // The number is part of each page, not a layer: every page's own stream carries it
  expect(await drawnLabels(every)).toEqual(['1', '2', '3', '4', '5']);

  // A range that carries on counting: pages 2 and 3, starting at 3
  await page.getByLabel('Only these pages').fill('2-3');
  await page.getByLabel('Start at').fill('3');
  await expect(page.getByText('Stamps 2 of 5 pages, numbered 3 to 4')).toBeVisible();

  const [some] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  const two = new Uint8Array(readFileSync((await some.path())!));
  expect(await drawnLabels(two)).toEqual(['', '3', '4', '', '']);

  // The style changes the words, not just the number
  await page.getByRole('radio', { name: '1 of 5' }).click();
  const [styled] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(await drawnLabels(new Uint8Array(readFileSync((await styled.path())!)))).toEqual(['', '3 of 5', '4 of 5', '', '']);

  // A page that is not there is refused rather than saved
  await page.getByLabel('Only these pages').fill('9');
  await expect(page.getByText('Those pages are not in this PDF')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save PDF' })).toBeDisabled();

  // The header's star count is a public GET to GitHub, and a dev server fetches its modules with a query string; neither carries the file.
  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/.vite/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('watermark PDF draws the words into every page, once or repeated', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/watermark-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('watermark-source')).toContainText('5 pages');
  await expect(page.getByText('Writes "CONFIDENTIAL" in the middle of all 5 pages, at 20% opacity')).toBeVisible();

  const [once] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(once.suggestedFilename()).toBe('report-watermarked.pdf');
  const marked = new Uint8Array(readFileSync((await once.path())!));
  expect((await readPdfInfo(marked)).pageCount).toBe(5);
  expect(await drawnLabels(marked)).toEqual(Array(5).fill('CONFIDENTIAL'));

  // Repeated: the same words twelve times on each page
  await page.getByRole('radio', { name: 'Repeated across the page' }).click();
  await expect(page.getByText('Writes "CONFIDENTIAL" 12 times across all 5 pages, at 20% opacity')).toBeVisible();
  const [tiled] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(await drawnLabels(new Uint8Array(readFileSync((await tiled.path())!)))).toEqual(Array(5).fill('CONFIDENTIAL'.repeat(12)));

  // A logo mark needs a picture before it can save
  await page.getByRole('radio', { name: 'Logo image' }).click();
  await expect(page.getByText('Choose a PNG or JPEG for the logo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save PDF' })).toBeDisabled();

  // The header's star count is a public GET to GitHub, and a dev server fetches its modules with a query string; neither carries the file.
  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/.vite/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('crop PDF takes the margins off every page, as the page is read', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/crop-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('crop-source')).toContainText('5 pages');
  await expect(page.getByText('Type a margin on any edge to trim it')).toBeVisible();

  // One box fills all four edges
  await page.getByLabel('The same on every edge').fill('28');
  for (const edge of ['Top', 'Right', 'Bottom', 'Left']) await expect(page.getByLabel(edge, { exact: true })).toHaveValue('28');
  await expect(page.getByText(/Keeps \d+ × \d+ pt/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('report-cropped.pdf');
  const bytes = new Uint8Array(readFileSync((await download.path())!));
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(5);
  for (const each of doc.getPages()) {
    const size = each.getSize();
    const box = each.getCropBox();
    // 28 points off each edge, whichever way the page is turned
    expect(box.width).toBeCloseTo(size.width - 56, 1);
    expect(box.height).toBeCloseTo(size.height - 56, 1);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.01);
    // the page itself is untouched: a crop is a window, not a deletion
    expect(size.width).toBeGreaterThan(box.width);
  }

  // Margins that would leave nothing are refused
  await page.getByLabel('Top', { exact: true }).fill('900');
  await expect(page.getByText('Those margins would leave nothing of the page')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save PDF' })).toBeDisabled();

  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/.vite/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('resize PDF puts every page on the sheet chosen and keeps its way round', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/resize-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('resize-source')).toContainText('5 pages');
  await expect(page.getByText(/Puts 5 pages on A4 \(595 × 842 pt/)).toBeVisible();

  const [plain] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(plain.suggestedFilename()).toBe('report-resized.pdf');
  const plainBytes = new Uint8Array(readFileSync((await plain.path())!));
  const resized = await readPdfInfo(plainBytes);
  expect(resized.pageCount).toBe(5);
  // every page is an A4 sheet, in its own orientation
  for (const each of resized.pages) {
    const sides = [Math.round(each.width), Math.round(each.height)].sort((a, b) => a - b);
    expect(sides).toEqual([595, 842]);
  }
  // the sample pages are wide, so they come out on an A4 sheet turned sideways
  expect(Math.round(resized.pages[0]!.width)).toBe(842);

  // A margin leaves the same gap on every side: proved by rendering the result
  await page.getByLabel('Margin').fill('40');
  const [inset] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  const insetPath = await inset.path();

  await page.goto('/pdf-to-image/', { waitUntil: 'networkidle' });
  await page.setInputFiles('input[type=file]', insetPath!);
  await page.getByRole('button', { name: 'Render pages' }).click();
  await expect(page.getByTestId('image-row').first()).toBeVisible({ timeout: 30_000 });
  const ink = await page.evaluate(async () => {
    const img = document.querySelector('img[alt="Page 1"]') as HTMLImageElement | null;
    if (!img) return null;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let minX = canvas.width;
    let minY = canvas.height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const i = (y * canvas.width + x) * 4;
        if (data[i]! < 245 || data[i + 1]! < 245 || data[i + 2]! < 245) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return { width: canvas.width, height: canvas.height, minX, minY, maxX, maxY };
  });
  expect(ink).not.toBeNull();
  // 40 points of A4 is about 6.7% of the short side and 4.8% of the long one
  expect(ink!.minX / ink!.width).toBeGreaterThan(0.03);
  expect(ink!.minX / ink!.width).toBeLessThan(0.12);
  expect(ink!.minY / ink!.height).toBeGreaterThan(0.02);
  expect(ink!.minY / ink!.height).toBeLessThan(0.10);
  expect(ink!.maxX / ink!.width).toBeGreaterThan(0.88);
  expect(ink!.maxY / ink!.height).toBeGreaterThan(0.90);

  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('PDF metadata shows what the file says, writes new values and clears them', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/pdf-metadata/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('metadata-source')).toContainText('3 pages');
  await expect(page.getByText(/Nothing changed yet/)).toBeVisible();

  await page.getByLabel('Title', { exact: true }).fill('Q3 report');
  await page.getByLabel('Author', { exact: true }).fill('Ansh S');
  await page.getByLabel('Keywords', { exact: true }).fill('q3, report');
  await expect(page.getByText('3 fields will change: Title, Author, Keywords')).toBeVisible();

  const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(saved.suggestedFilename()).toBe('report-metadata.pdf');
  const savedPath = await saved.path();
  const written = await readPdfInfo(new Uint8Array(readFileSync(savedPath!)));
  expect(written.pageCount).toBe(3);
  expect(written.metadata.title).toBe('Q3 report');
  expect(written.metadata.author).toBe('Ansh S');
  expect(written.metadata.keywords).toBe('q3, report');

  // Reading it back: the fields come up filled from the file itself
  await page.getByRole('button', { name: 'Choose another PDF' }).click();
  await page.setInputFiles('input[type=file]', savedPath!);
  await expect(page.getByTestId('metadata-source')).toContainText('3 pages');
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Q3 report');
  await expect(page.getByLabel('Author', { exact: true })).toHaveValue('Ansh S');
  await expect(page.getByText(/Nothing changed yet/)).toBeVisible();

  // Remove all: every field is blanked in the file
  await page.getByRole('button', { name: 'Remove all' }).click();
  await expect(page.getByText(/will change: Title/)).toBeVisible();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('');
  const [cleared] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  const blank = await readPdfInfo(new Uint8Array(readFileSync((await cleared.path())!)));
  expect(blank.metadata.title).toBeNull();
  expect(blank.metadata.author).toBeNull();
  expect(blank.metadata.keywords).toBeNull();
  expect(blank.pageCount).toBe(3);

  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('PDF to text reads the words out of every page and saves them as a text file', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/pdf-to-text/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('text-source')).toContainText('3 pages');
  await expect(page.getByLabel('The text')).toHaveValue(/Quarterly report/);
  await expect(page.getByLabel('The text')).toHaveValue(/Revenue is up 4% on the last quarter/);
  await expect(page.getByText(/characters from 3 pages/)).toBeVisible();

  // A page marker between pages
  await page.getByRole('radio', { name: 'A line between pages' }).click();
  await expect(page.getByLabel('The text')).toHaveValue(/--- Page 1 ---/);
  await expect(page.getByLabel('The text')).toHaveValue(/--- Page 3 ---/);

  // Only the pages asked for
  await page.getByLabel('Only these pages').fill('2');
  await page.getByRole('button', { name: 'Read again' }).click();
  await expect(page.getByLabel('The text')).toHaveValue(/Page two/);
  await expect(page.getByLabel('The text')).not.toHaveValue(/Quarterly report/);
  await expect(page.getByText(/characters from 1 page/)).toBeVisible();

  // One line per page when line breaks are dropped
  await page.getByLabel('Only these pages').fill('');
  await page.getByRole('radio', { name: 'One line per page' }).click();
  await expect(page.getByRole('radio', { name: 'One line per page' })).toBeChecked();
  await expect(page.getByLabel('The text')).toHaveValue(/Quarterly report Revenue is up 4%/);
  await page.getByRole('radio', { name: 'Just the text' }).click();
  await expect(page.getByLabel('The text')).not.toHaveValue(/--- Page 1 ---/);

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download sample-report\.txt/ }).click()]);
  expect(download.suggestedFilename()).toBe('sample-report.txt');
  const saved = readFileSync((await download.path())!);
  expect(saved.toString('utf8')).toContain('Page two');

  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('compress PDF redraws every page as a picture and says whether it shrank', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/compress-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('compress-source')).toContainText('3 pages');
  await expect(page.getByText(/Text stops being selectable/)).toBeVisible();

  await page.getByRole('button', { name: 'Compress' }).click();
  await expect(page.getByText(/became .*(% smaller|It was probably already lean)/)).toBeVisible({ timeout: 60_000 });

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-compressed.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(3);
  // each page is one JPEG now, so the text layer is gone
  expect(bytes.toString('latin1')).toContain('DCTDecode');

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('grayscale PDF rebuilds the pages in grey', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/grayscale-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('gray-source')).toContainText('3 pages');
  await page.getByRole('button', { name: 'Make it grey' }).click();
  await expect(page.getByText(/Every page is now grey/)).toBeVisible({ timeout: 60_000 });

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-grey.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(3);
  expect(bytes.toString('latin1')).toContain('DCTDecode');

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('sign PDF needs ink and then puts it on the page asked for', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/sign-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('sign-source')).toContainText('3 pages');
  await expect(page.getByText(/goes on page 3 of 3, in the bottom right corner, 45 mm wide/)).toBeVisible();

  // no ink yet: the tool says so rather than saving a blank page
  await page.getByRole('button', { name: 'Save signed PDF' }).click();
  await expect(page.getByText(/Sign in the box first/)).toBeVisible();

  const pad = page.locator('canvas[aria-label="Signature"]');
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 100);
  await page.mouse.down();
  for (let step = 0; step < 12; step++) await page.mouse.move(box.x + 40 + step * 18, box.y + 100 - step * 4);
  await page.mouse.up();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save signed PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-signed.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(3);
  expect(bytes.toString('latin1')).toContain('/Image');

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('header and footer fills in the page numbers and writes them onto every page', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/header-footer-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('header-source')).toContainText('3 pages');

  await page.getByLabel('Header text').fill('Quarterly report');
  await page.getByLabel('Footer text').fill('Draft of {page} of {pages}');
  await expect(page.getByText(/header "Quarterly report" and footer "Draft of 2 of 3   Page 2 of 3"/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-headers.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(3);
  // the header and footer are real text, so they can be read back out of the file
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loaded = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: true }).promise;
  const second = await loaded.getPage(2);
  const content = await second.getTextContent();
  const words = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
  expect(words).toContain('Quarterly report');
  expect(words).toContain('Draft of 2 of 3');
  expect(words).toContain('Page 2 of 3');
  void loaded;

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('flatten PDF says there is nothing to flatten when a document has no fields', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/flatten-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('flatten-source')).toContainText('3 pages');
  await expect(page.getByTestId('flatten-source')).toContainText('0 fillable fields');
  await expect(page.getByText(/no fillable fields, so there is nothing to flatten/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Flatten and save' })).toBeDisabled();

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('pages per sheet puts two pages on each sheet', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/n-up-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('nup-source')).toContainText('4 pages');
  await expect(page.getByText(/4 pages become 2 sheets/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-2up.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);

  await page.getByLabel('Order').selectOption('booklet');
  await expect(page.getByText(/4 pages become 2 printed sides/)).toBeVisible();

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('extract images lists the JPEGs inside a PDF and saves one untouched', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/extract-images-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('images-source')).toContainText('3 pictures');
  await expect(page.getByText(/600 × 400/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save sample-image-1.jpg' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-image-1.jpg');
  const bytes = readFileSync((await download.path())!);
  expect(bytes[0]).toBe(0xff);
  expect(bytes[1]).toBe(0xd8);

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('fill a PDF form says so when there are no fields to type into', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/fill-pdf-form/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByText(/has no fillable fields/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save filled PDF' })).toHaveCount(0);

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('extract pages copies the pages listed, in that order', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/extract-pages/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('extract-source')).toContainText('4 pages');
  await page.getByLabel('Pages to keep').fill('2, 4');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save those pages' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-pages.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('text on a page writes the words in as real text', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/annotate-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('annotate-source')).toContainText('2 pages');
  await page.getByLabel('Text to add').fill('PAID');
  await expect(page.getByText(/"PAID" goes on page 1 of 2/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-marked.pdf');
  const bytes = readFileSync((await download.path())!);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loaded = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: true }).promise;
  const content = await (await loaded.getPage(1)).getTextContent();
  expect(content.items.map((item) => ('str' in item ? item.str : '')).join(' ')).toContain('PAID');
  void loaded;

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('compare PDF finds the one line that changed', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/compare-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await page.getByRole('button', { name: 'Compare' }).click();
  await expect(page.getByText(/1 line added and 1 removed/)).toBeVisible({ timeout: 60_000 });
  const list = page.getByTestId('compare-lines');
  await expect(list).toContainText('Revenue is up 6%');
  await expect(list).toContainText('Revenue is up 4%');
  await expect(list).toContainText('Costs held flat.');

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('remove blank pages reports that the sample has none', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/remove-blank-pages/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('blank-source')).toContainText('3 pages');
  await page.getByRole('button', { name: 'Find blank pages' }).click();
  await expect(page.getByText(/No blank pages found/)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('button', { name: 'Save without them' })).toBeDisabled();

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('trim margins writes a cropped copy of the sample', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/autocrop-pdf/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('crop-source')).toContainText('3 pages');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Trim the margins and save' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-trimmed.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(3);
  const page0 = doc.getPage(0);
  expect(page0.getCropBox().width).toBeLessThanOrEqual(page0.getMediaBox().width);
  await expect(page.getByText(/Trimmed 3 pages to their ink/)).toBeVisible();

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('PDF to Markdown writes the text out as Markdown', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/pdf-to-markdown/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('markdown-source')).toContainText('sample-report.pdf');
  const markdown = await page.locator('textarea[aria-label="The Markdown"]').inputValue();
  expect(markdown.length).toBeGreaterThan(0);
  expect(markdown).toContain('---');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download sample-report\.md/ }).click()]);
  expect(download.suggestedFilename()).toBe('sample-report.md');

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('add a form field leaves the PDF with one fillable field', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/add-form-field/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('addfield-source')).toContainText('2 pages');
  await page.getByLabel('Field name').fill('Your name');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-field.pdf');
  const bytes = readFileSync((await download.path())!);
  const doc = await PDFDocument.load(bytes);
  const fields = doc.getForm().getFields();
  expect(fields).toHaveLength(1);
  expect(fields[0]!.getName()).toBe('Your_name');

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('turn individual pages leaves the other pages alone', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/rotate-pages/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('rotate-source')).toContainText('3 pages');
  await page.getByLabel('Pages to turn').fill('2');
  await expect(page.getByText(/Turns page 2 by 90 degrees/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('sample-rotated.pdf');
  const doc = await PDFDocument.load(readFileSync((await download.path())!));
  const angles = doc.getPages().map((p) => Math.round(p.getRotation().angle) % 360);
  expect(angles).toEqual([0, 90, 0]);

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('fit a size limit stops at the first setting that fits', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/resize-pdf-to-size/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('target-source')).toContainText('3 pages');
  await page.getByLabel('Target size').fill('200 KB');
  await page.getByRole('button', { name: 'Try it' }).click();
  await expect(page.getByText(/Fits: .* became .* at \d+ dpi|Even the smallest setting/)).toBeVisible({ timeout: 90_000 });

  expect(outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('split by bookmarks says so when a PDF has none', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/split-pdf-bookmarks/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Load example' }).click();
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  const plain = Buffer.from(await doc.save());
  await page.locator('input[aria-label="Choose a PDF"]').setInputFiles({ name: 'plain.pdf', mimeType: 'application/pdf', buffer: plain });
  await expect(page.getByTestId('bookmark-source')).toContainText('0 bookmarks');
  await expect(page.getByText(/no bookmarks, so there is nothing to split on/)).toBeVisible();
  expect(errors).toEqual([]);
});

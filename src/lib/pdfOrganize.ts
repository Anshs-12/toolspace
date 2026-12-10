/** Reordering, rotating, duplicating and deleting pages, with pdf-lib doing the copying. */
import { EncryptedPDFError, PDFDocument, degrees } from 'pdf-lib';

/** One page of the result: where it comes from in the source, and how far it is turned. */
export interface Slot {
  /** 1-based page number in the source PDF. */
  source: number;
  /** Degrees added to the page's own rotation: 0, 90, 180 or 270. */
  turn: number;
}

/** One slot per source page, in order, nothing turned. */
export function defaultSlots(pageCount: number): Slot[] {
  return Array.from({ length: pageCount }, (_, i) => ({ source: i + 1, turn: 0 }));
}

/** Moves the slot at `from` to `to`, shifting the rest. Out-of-range moves change nothing. */
export function moveSlot(slots: Slot[], from: number, to: number): Slot[] {
  if (from === to || from < 0 || to < 0 || from >= slots.length || to >= slots.length) return slots;
  const next = slots.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}

/** Turns one slot by `degrees` (usually 90 or -90), kept inside 0–270. */
export function turnSlot(slots: Slot[], index: number, degrees: number): Slot[] {
  if (index < 0 || index >= slots.length) return slots;
  return slots.map((slot, i) => (i === index ? { ...slot, turn: (((slot.turn + degrees) % 360) + 360) % 360 } : slot));
}

/** Copies a slot right after itself, so the page appears twice. */
export function duplicateSlot(slots: Slot[], index: number): Slot[] {
  if (index < 0 || index >= slots.length) return slots;
  const next = slots.slice();
  next.splice(index + 1, 0, { ...slots[index]! });
  return next;
}

export function removeSlot(slots: Slot[], index: number): Slot[] {
  if (index < 0 || index >= slots.length) return slots;
  return slots.filter((_, i) => i !== index);
}

/**
 * Builds the PDF from the slots: every slot becomes one page of the result,
 * copied from the source and turned as asked. Nothing is rendered, so images
 * and text are the same bytes they were; a locked file is refused.
 */
export async function organizePdf(bytes: Uint8Array, slots: Slot[], opts: { now?: Date } = {}): Promise<Uint8Array> {
  if (!slots.length) throw new Error('A PDF needs at least one page; add a page back before saving');
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    if (e instanceof EncryptedPDFError) throw new Error('This PDF is password-protected, so its pages cannot be rearranged until it is unlocked');
    throw new Error('This file could not be read as a PDF');
  }
  const pageCount = doc.getPageCount();
  for (const slot of slots) {
    if (slot.source < 1 || slot.source > pageCount) throw new Error(`This PDF has ${pageCount} page${pageCount === 1 ? '' : 's'}, so there is no page ${slot.source}`);
  }

  const out = await PDFDocument.create();
  // One copied page per slot, so a duplicated page is a page of its own and can
  // be turned differently from the copy it came from.
  const copied = await out.copyPages(
    doc,
    slots.map((slot) => slot.source - 1),
  );
  slots.forEach((slot, i) => {
    const page = copied[i]!;
    const own = page.getRotation().angle;
    page.setRotation(degrees((((own + slot.turn) % 360) + 360) % 360));
    out.addPage(page);
  });

  const now = opts.now ?? new Date();
  out.setProducer('toolspace.tech');
  out.setCreator('toolspace.tech organize PDF');
  out.setCreationDate(now);
  out.setModificationDate(now);
  return out.save();
}

/**
 * The plan for turning a PDF: `ranges` empty turns every page, otherwise only
 * the pages it lists ("2-4, 7"). Reads the ranges with the splitter's parser so
 * a typo gets the same plain message.
 */
export function rotateSlots(pageCount: number, turn: number, ranges: string, parse: (input: string, pageCount: number) => number[]): Slot[] {
  const slots = defaultSlots(pageCount);
  if (!ranges.trim()) return slots.map((slot) => ({ ...slot, turn }));
  const pages = new Set(parse(ranges, pageCount));
  return slots.map((slot) => (pages.has(slot.source) ? { ...slot, turn } : slot));
}

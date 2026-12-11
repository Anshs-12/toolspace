import { describe, expect, it } from 'vitest';
import { planGrid } from './pdfGrid';

const picture = { width: 400, height: 300 };
const base = { columns: 2, rows: 2, fit: 'fit' as const, size: 'a4' as const, orientation: 'portrait' as const, margin: 0 };

describe('planning a grid', () => {
  it('flows the pictures onto as many pages as it needs', () => {
    const pages = planGrid(Array.from({ length: 5 }, () => picture), base);
    expect(pages).toHaveLength(2);
    expect(pages[0]!.slots).toHaveLength(4);
    expect(pages[1]!.slots).toHaveLength(1);
  });

  it('splits the sheet into equal cells, inside the margins', () => {
    const [page] = planGrid([picture], { ...base, margin: 18 });
    const room = 595.28 - 36;
    expect(page!.slots[0]!.cell.width).toBeCloseTo(room / 2, 2);
    expect(page!.slots[0]!.cell.height).toBeCloseTo((841.89 - 36) / 2, 2);
    expect(page!.slots[0]!.cell.x).toBeCloseTo(18, 2);
    // The first cell sits at the top of the page
    expect(page!.slots[0]!.cell.y).toBeCloseTo(841.89 - 18 - page!.slots[0]!.cell.height, 2);
  });

  it('keeps the whole picture inside its cell when fitting', () => {
    const [page] = planGrid([picture], base);
    const slot = page!.slots[0]!;
    expect(slot.clip).toBe(false);
    expect(slot.image.width).toBeLessThanOrEqual(slot.cell.width + 0.001);
    expect(slot.image.height).toBeLessThanOrEqual(slot.cell.height + 0.001);
    // Ratio kept, and centred in the cell
    expect(slot.image.width / slot.image.height).toBeCloseTo(400 / 300, 3);
    expect(slot.image.x + slot.image.width / 2).toBeCloseTo(slot.cell.x + slot.cell.width / 2, 3);
  });

  it('covers the cell and clips when filling', () => {
    const [page] = planGrid([picture], { ...base, fit: 'fill' });
    const slot = page!.slots[0]!;
    expect(slot.clip).toBe(true);
    expect(slot.image.width).toBeGreaterThanOrEqual(slot.cell.width - 0.001);
    expect(slot.image.height).toBeGreaterThanOrEqual(slot.cell.height - 0.001);
  });

  it('allows a 16 by 16 grid, and keeps its cells inside the sheet', () => {
    const pages = planGrid(Array.from({ length: 256 }, () => picture), { ...base, columns: 16, rows: 16, margin: 18 });
    expect(pages).toHaveLength(1);
    expect(pages[0]!.slots).toHaveLength(256);
    const cell = pages[0]!.slots[0]!.cell;
    // About 12 mm wide and 18 mm tall on A4 with small margins
    expect((cell.width * 25.4) / 72).toBeGreaterThan(11);
    expect((cell.width * 25.4) / 72).toBeLessThan(13);
    expect((cell.height * 25.4) / 72).toBeGreaterThan(17);
  });

  it('turns the sheet for a landscape grid', () => {
    const [page] = planGrid([picture], { ...base, orientation: 'landscape' });
    expect(page!.width).toBeCloseTo(841.89, 2);
    expect(page!.height).toBeCloseTo(595.28, 2);
  });

  it('refuses a grid that makes no sense', () => {
    expect(() => planGrid([picture], { ...base, columns: 0 })).toThrow(/at least one column/);
    expect(() => planGrid([picture], { ...base, rows: 17 })).toThrow(/16 columns and 16 rows/);
    expect(() => planGrid([], base)).toThrow(/nothing to put/);
  });
});

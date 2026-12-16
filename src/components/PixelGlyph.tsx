import { cn } from '@/lib/utils';

/** One 7×7 bitmap per section, drawn by hand. "#" is a lit pixel. */
const GLYPHS: Record<string, string[]> = {
  Compare: ['###.###', '#.#.#.#', '###.###', '.......', '###.###', '#...#.#', '###.###'],
  JSON: ['.##.##.', '.#...#.', '.#...#.', '#.....#', '.#...#.', '.#...#.', '.##.##.'],
  Encode: ['.......', '.##....', '#..#...', '#..####', '#..#.##', '.##..#.', '.......'],
  Text: ['#######', '#..#..#', '...#...', '...#...', '...#...', '...#...', '..###..'],
  Generate: ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'],
  Design: ['..###..', '.#####.', '###..##', '##....#', '###..##', '.#####.', '..###..'],
  Image: ['#######', '#.....#', '#...#.#', '#.....#', '#..#..#', '#.###.#', '#######'],
  Video: ['.#.....', '.##....', '.###...', '.####..', '.###...', '.##....', '.#.....'],
  Audio: ['...#...', '.#.#...', '.#.#.#.', '##.#.##', '.#.#.#.', '.#.#...', '...#...'],
  PDF: ['####...', '#..##..', '#...##.', '#....##', '#.###.#', '#.....#', '#######'],
  Web: ['..###..', '.#.#.#.', '#..#..#', '#######', '#..#..#', '.#.#.#.', '..###..'],
  Business: ['.....##', '.....##', '...####', '...####', '.######', '.######', '#######'],
  Code: ['.......', '#......', '.#.....', '..#....', '.#.....', '#..####', '.......'],
  Formatters: ['#####..', '.......', '..#####', '.......', '..####.', '.......', '#####..'],
  Guides: ['###.###', '#..#..#', '#..#..#', '#..#..#', '#..#..#', '#..#..#', '###.###'],
};

/**
 * A section's pixel mark. Every pixel is a rect with its own delay, so on hover
 * (inside a `group`) they light up one after another instead of all at once.
 */
export function PixelGlyph({ name, className }: { name: string; className?: string }) {
  const rows = GLYPHS[name] ?? GLYPHS.Guides!;
  const lit: { x: number; y: number; d: number }[] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && lit.push({ x, y, d: (x + y) * 18 })));
  return (
    <svg viewBox="0 0 7 7" aria-hidden="true" className={cn('shrink-0', className)} shapeRendering="crispEdges">
      {/* The empty cells, so the mark sits on its own little grid */}
      <rect width="7" height="7" fill="currentColor" opacity="0.08" />
      {lit.map(({ x, y, d }) => (
        <rect key={`${x}-${y}`} x={x + 0.08} y={y + 0.08} width="0.84" height="0.84" fill="currentColor" className="px-dot" style={{ transitionDelay: `${d}ms` }} />
      ))}
    </svg>
  );
}

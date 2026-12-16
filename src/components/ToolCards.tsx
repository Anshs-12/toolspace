import { useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { pageById } from '@/site';
import { cn } from '@/lib/utils';
import { GROUP_COLORS, TOOL_ICONS, groupOf, type ToolPageId } from '@/components/ToolShell';
import { PixelGlyph } from '@/components/PixelGlyph';
import { sectionPathFor } from '@/sections/landings';

/** A section's mark on its colour: the square every card, list and heading uses. */
export function GroupMark({ group, size = 'md', className }: { group: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const colour = GROUP_COLORS[group];
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center',
        size === 'sm' && 'size-6 rounded-md',
        size === 'md' && 'size-10 rounded-xl',
        size === 'lg' && 'size-14 rounded-2xl',
        colour?.tile,
        className,
      )}
    >
      <PixelGlyph name={group} className={cn(size === 'sm' ? 'size-3.5' : size === 'md' ? 'size-5' : 'size-7', colour?.text)} />
    </span>
  );
}

/** The everyday card: icon, name and one line. Used in grids on every page. */
export function ToolTile({ id, className }: { id: ToolPageId; className?: string }) {
  const page = pageById(id);
  const group = groupOf(id) ?? 'Guides';
  const Icon = TOOL_ICONS[id];
  const colour = GROUP_COLORS[group];
  return (
    <a href={page.path} className={cn('surface lift group flex min-w-0 items-start gap-3 p-4', className)}>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', colour?.tile)}>
        {Icon && <Icon className={cn('size-[18px]', colour?.text)} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.01em]">
          <span className="truncate">{page.name}</span>
          <ArrowRight className="size-3.5 shrink-0 -translate-x-1 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[13.5px] leading-[1.45] text-muted-foreground">{page.blurb}</span>
      </span>
    </a>
  );
}

/**
 * One cell of a bento grid. "lg" spans two columns and two rows, "wide" two
 * columns; both carry a drawing. "sm" is the tile, a little taller.
 */
export function BentoTool({ id, size, visual, className }: { id: ToolPageId; size: 'lg' | 'wide' | 'sm'; visual?: ReactNode; className?: string }) {
  const page = pageById(id);
  const group = groupOf(id) ?? 'Guides';
  const colour = GROUP_COLORS[group];
  const Icon = TOOL_ICONS[id];
  return (
    <a
      href={page.path}
      className={cn(
        'surface lift group relative flex min-w-0 overflow-hidden',
        size === 'lg' && 'flex-col sm:col-span-2 lg:row-span-2',
        size === 'wide' && 'flex-col sm:col-span-2 md:flex-row',
        size === 'sm' && 'flex-col p-5',
        className,
      )}
    >
      {size !== 'sm' && visual && (
        <span
          className={cn(
            'dot-grid relative flex items-center justify-center border-b px-8 py-6',
            size === 'lg' ? 'min-h-44 flex-1' : 'min-h-36 md:w-[46%] md:border-r md:border-b-0',
            colour?.text,
          )}
        >
          <span className={cn('block w-full', size === 'lg' ? 'max-w-[340px]' : 'max-w-[240px]')}>{visual}</span>
        </span>
      )}
      <span className={cn('flex flex-1 flex-col', size === 'sm' ? '' : 'justify-center p-5 sm:p-6')}>
        <span className="flex items-start justify-between gap-3">
          <span className={cn('grid shrink-0 place-items-center rounded-xl', size === 'sm' ? 'size-10' : 'size-11', colour?.tile)}>
            {Icon && <Icon className={cn('size-5', colour?.text)} aria-hidden="true" />}
          </span>
          <span className="grid size-8 place-items-center rounded-full border text-muted-foreground transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </span>
        <span className={cn('mt-4 font-bold tracking-[-0.03em]', size === 'lg' ? 'text-[24px]' : size === 'wide' ? 'text-[20px]' : 'text-[17px]')}>{page.name}</span>
        <span className={cn('mt-1 leading-[1.5] text-muted-foreground', size === 'sm' ? 'text-[13.5px]' : 'text-[14.5px]')}>{page.blurb}</span>
        <span className="mt-3 font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">{group}</span>
      </span>
    </a>
  );
}

/** Tools listed before "More". Enough to show what a section is for; the rest is a click away. */
const SHOWN = 8;

/**
 * A section in the home page's index: its mark, its name, its tools as plain links,
 * and the way into its own page. Every link is in the HTML; the ones past the first
 * few are hidden until asked for, so the cards stay the same size.
 */
export function SectionCard({ label, ids, className }: { label: string; ids: ToolPageId[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const href = sectionPathFor(label);
  const panelId = `section-${label.toLowerCase()}`;
  return (
    <section className={cn('surface group flex flex-col p-5', className)} aria-labelledby={`${panelId}-title`}>
      <div className="flex items-center gap-3">
        <GroupMark group={label} />
        <h3 id={`${panelId}-title`} className="text-[17px] font-bold tracking-[-0.025em]">
          {label}
        </h3>
        {href && (
          <a
            href={href}
            className="ml-auto inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[12.5px] font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
            aria-label={`Open the ${label} section`}
          >
            Open <ArrowRight className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
      <ul id={panelId} className="mt-4 grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2">
        {ids.map((id, i) => {
          const Icon = TOOL_ICONS[id];
          return (
            <li key={id} className={cn(!open && i >= SHOWN && 'hidden')}>
              <a href={pageById(id).path} className="flex min-w-0 items-center gap-2 rounded-lg py-1.5 text-[14px] text-foreground/80 hover:text-foreground">
                {Icon && <Icon className={cn('size-4 shrink-0', GROUP_COLORS[label]?.text)} aria-hidden="true" />}
                <span className="tool-link truncate">{pageById(id).name}</span>
              </a>
            </li>
          );
        })}
      </ul>
      {ids.length > SHOWN && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="mt-2 inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {open ? `Fewer ${label} tools` : `More ${label} tools`}
          <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

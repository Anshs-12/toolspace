import type { ReactNode } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';
import SiteHeader from '@/components/SiteHeader';
import { Footer } from '@/components/Landing';
import { McpCell } from '@/components/McpCell';
import { GROUP_COLORS, Sidebar, TOOL_GROUPS, TOOL_ICONS, groupOf, type ToolPageId } from '@/components/ToolShell';
import { pageById, type PageId } from '@/site';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { SECTION_LANDINGS, isSectionPage } from './landings';

/**
 * The drawing in the large card. Decoration only: the tool's name and its line are
 * what identify it, so nothing here pretends to be a screenshot of a feature.
 */
const VISUALS: Record<string, ReactNode> = {
  // Three sheets sliding into one
  pages: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="18" y="18" width="58" height="76" rx="4" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" />
      <rect x="30" y="30" width="58" height="76" rx="4" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.5" />
      <rect x="86" y="34" width="58" height="76" rx="4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M104 60h22M104 72h22M104 84h14" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M150 72h40" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" strokeDasharray="3 4" />
      <path d="M182 64l8 8-8 8" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // Two sheets parting
  split: (
    <svg viewBox="0 0 120 60" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="16" y="10" width="34" height="40" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <rect x="70" y="10" width="34" height="40" rx="3" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M56 30h8" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="3 3" />
    </svg>
  ),
  // A page getting smaller
  shrink: (
    <svg viewBox="0 0 120 60" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="18" y="8" width="38" height="44" rx="3" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" />
      <rect x="68" y="18" width="24" height="28" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M60 32h4M70 32h-4" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" />
    </svg>
  ),
  // JSON: the braces a document hangs on, with its keys between them
  braces: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <path d="M74 24h-6a10 10 0 0 0-10 10v22a10 10 0 0 1-10 10 10 10 0 0 1 10 10v22a10 10 0 0 0 10 10h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M146 24h6a10 10 0 0 1 10 10v22a10 10 0 0 0 10 10 10 10 0 0 0-10 10v22a10 10 0 0 1-10 10h-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M92 56h30M92 70h18M92 84h30" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="198" cy="70" r="9" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M194 70l3 3 6-7" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // Text: a paragraph, with one line picked out
  lines: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="34" y="68" width="76" height="16" rx="3" fill="currentColor" fillOpacity="0.14" />
      <path d="M36 40h148M36 58h120M36 76h150M36 94h96M36 112h132" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M36 76h60" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),

  // Encode: the same text in another form
  transform: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="22" y="32" width="64" height="76" rx="5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M34 52h34M34 66h26M34 80h34M34 94h18" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M96 70h26" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M116 64l6 6-6 6" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="134" y="32" width="64" height="76" rx="5" stroke="currentColor" strokeWidth="1.5" />
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2].map((col) => (
          <rect key={`${row}-${col}`} x={146 + col * 16} y={46 + row * 16} width="8" height="8" rx="1.5" fill="currentColor" fillOpacity={row % 2 === col % 2 ? 0.55 : 0.2} />
        )),
      )}
    </svg>
  ),

  // Code that starts wherever it likes, and the same code stepped into place
  indent: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <path d="M22 34h62M38 50h46M22 66h66M52 82h34M22 98h54" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M104 70h16" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M114 64l6 6-6 6" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M140 28v84M158 28v84" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="2 5" />
      <path d="M140 34h56M158 50h38M172 66h26M158 82h42M140 98h50" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),

  // Three colours over each other, and a pair checked for contrast
  swatch: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <circle cx="60" cy="58" r="30" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" fill="currentColor" fillOpacity="0.12" />
      <circle cx="88" cy="58" r="30" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" fill="currentColor" fillOpacity="0.14" />
      <circle cx="74" cy="82" r="30" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.16" />
      <rect x="148" y="34" width="50" height="34" rx="4" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
      <rect x="148" y="76" width="50" height="34" rx="4" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.55" />
      <path d="M166 50h14M166 92h14" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="128" cy="71" r="10" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M128 71l3 3 6-7" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // A waveform, with the piece picked out and the rest left behind
  waveform: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="60" y="20" width="76" height="100" rx="3" fill="currentColor" fillOpacity="0.08" />
      <path d="M26 66v8" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <path d="M38 61v18" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 55v30" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <path d="M62 48v44" stroke="currentColor" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      <path d="M74 57v26" stroke="currentColor" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      <path d="M86 51v38" stroke="currentColor" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      <path d="M98 44v52" stroke="currentColor" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      <path d="M110 53v34" stroke="currentColor" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      <path d="M122 60v20" stroke="currentColor" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      <path d="M134 49v42" stroke="currentColor" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      <path d="M146 55v30" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <path d="M158 62v16" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <path d="M170 57v26" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <path d="M182 64v12" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 20v100M136 20v100" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M26 128h168" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),

  // A filmstrip with the middle frame playing, one frame lifted out as a square
  film: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="14" y="42" width="150" height="56" rx="6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M26 42v7M44 42v7M62 42v7M80 42v7M98 42v7M116 42v7M134 42v7M150 42v7" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M26 91v7M44 91v7M62 91v7M80 91v7M98 91v7M116 91v7M134 91v7M150 91v7" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M44 54v32M64 54v32M84 54v32M104 54v32M124 54v32M144 54v32" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
      <path d="M92 60l16 10-16 10z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="currentColor" fillOpacity="0.1" />
      <path d="M166 70h6" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="3 4" />
      <path d="M172 65l5 5-5 5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="184" y="38" width="32" height="32" rx="4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M196 48l10 6-10 6z" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  ),

  // Angle brackets around a few lines of code, with one line picked out
  code: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <path d="M52 40l-26 30 26 30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M168 40l26 30-26 30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M76 46h40M76 62h72M76 78h54M76 94h30" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="70" y="72" width="84" height="12" rx="3" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.5" />
      <circle cx="126" cy="46" r="2.5" fill="currentColor" fillOpacity="0.45" />
    </svg>
  ),

  // A page, and the tags it carries into a search result
  markup: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      <rect x="24" y="18" width="96" height="104" rx="4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M24 34h96" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" />
      <circle cx="33" cy="26" r="2" fill="currentColor" fillOpacity="0.45" />
      <circle cx="41" cy="26" r="2" fill="currentColor" fillOpacity="0.45" />
      <path d="M36 50h30M36 60h44M36 70h38M36 80h26" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="36" y="92" width="34" height="14" rx="3" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" />
      <path d="M132 40h64M132 54h48M132 68h58M132 82h40M132 96h52" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round" />
      <path d="M120 70h10" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M125 65l5 5-5 5" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // The same picture at a smaller size
  pixels: (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden="true" fill="none">
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={26 + col * 20}
            y={22 + row * 20}
            width="14"
            height="14"
            rx="2"
            stroke="currentColor"
            strokeOpacity={0.18 + (row + col) * 0.09}
            strokeWidth="1.5"
          />
        )),
      )}
      <path d="M124 48h32M124 62h32M124 76h32" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="140" y="94" width="46" height="34" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <rect x="150" y="104" width="26" height="14" rx="2" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" />
    </svg>
  ),
};

/** Icon, name, one line, Open: the small card, in the bento and in the full grid. */
function ToolCard({ id, visual, band }: { id: ToolPageId; visual?: ReactNode; band?: string }) {
  const Icon = TOOL_ICONS[id];
  const page = pageById(id);
  return (
    <a href={page.path} className="group flex min-w-0 flex-col rounded-xl border bg-card p-4 transition-colors hover:border-foreground/25">
      {visual && <span className={cn('mb-3 flex min-h-20 grow items-center justify-center rounded-lg px-3', band)}>{visual}</span>}
      <span className="flex items-center gap-2">
        {Icon && <Icon className={cn('size-[18px] shrink-0', GROUP_COLORS[groupOf(id) ?? '']?.text)} aria-hidden="true" />}
        <span className="truncate text-[15px] font-semibold">{page.name}</span>
      </span>
      <span className="mt-1 text-[13.5px] leading-[1.45] text-muted-foreground">{page.blurb}</span>
      <span className="mt-2 text-[13px] font-medium text-foreground/70 group-hover:text-foreground">Open</span>
    </a>
  );
}

export default function SectionLanding({ page }: { page: PageId }) {
  const { resolved, setChoice: setTheme } = useTheme();
  if (!isSectionPage(page)) return null;
  const landing = SECTION_LANDINGS[page];
  const group = TOOL_GROUPS.find((g) => g.label === landing.group)!;
  const colour = GROUP_COLORS[group.label];
  const number = String(TOOL_GROUPS.findIndex((g) => g.label === landing.group) + 1).padStart(2, '0');
  const large = landing.featured[0] as ToolPageId;
  const small = landing.featured.slice(1) as unknown as ToolPageId[];
  const rest = group.ids.filter((id) => !(landing.featured as readonly string[]).includes(id));
  const LargeIcon = TOOL_ICONS[large];
  // Sections that also have a long-form guide link to it from the hero.
  const guideId = 'guide' in landing ? (landing as { guide: PageId }).guide : undefined;

  return (
    <TooltipProvider delayDuration={300}>
      <SiteHeader current={page} app resolvedTheme={resolved} onThemeChange={setTheme} />
      <div className="page-wide tool-shell">
        <Sidebar current={page} />
        <main id="top" className="min-w-0 pt-10 lg:pl-8" data-clarity-unmask="True">
          <section className={cn('rounded-2xl p-6 sm:p-8', colour?.tile, colour?.text)}>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[12.5px] tabular-nums opacity-70">{number}</span>
              <h1 className="text-[clamp(28px,4.4vw,46px)] leading-[1.05] font-semibold tracking-[-0.035em] text-foreground">{landing.label}</h1>
            </div>
            <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.5] text-foreground/75">{landing.tagline}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a
                href="#all-tools"
                className="inline-flex items-center gap-2 rounded-lg border border-foreground/15 bg-background/60 px-3 py-1.5 text-[13.5px] font-medium text-foreground/85 transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                <span>All the tools</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <a
                href="/changelog/"
                className="inline-flex items-center gap-2 rounded-lg border border-foreground/15 bg-background/60 px-3 py-1.5 text-[13.5px] font-medium text-foreground/85 transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                What changed
              </a>
              {guideId && (
                <a
                  href={pageById(guideId).path}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13.5px] font-medium text-foreground/70 transition-colors hover:text-foreground"
                >
                  <BookOpen className="size-4" aria-hidden="true" />
                  {landing.label} guide
                </a>
              )}
            </div>
          </section>

          <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Featured tools">
            {landing.layout === 'tall' ? (
              <>
                <a
                  href={pageById(large).path}
                  className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/25 sm:col-span-2 lg:row-span-2"
                >
                  <span className={cn('block min-h-40 flex-1 px-6 py-6 sm:min-h-56', colour?.tile, colour?.text)}>{VISUALS[landing.visual]}</span>
                  <span className="flex flex-col p-4">
                    <span className="flex items-center gap-2">
                      {LargeIcon && <LargeIcon className={cn('size-5 shrink-0', colour?.text)} aria-hidden="true" />}
                      <span className="text-[17px] font-semibold">{pageById(large).name}</span>
                    </span>
                    <span className="mt-1 text-[14px] leading-[1.45] text-muted-foreground">{pageById(large).blurb}</span>
                    <span className="mt-2 text-[13.5px] font-medium text-foreground/70 group-hover:text-foreground">Open</span>
                  </span>
                </a>
                {small.map((id, index) => (
                  <ToolCard key={id} id={id} visual={index === 0 ? VISUALS.split : VISUALS.shrink} band={cn(colour?.tile, colour?.text)} />
                ))}
              </>
            ) : (
              <>
                {small.map((id) => (
                  <ToolCard key={id} id={id} />
                ))}
                <a
                  href={pageById(large).path}
                  className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/25 sm:col-span-2 lg:col-span-3 lg:flex-row"
                >
                  <span className={cn('flex items-center justify-center px-6 py-6 lg:w-1/2', colour?.tile, colour?.text)}>
                    <span className="h-32 w-full max-w-[320px]">{VISUALS[landing.visual]}</span>
                  </span>
                  <span className="flex flex-1 flex-col justify-center p-4 lg:p-6">
                    <span className="flex items-center gap-2">
                      {LargeIcon && <LargeIcon className={cn('size-5 shrink-0', colour?.text)} aria-hidden="true" />}
                      <span className="text-[17px] font-semibold">{pageById(large).name}</span>
                    </span>
                    <span className="mt-1 text-[14px] leading-[1.45] text-muted-foreground">{pageById(large).blurb}</span>
                    <span className="mt-2 text-[13.5px] font-medium text-foreground/70 group-hover:text-foreground">Open</span>
                  </span>
                </a>
              </>
            )}
          </section>

          <section id="all-tools" className="mt-12" aria-labelledby="all-tools-heading">
            <h2 id="all-tools-heading" className="mb-3 text-[15px] font-semibold">
              Every {landing.label} tool
            </h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((id) => (
                <ToolCard key={id} id={id} />
              ))}
            </div>
          </section>
          {/* The endpoint, one quiet row under the grid: findable from every section */}
          <McpCell />
          <Footer current={page} />
        </main>
      </div>
    </TooltipProvider>
  );
}

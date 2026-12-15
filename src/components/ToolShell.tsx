import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSidebarOpen } from './sidebarStore';
import {
  Asterisk,
  Binary,
  Blend,
  CaseSensitive,
  Code,
  FileText,
  Globe,
  Heading,
  Image as ImageIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Type,
  Info,
  Mail,
  Palette,
  Pilcrow,
  QrCode,
  ScanText,
  GitCompare,
  FileMinus2,
  FileCode2,
  SquarePen,
  BookOpen,
  Clock,
  AlignLeft,
  AudioLines,
  Braces,
  Briefcase,
  ChevronDown,
  Clapperboard,
  Code2,
  Columns2,
  KeyRound,
  Languages,
  Link,
  Regex,
  FileCode,
  GitCompareArrows,
  LayoutGrid,
  FileMinus,
  ImageDown,
  ListOrdered,
  RotateCw,
  Lightbulb,
  ListTree,
  Sheet,
  ShieldCheck,
  WandSparkles,
  Ampersand,
  AppWindow,
  Atom,
  Bot,
  BookText,
  ScanSearch,
  Calculator,
  CalendarClock,
  Coffee,
  Contrast,
  Database,
  FileCheck,
  FileJson,
  FileType,
  Fingerprint,
  Hash,
  History,
  Link2,
  ListChecks,
  ListFilter,
  LockKeyhole,
  Network,
  Paintbrush,
  Ratio,
  Scaling,
  Shrink,
  SwatchBook,
  Tags,
  Terminal,
  AtSign,
  MonitorSmartphone,
  Route,
  Ruler,
  FileDown,
  FileDigit,
  Frame,
  FileCog,
  FileType2,
  Minimize2,
  PenLine,
  PanelTop,
  Layers,
  Images,
  PackageOpen,
  TextCursorInput,
  FileStack,
  ImagePlus,
  AudioWaveform,
  Volume2,
  Gauge,
  FileAudio,
  TrendingUp,
  Stamp,
  Crop,
  FileSearch,
  GitMerge,
  Repeat,
  Scissors,
  Sticker,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { pageById, REPO_URL, type PageId } from '@/site';

export type ToolPageId = Exclude<PageId, 'home' | 'pdf-tools' | 'image-tools'>;

export const TOOL_ICONS: Record<ToolPageId, typeof Columns2> = {
  'tic-tac-toe': LayoutGrid,
  mcp: Terminal,
  'diff-checker': GitCompareArrows,
  'json-diff': Columns2,
  'json-formatter': WandSparkles,
  'json-validator': ShieldCheck,
  'i18n-json-checker': Languages,
  'json-to-csv': Sheet,
  'csv-to-json': Sheet,
  'json-to-yaml': FileCode,
  'json-viewer': ListTree,
  base64: Binary,
  'unix-timestamp': Clock,
  'jwt-decoder': KeyRound,
  'regex-tester': Regex,
  'url-encoder': Link,
  'guide-compare-json': BookOpen,
  'guide-json-to-csv': BookOpen,
  'guide-compare-files': BookOpen,
  'guide-json-errors': BookOpen,
  'guide-pdf-tools': BookOpen,
  changelog: History,
  'case-converter': CaseSensitive,
  'title-case': Heading,
  'word-counter': ScanText,
  'password-generator': Asterisk,
  'lorem-ipsum': Pilcrow,
  'qr-code': QrCode,
  'color-converter': Palette,
  'css-gradient': Blend,
  'code-beautifier': Code,
  'markdown-preview': FileText,
  'uuid-generator': Fingerprint,
  'hash-generator': Hash,
  'cron-generator': CalendarClock,
  'slug-generator': Link2,
  'number-base-converter': Calculator,
  'html-entities': Ampersand,
  'color-palette': SwatchBook,
  'contrast-checker': Contrast,
  'aspect-ratio': Ratio,
  'image-compressor': ImageDown,
  'image-resizer': Scaling,
  'favicon-generator': AppWindow,
  'svg-optimizer': Shrink,
  'json-to-typescript': Braces,
  'yaml-validator': FileCheck,
  'line-cleaner': ListFilter,
  'list-to-sql': ListChecks,
  'mock-json': FileJson,
  'meta-tag-generator': Tags,
  'robots-txt': Bot,
  'llms-txt': BookText,
  'sitemap-xml': ListTree,
  'serp-preview': ScanSearch,
  'json-ld': Braces,
  'utm-builder': Link2,
  'startup-metrics': Calculator,
  'exif-remover': Fingerprint,
  'ab-test': Calculator,
  'spf-dmarc': ShieldCheck,
  'csp-builder': LockKeyhole,
  'http-status': Globe,
  'subnet-calculator': Network,
  'chmod-calculator': LockKeyhole,
  'java-beautifier': Coffee,
  'javascript-beautifier': Code2,
  'css-beautifier': Paintbrush,
  'html-beautifier': FileType,
  'python-formatter': Terminal,
  'sql-formatter': Database,
  'xml-formatter': Atom,
  'px-to-rem': Ruler,
  'email-extractor': AtSign,
  'user-agent-parser': MonitorSmartphone,
  'jsonpath-tester': Route,
  'image-to-pdf': FileDown,
  'pdf-page-counter': FileSearch,
  'merge-pdf': GitMerge,
  'split-pdf': Scissors,
  'organize-pdf': ListOrdered,
  'rotate-pdf': RotateCw,
  'delete-pdf-pages': FileMinus,
  'pdf-to-image': ImageDown,
  'add-page-numbers': FileDigit,
  'watermark-pdf': Stamp,
  'crop-pdf': Crop,
  'resize-pdf': Frame,
  'pdf-metadata': FileCog,
  'pdf-to-text': FileType2,
  'compress-pdf': Minimize2,
  'grayscale-pdf': Contrast,
  'sign-pdf': PenLine,
  'header-footer-pdf': PanelTop,
  'flatten-pdf': Layers,
  'n-up-pdf': PackageOpen,
  'extract-images-pdf': Images,
  'fill-pdf-form': TextCursorInput,
  'extract-pages': FileStack,
  'image-watermark': ImagePlus,
  'annotate-pdf': Type,
  'ocr-pdf': ScanText,
  'compare-pdf': GitCompare,
  'remove-blank-pages': FileMinus2,
  'autocrop-pdf': Crop,
  'pdf-to-markdown': FileCode2,
  'add-form-field': SquarePen,
  'split-pdf-bookmarks': BookOpen,
  'resize-pdf-to-size': Scaling,
  'rotate-pages': RotateCw,
  'trim-audio': AudioLines,
  'audio-waveform': AudioWaveform,
  'fade-audio': TrendingUp,
  'video-to-sticker': Sticker,
  'video-to-frames': Images,
  'trim-video': Scissors,
  'compress-video': Minimize2,
  'video-to-gif': Repeat,
  'normalise-audio': Volume2,
  'audio-speed': Gauge,
  'audio-to-wav': FileAudio,
  'about': Info,
  contact: Mail,
};

export const TOOL_GROUPS: { label: string; ids: ToolPageId[] }[] = [
  // Within each group, the most searched-for tool comes first
  { label: 'Compare', ids: ['diff-checker', 'json-diff'] },
  { label: 'JSON', ids: ['json-formatter', 'json-validator', 'i18n-json-checker', 'json-to-csv', 'csv-to-json', 'json-to-yaml', 'json-viewer', 'json-to-typescript', 'yaml-validator', 'jsonpath-tester'] },
  { label: 'Encode', ids: ['base64', 'unix-timestamp', 'jwt-decoder', 'url-encoder', 'hash-generator', 'number-base-converter', 'html-entities'] },
  { label: 'Text', ids: ['word-counter', 'case-converter', 'title-case', 'lorem-ipsum', 'line-cleaner', 'slug-generator', 'list-to-sql', 'email-extractor'] },
  { label: 'Generate', ids: ['qr-code', 'password-generator', 'uuid-generator', 'mock-json'] },
  { label: 'Design', ids: ['color-converter', 'css-gradient', 'color-palette', 'contrast-checker', 'aspect-ratio', 'px-to-rem'] },
  { label: 'Image', ids: ['image-compressor', 'image-resizer', 'exif-remover', 'favicon-generator', 'svg-optimizer'] },
  { label: 'Video', ids: ['video-to-gif', 'video-to-sticker', 'video-to-frames', 'trim-video', 'compress-video'] },
  { label: 'Audio', ids: ['trim-audio', 'fade-audio', 'normalise-audio', 'audio-speed', 'audio-to-wav', 'audio-waveform'] },
  { label: 'PDF', ids: ['merge-pdf', 'split-pdf', 'organize-pdf', 'delete-pdf-pages', 'add-page-numbers', 'header-footer-pdf', 'watermark-pdf', 'crop-pdf', 'resize-pdf', 'compress-pdf', 'grayscale-pdf', 'pdf-metadata', 'pdf-to-text', 'rotate-pdf', 'image-to-pdf', 'pdf-to-image', 'pdf-page-counter', 'sign-pdf', 'flatten-pdf', 'n-up-pdf', 'extract-images-pdf', 'fill-pdf-form', 'extract-pages', 'image-watermark', 'annotate-pdf', 'ocr-pdf', 'compare-pdf', 'remove-blank-pages', 'autocrop-pdf', 'pdf-to-markdown', 'add-form-field', 'split-pdf-bookmarks', 'resize-pdf-to-size', 'rotate-pages'] },
  { label: 'Web', ids: ['meta-tag-generator', 'robots-txt', 'llms-txt', 'sitemap-xml', 'serp-preview', 'json-ld', 'utm-builder', 'ab-test', 'csp-builder', 'spf-dmarc', 'http-status', 'subnet-calculator', 'user-agent-parser'] },
  { label: 'Business', ids: ['startup-metrics'] },
  { label: 'Code', ids: ['code-beautifier', 'regex-tester', 'markdown-preview', 'cron-generator', 'chmod-calculator'] },
  { label: 'Formatters', ids: ['sql-formatter', 'python-formatter', 'javascript-beautifier', 'java-beautifier', 'html-beautifier', 'css-beautifier', 'xml-formatter'] },
  { label: 'Guides', ids: ['guide-compare-json', 'guide-json-to-csv', 'guide-compare-files', 'guide-json-errors', 'guide-pdf-tools', 'changelog'] },
];

/**
 * A color per category, for icons (sidebar, cards, palette). Full class names
 * so Tailwind keeps them; dark mode gets lighter text on a translucent tile.
 */
export const GROUP_COLORS: Record<string, { text: string; tile: string }> = {
  Compare: { text: 'text-rose-600 dark:text-rose-400', tile: 'bg-rose-100 dark:bg-rose-500/15' },
  JSON: { text: 'text-amber-600 dark:text-amber-400', tile: 'bg-amber-100 dark:bg-amber-500/15' },
  Encode: { text: 'text-sky-600 dark:text-sky-400', tile: 'bg-sky-100 dark:bg-sky-500/15' },
  Text: { text: 'text-violet-600 dark:text-violet-400', tile: 'bg-violet-100 dark:bg-violet-500/15' },
  Generate: { text: 'text-emerald-600 dark:text-emerald-400', tile: 'bg-emerald-100 dark:bg-emerald-500/15' },
  Design: { text: 'text-pink-600 dark:text-pink-400', tile: 'bg-pink-100 dark:bg-pink-500/15' },
  Code: { text: 'text-indigo-600 dark:text-indigo-400', tile: 'bg-indigo-100 dark:bg-indigo-500/15' },
  Image: { text: 'text-fuchsia-600 dark:text-fuchsia-400', tile: 'bg-fuchsia-100 dark:bg-fuchsia-500/15' },
  Audio: { text: 'text-lime-600 dark:text-lime-400', tile: 'bg-lime-100 dark:bg-lime-500/15' },
  Video: { text: 'text-purple-600 dark:text-purple-400', tile: 'bg-purple-100 dark:bg-purple-500/15' },
  PDF: { text: 'text-red-600 dark:text-red-400', tile: 'bg-red-100 dark:bg-red-500/15' },
  Web: { text: 'text-teal-600 dark:text-teal-400', tile: 'bg-teal-100 dark:bg-teal-500/15' },
  Business: { text: 'text-orange-600 dark:text-orange-400', tile: 'bg-orange-100 dark:bg-orange-500/15' },
  Formatters: { text: 'text-cyan-600 dark:text-cyan-400', tile: 'bg-cyan-100 dark:bg-cyan-500/15' },
  Guides: { text: 'text-slate-600 dark:text-slate-300', tile: 'bg-slate-100 dark:bg-slate-500/15' },
};

/** A small icon per sidebar section. Motion lives in the CSS, not here. */
export const GROUP_ICONS: Record<string, typeof Columns2> = {
  Compare: GitCompareArrows,
  JSON: Braces,
  Encode: Binary,
  Text: Type,
  Generate: Sparkles,
  Design: Palette,
  Image: ImageIcon,
  Video: Clapperboard,
  Audio: AudioLines,
  PDF: FileText,
  Web: Globe,
  Business: Briefcase,
  Code: Code2,
  Formatters: AlignLeft,
  Guides: BookOpen,
};

/** The category a page belongs to, if any. */
export function groupOf(id: PageId): string | undefined {
  return TOOL_GROUPS.find((g) => g.ids.includes(id as ToolPageId))?.label;
}

/** Groups of tools (everything but the guides). */
export const TOOL_ONLY_GROUPS = TOOL_GROUPS.filter((g) => g.label !== 'Guides');

const SideLink: React.FC<{
  href: string;
  active?: boolean;
  external?: boolean;
  Icon: typeof Columns2;
  iconClass?: string;
  children: React.ReactNode;
}> = ({ href, active, external, Icon, iconClass, children }) => (
  <a
    href={href}
    aria-current={active ? 'page' : undefined}
    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    className={cn(
      'flex min-h-9 items-center gap-1.5 rounded-lg py-0.5 pr-1 pl-1 text-[16.5px] transition-colors',
      // Selection is colour and weight only: no pill, no bar, so the open section stays one block
      active ? 'font-semibold text-foreground' : 'text-foreground/75 hover:text-foreground',
    )}
  >
    <Icon className={cn('size-[18px] shrink-0', iconClass)} aria-hidden="true" />
    {children}
  </a>
);

const SCROLL_KEY = 'toolspace-sidebar-scroll';
// Layout effects don't run when prerendering; plain effects stand in there
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Every page is a separate load, so the sidebar would start at the top each
 * time. Keep its scroll position across pages, and make sure the current
 * tool is in view.
 */
function useSidebarScroll(ref: React.RefObject<HTMLElement | null>, revealActive: boolean) {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      const saved = Number(sessionStorage.getItem(SCROLL_KEY));
      // The home page always starts at the top
      if (saved && revealActive) el.scrollTop = saved;
    } catch {
      // Storage unavailable: start at the top
    }
    const active = revealActive ? el.querySelector<HTMLElement>('[aria-current="page"]') : null;
    if (active) {
      const top = active.offsetTop - el.offsetTop;
      if (top < el.scrollTop || top + active.offsetHeight > el.scrollTop + el.clientHeight) {
        el.scrollTop = Math.max(0, top - el.clientHeight / 3);
      }
    }
    const save = () => {
      try {
        sessionStorage.setItem(SCROLL_KEY, String(Math.round(el.scrollTop)));
      } catch {
        // Ignore
      }
    };
    el.addEventListener('scroll', save, { passive: true });
    window.addEventListener('pagehide', save);
    return () => {
      el.removeEventListener('scroll', save);
      window.removeEventListener('pagehide', save);
    };
  }, [ref, revealActive]);
}

const OPEN_GROUPS_KEY = 'toolspace-sidebar-open';

/**
 * Every section starts closed, so the sidebar is a list of section names until
 * the visitor opens one. Nothing is opened for them by the page they landed on.
 */
function defaultOpenGroups(): Set<string> {
  return new Set();
}

/**
 * Which section is expanded. None of them start open; the one the visitor opened
 * stays open as they move between pages, because the choice is kept for the
 * session. Only one section opens at a time: a section holds up to 34 tools, and
 * two open at once buries the second one far below the fold. The first render is
 * always all closed, so the prerendered HTML and the browser agree, and the saved
 * choice is applied once the page is live.
 */
export function useOpenGroups() {
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(OPEN_GROUPS_KEY);
      if (saved && TOOL_GROUPS.some((g) => g.label === saved)) setOpen(saved);
    } catch {
      // Storage unavailable: the default stands
    }
  }, []);

  const toggle = useCallback((label: string) => {
    setOpen((previous) => {
      const next = previous === label ? null : label;
      try {
        sessionStorage.setItem(OPEN_GROUPS_KEY, next ?? '');
      } catch {
        // Storage unavailable: the choice lasts for this page only
      }
      return next;
    });
  }, []);

  const openSection = useCallback((label: string) => {
    setOpen(label);
    try {
      sessionStorage.setItem(OPEN_GROUPS_KEY, label);
    } catch {
      // Storage unavailable: the choice lasts for this page only
    }
  }, []);

  return [open, toggle, openSection] as const;
}

/** How many tools the sidebar lists, for the panel's own header. */
const TOOL_COUNT = TOOL_GROUPS.reduce((n, group) => n + group.ids.length, 0);

/** Left navigation listing every tool (desktop; on small screens the header menu has them). */
export function Sidebar({
  current,
  open: sidebarOpen,
  onToggle,
  topOnly,
}: {
  current: PageId;
  open: boolean;
  /** Collapses or opens the sidebar; the control lives in the sidebar's own header row. */
  onToggle: () => void;
  /** Show only the first few tools of each section, for a page that lists them all anyway. */
  topOnly?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const [open, toggle, openSection] = useOpenGroups();
  // A section picked from the collapsed rail, scrolled to once the panel is back
  const [pending, setPending] = useState<string | null>(null);
  // The list is the scroller now, so it is what gets restored and saved
  useSidebarScroll(navRef, current !== 'home');

  /**
   * Open a section at the top of the list. The panel sits below the section's own
   * header, so if the header is low on screen the tools open off the bottom edge
   * and the click looks like it did nothing. Scrolling first means the header is
   * near the top and the tools fill the panel.
   */
  const onSectionClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, label: string) => {
      const opening = open !== label;
      toggle(label);
      if (!opening) return;
      const scroller = navRef.current;
      if (!scroller) return;
      const button = event.currentTarget.getBoundingClientRect();
      const box = scroller.getBoundingClientRect();
      const head = headRef.current?.offsetHeight ?? 0;
      const room = box.height - (button.top - box.top);
      if (room >= Math.min(360, box.height * 0.6)) return;
      scroller.scrollTo({ top: scroller.scrollTop + button.top - box.top - head - 8, behavior: 'smooth' });
    },
    [open, toggle],
  );

  // Picking a section in the rail opens the panel on it, scrolled into view
  useEffect(() => {
    if (!sidebarOpen || !pending) return;
    const slug = pending.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const nav = navRef.current;
    const button = nav?.querySelector<HTMLElement>(`[aria-controls="sidebar-group-${slug}"]`);
    if (nav && button) {
      const top = button.getBoundingClientRect().top - nav.getBoundingClientRect().top;
      nav.scrollTo({ top: nav.scrollTop + top - 8, behavior: 'smooth' });
    }
    setPending(null);
  }, [sidebarOpen, pending]);

  /**
   * Collapsed, the panel is a rail of section icons: no labels, no chevrons, the
   * current section marked, and a divider before the way back to all tools.
   */
  if (!sidebarOpen) {
    const activeGroup = current === 'home' ? null : groupOf(current as ToolPageId);
    return (
      <aside ref={ref} id="tool-sidebar" className="tool-sidebar" aria-label="Tools" data-open={false} data-clarity-unmask="True">
        <div className="sidebar-head flex items-center justify-center">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={false}
            aria-controls="tool-sidebar"
            aria-label="Expand the tools list"
            title="Expand the tools list"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          </button>
        </div>
        <nav className="sidebar-rail flex flex-1 flex-col items-center gap-1" aria-label="Sections">
          {TOOL_GROUPS.map((group) => {
            const Icon = GROUP_ICONS[group.label] ?? LayoutGrid;
            const active = activeGroup === group.label;
            return (
              <button
                key={group.label}
                type="button"
                title={group.label}
                aria-label={group.label}
                aria-current={active ? 'true' : undefined}
                onClick={() => {
                  openSection(group.label);
                  setPending(group.label);
                  onToggle();
                }}
                className={cn('flex size-8 items-center justify-center rounded-lg transition-colors', active ? 'bg-muted' : 'hover:bg-muted/60')}
              >
                <Icon className={cn('size-[18px]', GROUP_COLORS[group.label]?.text)} aria-hidden="true" />
              </button>
            );
          })}
          <span className="mt-auto mb-1 h-px w-5 bg-border" aria-hidden="true" />
          <a
            href="/"
            title="All tools"
            aria-label="All tools"
            aria-current={current === 'home' ? 'page' : undefined}
            className={cn(
              'flex size-8 items-center justify-center rounded-lg transition-colors',
              current === 'home' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
            )}
          >
            <LayoutGrid className="size-[18px]" aria-hidden="true" />
          </a>
        </nav>
      </aside>
    );
  }

  return (
    <aside
      ref={ref}
      id="tool-sidebar"
      className="tool-sidebar"
      aria-label="Tools"
      data-clarity-unmask="True"
      data-open={sidebarOpen}
      // Collapsed, the rail is 44px: 8px each side leaves the 28px control centred with
      // nothing else in it. Set here rather than in CSS so a utility class cannot win.
      style={sidebarOpen ? undefined : { paddingLeft: 8, paddingRight: 8 }}
    >
      {/* The panel control, the way an app sidebar collapses: a panel icon with its chevron */}
      <div ref={headRef} className={cn('sidebar-head mb-1 flex items-center gap-2', sidebarOpen ? 'justify-between px-1' : 'justify-center px-0')}>
        {sidebarOpen && (
          <div className="sidebar-title flex items-baseline gap-2">
            <span className="text-[17px] font-semibold tracking-[-0.015em]">Tools</span>
            <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">{TOOL_COUNT}</span>
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={sidebarOpen}
          aria-controls="tool-sidebar"
          aria-label={sidebarOpen ? 'Collapse the tools list' : 'Expand the tools list'}
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
        >
          {sidebarOpen ? <PanelLeftClose className="size-4" aria-hidden="true" /> : <PanelLeftOpen className="size-4" aria-hidden="true" />}
        </button>
      </div>
      <nav className="flex min-h-0 flex-1 flex-col" aria-label="Tools">
        <div ref={navRef} className="sidebar-list flex min-h-0 flex-1 flex-col gap-2">
        {TOOL_GROUPS.map((group) => {
          const expanded = open === group.label;
          const panelId = `sidebar-group-${group.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          return (
            <div key={group.label} className="sidebar-group" data-open={expanded}>
              <button
                type="button"
                onClick={(event) => onSectionClick(event, group.label)}
                aria-expanded={expanded}
                aria-controls={panelId}
                className={cn(
                  'group flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-[15.5px] font-semibold tracking-[-0.01em] transition-colors',
                  // An open section keeps its own tint; only a closed one lights up under the pointer
                  expanded ? 'text-foreground' : 'text-foreground/80 hover:bg-muted/60 hover:text-foreground',
                )}
              >
                {(() => {
                  const GroupIcon = GROUP_ICONS[group.label] ?? LayoutGrid;
                  return <GroupIcon className={cn('group-icon size-[18px] shrink-0', GROUP_COLORS[group.label]?.text)} aria-hidden="true" />;
                })()}
                <span className="flex-1 text-left">{group.label.toLowerCase()}</span>
                <ChevronDown
                  className={cn('size-4 shrink-0 transition-transform duration-[180ms]', expanded && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
              <div id={panelId} inert={!expanded} data-open={expanded} className="sidebar-group-panel mt-1">
                {/* The open section reads as a tree: a dotted guide under the section icon, a stub to each tool */}
                <div className="sidebar-tree flex flex-col gap-0.5">
                {(topOnly ? group.ids.slice(0, topOnly) : group.ids).map((id) => (
                  <SideLink key={id} href={pageById(id).path} active={id === current} Icon={TOOL_ICONS[id]} iconClass={GROUP_COLORS[group.label]?.text}>
                    {pageById(id).name}
                  </SideLink>
                ))}
                </div>
              </div>
            </div>
          );
        })}
        </div>
        <div className="mt-2 flex flex-col gap-0.5 border-t pt-3">
          <SideLink href="/" active={current === 'home'} Icon={LayoutGrid}>
            All tools
          </SideLink>
          <SideLink href={`${REPO_URL}/issues`} external Icon={Lightbulb}>
            Suggest a tool
          </SideLink>
        </div>
      </nav>
    </aside>
  );
}

export { useSidebarOpen } from './sidebarStore';

/**
 * App-style layout for a tool: sidebar on the left; on the right a compact
 * heading, the tool, then whatever follows (how-to, FAQ).
 */

export default function ToolShell({
  current,
  title,
  description,
  editing,
  actions,
  tool,
  children,
}: {
  current: ToolPageId;
  title: string;
  description: React.ReactNode;
  /** A second line under the description: what the page can be edited with. */
  editing?: string;
  /** Buttons at the right of the heading. */
  actions?: React.ReactNode;
  tool: React.ReactNode;
  /** Content below the tool. */
  children?: React.ReactNode;
}) {
  const [sidebarOpen, toggleSidebar] = useSidebarOpen();

  return (
    <div className="page-wide tool-shell" data-sidebar={sidebarOpen ? 'open' : 'closed'}>
      <Sidebar current={current} open={sidebarOpen} onToggle={toggleSidebar} />
      <main id="top" className="min-w-0 pt-6 lg:pl-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          {/* Static text, shown in Clarity recordings; the tool below stays masked (src/lib/clarity.ts) */}
          <div className="min-w-0" data-clarity-unmask="True">
            <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.025em]">{title}</h1>
            <p className="mt-1 max-w-[80ch] text-[14.5px] text-muted-foreground">{description}</p>
            {editing && <p className="mt-1 max-w-[80ch] text-[14px] text-muted-foreground">{editing}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        <section id="tool" aria-label={title}>
          {tool}
        </section>
        {children && <div data-clarity-unmask="True">{children}</div>}
      </main>
    </div>
  );
}

/** How-it-works steps and FAQ, compact, under a tool. */
export function ToolGuide({
  steps,
  faq,
  stepsTitle = 'How it works',
  example,
  mistakes,
  related,
  sources,
}: {
  steps: { title: string; body: string }[];
  faq: { q: string; a: string }[];
  stepsTitle?: string;
  related?: PageId[];
  example?: { intro: string; inputLabel: string; input: string; outputLabel: string; output: string; note?: string };
  mistakes?: { title: string; body: string }[];
  sources?: { title: string; url: string; about: string }[];
}) {
  return (
    <>
      {example && (
        <section id="example" className="mt-12 border-t pt-10" aria-labelledby="example-heading">
          <h2 id="example-heading" className="text-[18px] font-semibold tracking-[-0.015em]">
            Worked example
          </h2>
          <p className="mt-2 max-w-[80ch] text-[14.5px] text-muted-foreground">{example.intro}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {(
              [
                [example.inputLabel, example.input],
                [example.outputLabel, example.output],
              ] as const
            ).map(([label, text]) => (
              <figure key={label} className="min-w-0 overflow-hidden rounded-xl border bg-card">
                <figcaption className="border-b px-3 py-2 font-mono text-[11.5px] text-muted-foreground">{label}</figcaption>
                <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap">{text}</pre>
              </figure>
            ))}
          </div>
          {example.note && <p className="mt-3 max-w-[80ch] text-[14px] text-muted-foreground">{example.note}</p>}
        </section>
      )}
      {mistakes && (
        <section id="mistakes" className="mt-12 border-t pt-10" aria-labelledby="mistakes-heading">
          <h2 id="mistakes-heading" className="text-[18px] font-semibold tracking-[-0.015em]">
            Common mistakes
          </h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {mistakes.map((m) => (
              <li key={m.title} className="rounded-xl border p-4">
                <h3 className="text-[14.5px] font-semibold">{m.title}</h3>
                <p className="mt-1 text-[14px] text-muted-foreground">{m.body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    <section id="how" className="mt-12 grid items-start gap-x-12 gap-y-10 border-t pt-10 md:grid-cols-2">
      <div>
        <h2 className="text-[18px] font-semibold tracking-[-0.015em]">{stepsTitle}</h2>
        <ol className="mt-4 space-y-4">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full border font-mono text-xs">{i + 1}</span>
              <div>
                <h3 className="text-[14.5px] font-semibold">{step.title}</h3>
                <p className="mt-0.5 text-[14px] text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <h2 className="text-[18px] font-semibold tracking-[-0.015em]">Questions</h2>
        {/* Closed until asked for: the answers are here for whoever wants them, but
            they don't push the page down for everyone who just came to use the tool. */}
        <div className="mt-4 divide-y border-t border-b">
          {faq.map(({ q, a }) => (
            <details key={q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-[14.5px] font-semibold marker:content-none hover:text-foreground/80 [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-1 max-w-[80ch] pb-3 text-[14px] text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
      {sources && sources.length > 0 && (
        <section id="sources" className="mt-10 border-t pt-8" aria-labelledby="sources-heading">
          <h2 id="sources-heading" className="text-[15px] font-semibold">
            Sources
          </h2>
          <p className="mt-1 max-w-[80ch] text-[14px] text-muted-foreground">The standards and references the tool and the answers above are based on.</p>
          <ul className="mt-3 space-y-1.5 text-[14px]">
            {sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} className="font-medium underline underline-offset-4 hover:text-foreground/80" rel="noopener noreferrer">
                  {s.title}
                </a>
                <span className="text-muted-foreground"> ({new URL(s.url).hostname.replace(/^www\./, '')}): {s.about}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {related && related.length > 0 && (
        <nav className="mt-10 border-t pt-8" aria-label="Related tools">
          <h2 className="text-[15px] font-semibold">Related tools</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {related.map((id) => {
              const Icon = TOOL_ICONS[id as ToolPageId];
              return (
                <li key={id}>
                  <a href={pageById(id).path} className="inline-flex h-9 items-center gap-2 rounded-lg border bg-card px-3 text-[14px] transition-colors hover:border-foreground/25">
                    {Icon && <Icon className={cn('size-4', GROUP_COLORS[groupOf(id) ?? 'Guides']?.text)} aria-hidden="true" />}
                    {pageById(id).name}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}

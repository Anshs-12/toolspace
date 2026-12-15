import React, { useEffect, useState } from 'react';
import { ChevronDown, LayoutGrid, Menu, Moon, PanelLeftOpen, Search, Star, Sun } from 'lucide-react';
import type { ResolvedTheme, ThemeChoice } from '@/lib/theme';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { pageById, REPO_URL, type PageId } from '@/site';
import CommandPalette from './CommandPalette';
import { GROUP_ICONS, GROUP_COLORS, TOOL_GROUPS, useOpenGroups } from './ToolShell';
import { useSidebarOpen } from './sidebarStore';
import { GitHubIcon, LogoMark } from './Icons';
import { formatStars, useRepoStars } from '@/lib/repoStars';

const SITE_LINKS: PageId[] = ['home', 'about', 'contact'];

/** Whether the OS prefers dark, read live. */
function systemDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** One sun/moon switch. Follows the system until flipped; flipping back to the system's choice follows it again. */
function ThemeSwitch({ resolved, onChange }: { resolved: ResolvedTheme; onChange: (choice: ThemeChoice) => void }) {
  const next: ResolvedTheme = resolved === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${next} theme`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          className="bg-card"
          aria-label={label}
          onClick={() => onChange(next === (systemDark() ? 'dark' : 'light') ? 'system' : next)}
        >
          {resolved === 'dark' ? <Sun /> : <Moon />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

interface SiteHeaderProps {
  /** The page being shown, marked in the menu. */
  current: PageId;
  /** Tool pages: full width, to line up with the sidebar. */
  app?: boolean;
  resolvedTheme: ResolvedTheme;
  onThemeChange: (choice: ThemeChoice) => void;
}

const SiteHeader: React.FC<SiteHeaderProps> = ({ current, app = false, resolvedTheme, onThemeChange }) => {
  const [openGroup, toggleGroup] = useOpenGroups();
  // Collapsed, the panel is gone entirely, so the way back lives here, beside the logo
  const [sidebarOpen, toggleSidebar] = useSidebarOpen();
  const [paletteOpen, setPaletteOpen] = useState(false);
  // Filled in after load from GitHub's public API; stays null (no count shown) if it can't be read
  const stars = formatStars(useRepoStars());
  // Prerendered pages don't know the platform; ⌘ is the guess until the browser says otherwise
  const [mod, setMod] = useState('⌘');
  // Set once the keyboard shortcut is listening (pages are prerendered, so the HTML arrives first)
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod('Ctrl');
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    setReady(true);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="site-header" data-ready={ready || undefined} data-clarity-unmask="True">
      <div className={cn(app ? 'page-wide' : 'page', 'flex h-16 items-center gap-3')}>
        {app && !sidebarOpen && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={false}
            aria-controls="tool-sidebar"
            aria-label="Expand the tools list"
            title="Expand the tools list"
            className="-ml-1 hidden size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground lg:inline-flex"
          >
            <PanelLeftOpen className="size-[18px]" aria-hidden="true" />
          </button>
        )}
        <a
          href={current === 'home' ? '#top' : '/'}
          className="flex items-center gap-2.5"
          aria-label={current === 'home' ? 'toolspace, back to top' : 'toolspace home'}
        >
          <LogoMark size={32} />
          <span className="text-[21px] leading-none font-semibold tracking-tight">toolspace</span>
        </a>

        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant="outline"
              tabIndex={0}
              className="ml-1 hidden h-7 gap-2 rounded-full border bg-transparent px-3 font-mono text-[11.5px] font-normal text-foreground sm:inline-flex"
            >
              <span className="live-dot" aria-hidden="true" />
              runs locally · free
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-60 text-center">Your input never leaves this tab: no uploads, no accounts.</TooltipContent>
        </Tooltip>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          aria-label="Search tools"
          aria-keyshortcuts="Meta+K Control+K"
          className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg border bg-card px-2.5 text-[13.5px] text-muted-foreground transition-colors hover:text-foreground sm:w-56 lg:w-64"
        >
          <Search className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Search tools…</span>
          <kbd className="ml-auto hidden rounded border bg-background px-1.5 font-mono text-[11px] sm:inline">{mod} K</kbd>
        </button>

        <nav className="hidden items-center lg:flex" aria-label="Site">
          {(['about', 'contact'] as const).map((id) => (
            <Button key={id} asChild variant="ghost" size="sm" className="h-9 px-3 text-[14px] font-normal text-muted-foreground">
              <a href={pageById(id).path} aria-current={current === id ? 'page' : undefined}>
                {pageById(id).name}
              </a>
            </Button>
          ))}
        </nav>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button asChild variant="outline" size="icon-sm" className={cn('hidden bg-card sm:inline-flex', stars && 'w-auto gap-1.5 px-2.5')}>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={stars ? `toolspace on GitHub, ${stars} stars` : 'toolspace on GitHub'}
              >
                <GitHubIcon className="size-4" />
                {stars && (
                  <span className="inline-flex items-center gap-0.5 font-mono text-[12px] text-muted-foreground">
                    <Star className="size-3 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                    {stars}
                  </span>
                )}
              </a>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Source on GitHub</TooltipContent>
        </Tooltip>

        <ThemeSwitch resolved={resolvedTheme} onChange={onThemeChange} />

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon-sm" className="bg-card lg:hidden" aria-label="Menu">
              <Menu />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-[75svh] w-64 overflow-y-auto">
            {TOOL_GROUPS.map((group) => {
              const expanded = openGroup === group.label;
              return (
                <React.Fragment key={group.label}>
                  <DropdownMenuItem
                    aria-expanded={expanded}
                    onSelect={(event) => {
                      // Keep the menu open so the group can be opened in place
                      event.preventDefault();
                      toggleGroup(group.label);
                    }}
                    className="group justify-between font-mono text-[12px] font-semibold text-foreground/80"
                  >
                    <span className="flex items-center gap-2">
                      {(() => {
                        const GroupIcon = GROUP_ICONS[group.label] ?? LayoutGrid;
                        return <GroupIcon className={cn('group-icon size-3.5 shrink-0', GROUP_COLORS[group.label]?.text)} aria-hidden="true" />;
                      })()}
                      {group.label.toLowerCase()}
                    </span>
                    <ChevronDown className={cn('size-3.5 transition-transform duration-[180ms]', expanded && 'rotate-180')} aria-hidden="true" />
                  </DropdownMenuItem>
                  {expanded
                    ? group.ids.map((id) => (
                        <DropdownMenuItem key={id} asChild>
                          <a href={pageById(id).path} aria-current={id === current ? 'page' : undefined} className={id === current ? 'font-semibold' : undefined}>
                            {pageById(id).name}
                          </a>
                        </DropdownMenuItem>
                      ))
                    : null}
                </React.Fragment>
              );
            })}
            <DropdownMenuSeparator />
            {SITE_LINKS.map((id) => (
              <DropdownMenuItem key={id} asChild>
                <a href={pageById(id).path} aria-current={id === current ? 'page' : undefined}>
                  {pageById(id).name}
                </a>
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem asChild>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
};

export default SiteHeader;

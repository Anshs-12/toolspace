import { describe, expect, it } from 'vitest';
import { GROUP_COLORS, TOOL_GROUPS, TOOL_ICONS } from '@/components/ToolShell';
import { PAGES } from '@/site';
import { isSectionPage } from '@/sections/landings';

/**
 * A group without a colour takes the home page down: its tool cards read
 * `GROUP_COLORS[group].tile` with no guard, so a missing entry is a crash at
 * build time rather than a missing shade.
 */
describe('tool groups', () => {
  it('gives every group a colour', () => {
    for (const group of TOOL_GROUPS) {
      expect(GROUP_COLORS[group.label], group.label).toBeDefined();
      expect(GROUP_COLORS[group.label]!.text, group.label).toMatch(/^text-/);
      expect(GROUP_COLORS[group.label]!.tile, group.label).toMatch(/^bg-/);
    }
  });

  it('puts every tool in exactly one group, with an icon', () => {
    const listed = TOOL_GROUPS.flatMap((group) => group.ids);
    expect(new Set(listed).size).toBe(listed.length);
    for (const page of PAGES) {
      if (['home', 'tic-tac-toe', 'about', 'contact', 'mcp', 'privacy', 'terms', 'diff-checker', 'json-diff'].includes(page.id)) continue;
      if (page.id.startsWith('guide-')) continue;
      // A section landing lists tools, it is not one
      if (isSectionPage(page.id)) continue;
      expect(listed, page.id).toContain(page.id);
      expect(TOOL_ICONS[page.id as keyof typeof TOOL_ICONS], page.id).toBeDefined();
    }
  });
});

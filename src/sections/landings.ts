/**
 * The section landing pages: one entry per sidebar section that has a page of its
 * own. Everything on the page is computed from these entries and from TOOL_GROUPS,
 * so adding a section is a data change, not a hand-written page.
 */
export const SECTION_LANDINGS = {
  'pdf-tools': {
    /** The sidebar section this page stands for. */
    group: 'PDF',
    /** What the hero calls the section, and what the count is counted in. */
    label: 'PDF',
    tagline: 'Merge, split, organise, compress and convert PDFs, and edit the pages in the same window: type, draw, highlight, cover an area, move a line of text. The file stays on your device; nothing is uploaded.',
    /** Three strongest tools: the first carries the large card. */
    featured: ['merge-pdf', 'split-pdf', 'compress-pdf'],
    /** Which abstract drawing sits in the large card. */
    visual: 'pages',
    /** Tall large card beside two stacked ones. */
    layout: 'tall' as const,
    /** Long-form guide for this section, linked from the hero. */
    guide: 'guide-pdf-tools' as const,
  },
  'web-tools': {
    group: 'Web',
    label: 'Web',
    tagline:
      'Tags, crawler files and headers: write the meta tags, robots.txt, llms.txt, sitemap and structured data a site needs, and see the search result before you publish. The file stays on your device; nothing is uploaded.',
    featured: ['meta-tag-generator', 'robots-txt', 'json-ld'],
    visual: 'markup',
    layout: 'tall' as const,
    layoutNote: undefined,
  },
  'image-tools': {
    group: 'Image',
    label: 'Image',
    tagline: 'Compress, resize and convert images in the browser. No upload, no quality guesswork, no sign-up.',
    featured: ['image-compressor', 'image-resizer', 'exif-remover'],
    visual: 'pixels',
    /** Two small cards on top, one wide card underneath with the drawing beside the text. */
    layout: 'wide' as const,
  },
} as const;

export type SectionPageId = keyof typeof SECTION_LANDINGS;

export function isSectionPage(id: string): id is SectionPageId {
  return id in SECTION_LANDINGS;
}

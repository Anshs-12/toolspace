import type { ReactNode } from 'react';

/**
 * The cartoon set used by the three landing directions: one stroke weight, round
 * caps, slightly irregular lines so it reads as drawn rather than plotted. Colour
 * comes from the cell it sits in: currentColor is the ink, --i1/--i2/--i3 are the
 * palette, so one drawing works in every direction.
 */
const S = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const D: Record<string, ReactNode> = {
  // A page with a signature line and a pen stroke across it
  sign: (
    <>
      <path d="M34 18c0-1.4 1-2.4 2.4-2.4h44l16 15.6V86c0 1.4-1 2.4-2.4 2.4H36.4c-1.4 0-2.4-1-2.4-2.4Z" {...S} fill="var(--i1)" fillOpacity="0.1" />
      <path d="M80 15.6v15.4h15.6" {...S} />
      <path d="M46 40h34M46 50h24" {...S} opacity="0.5" />
      <path d="M46 74c6-10 10 6 16-2s8-8 12-2 8 2 12-4" {...S} stroke="var(--i2)" strokeWidth="2.6" />
      <path d="M42 82h52" {...S} opacity="0.35" />
    </>
  ),

  // Two pages, the front one with a face
  pages: (
    <>
      <path d="M34 20c0-1.4 1-2.4 2.4-2.4h30l14 13.6v40c0 1.4-1 2.4-2.4 2.4H36.4c-1.4 0-2.4-1-2.4-2.4Z" {...S} opacity="0.5" />
      <path d="M48 34c0-1.4 1-2.4 2.4-2.4h30L95 45.2V86c0 1.4-1 2.4-2.4 2.4H50.4c-1.4 0-2.4-1-2.4-2.4Z" {...S} fill="var(--i1)" fillOpacity="0.16" />
      <path d="M80 32v12h13" {...S} />
      <circle cx="60" cy="58" r="2.2" fill="currentColor" />
      <circle cx="74" cy="58" r="2.2" fill="currentColor" />
      <path d="M60 68c3.2 3.4 11 3.4 14.2 0" {...S} />
    </>
  ),

  // Scissors cutting a dashed line
  scissors: (
    <>
      <path d="M18 74h104" stroke="currentColor" strokeWidth="2.2" strokeDasharray="6 7" strokeLinecap="round" opacity="0.45" />
      <path d="M44 26 84 68" {...S} />
      <path d="M96 26 56 68" {...S} />
      <circle cx="47" cy="74" r="8.5" {...S} fill="var(--i1)" fillOpacity="0.2" />
      <circle cx="93" cy="74" r="8.5" {...S} fill="var(--i1)" fillOpacity="0.2" />
    </>
  ),

  // Braces with a tick between them
  braces: (
    <>
      <path d="M56 20c-7 0-9 4-9 9v10c0 6-3 9-9 11 6 2 9 5 9 11v10c0 5 2 9 9 9" {...S} />
      <path d="M84 20c7 0 9 4 9 9v10c0 6 3 9 9 11-6 2-9 5-9 11v10c0 5-2 9-9 9" {...S} />
      <path d="M60 52l7 8 15-18" {...S} stroke="var(--i2)" strokeWidth="2.6" />
    </>
  ),

  // A paint palette with three blobs
  palette: (
    <>
      <path d="M70 18c26 0 46 15 46 33 0 11-9 15-18 15h-8c-6 0-9 4-9 9 0 6-5 8-11 8-24 0-46-14-46-32S44 18 70 18Z" {...S} fill="var(--i1)" fillOpacity="0.14" />
      <circle cx="52" cy="38" r="5.5" fill="var(--i2)" fillOpacity="0.75" />
      <circle cx="76" cy="32" r="5.5" fill="var(--i3)" fillOpacity="0.8" />
      <circle cx="44" cy="62" r="5.5" fill="var(--i1)" fillOpacity="0.7" />
    </>
  ),

  // A cassette tape
  cassette: (
    <>
      <path d="M20 30c0-2.2 1.8-4 4-4h92c2.2 0 4 1.8 4 4v42c0 2.2-1.8 4-4 4H24c-2.2 0-4-1.8-4-4Z" {...S} fill="var(--i1)" fillOpacity="0.12" />
      <circle cx="50" cy="52" r="9" {...S} />
      <circle cx="90" cy="52" r="9" {...S} />
      <path d="M46 76h48" {...S} opacity="0.5" />
      <path d="M59 52h22" {...S} opacity="0.6" />
    </>
  ),

  // A film strip with a star
  film: (
    <>
      <path d="M26 20h88c2.2 0 4 1.8 4 4v52c0 2.2-1.8 4-4 4H26c-2.2 0-4-1.8-4-4V24c0-2.2 1.8-4 4-4Z" {...S} />
      <path d="M22 32h104M22 68h104" {...S} opacity="0.5" />
      {[30, 46, 62, 78, 94, 110].map((x) => (
        <rect key={x} x={x} y="23" width="8" height="6" rx="1.5" fill="currentColor" opacity="0.35" />
      ))}
      {[30, 46, 62, 78, 94, 110].map((x) => (
        <rect key={`b${x}`} x={x} y="71" width="8" height="6" rx="1.5" fill="currentColor" opacity="0.35" />
      ))}
      <path d="M70 38l4.5 9.4 10 1.4-7.3 7.1 1.8 10-9-4.8-9 4.8 1.8-10-7.3-7.1 10-1.4Z" fill="var(--i3)" fillOpacity="0.8" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),

  // A framed picture: hills and a sun
  frame: (
    <>
      <path d="M24 24c0-2.2 1.8-4 4-4h84c2.2 0 4 1.8 4 4v52c0 2.2-1.8 4-4 4H28c-2.2 0-4-1.8-4-4Z" {...S} fill="var(--i1)" fillOpacity="0.1" />
      <circle cx="52" cy="42" r="8" fill="var(--i3)" fillOpacity="0.85" />
      <path d="M26 70l24-22 18 16 14-12 26 18" {...S} stroke="var(--i2)" />
    </>
  ),

  // A padlock
  lock: (
    <>
      <path d="M50 44v-8c0-9 6-15 15-15s15 6 15 15v8" {...S} />
      <path d="M38 44h54c2.2 0 4 1.8 4 4v32c0 2.2-1.8 4-4 4H38c-2.2 0-4-1.8-4-4V48c0-2.2 1.8-4 4-4Z" {...S} fill="var(--i1)" fillOpacity="0.18" />
      <circle cx="65" cy="60" r="4" fill="currentColor" />
      <path d="M65 64v9" {...S} />
    </>
  ),

  // A plug with a curly wire
  plug: (
    <>
      <path d="M46 30v-10M64 30v-10" {...S} />
      <path d="M38 30h34c2.2 0 4 1.8 4 4v10c0 9-7 16-16 16s-16-7-16-16V34c0-2.2 1.8-4 4-4Z" {...S} fill="var(--i2)" fillOpacity="0.18" />
      <path d="M55 60v8c0 8-6 10-6 16s6 8 12 8h26c8 0 10-6 16-6" {...S} stroke="var(--i2)" />
      <circle cx="105" cy="86" r="5" fill="var(--i2)" fillOpacity="0.7" />
    </>
  ),

  // A gear with a small wrench
  gear: (
    <>
      <circle cx="58" cy="52" r="20" {...S} fill="var(--i1)" fillOpacity="0.12" />
      <circle cx="58" cy="52" r="7" {...S} />
      <path d="M58 24v-8M58 88v-8M86 52h8M22 52h8M78 32l6-6M32 78l6-6M78 72l6 6M32 26l6 6" {...S} />
      <path d="M104 26l8 8-26 26-8-8Z" {...S} stroke="var(--i2)" fill="var(--i2)" fillOpacity="0.16" />
    </>
  ),

  // A letter block
  type: (
    <>
      <rect x="26" y="20" width="88" height="60" rx="8" {...S} fill="var(--i1)" fillOpacity="0.14" />
      <path d="M46 64l12-26 12 26M50 56h16" {...S} strokeWidth="2.6" />
      <path d="M86 64V42h6c4 0 6 2 6 5s-2 5-6 5h-6" {...S} stroke="var(--i2)" strokeWidth="2.4" />
    </>
  ),

  // A bento box: squares of different sizes
  bento: (
    <>
      <rect x="20" y="20" width="44" height="60" rx="7" {...S} fill="var(--i1)" fillOpacity="0.16" />
      <rect x="72" y="20" width="48" height="26" rx="7" {...S} fill="var(--i2)" fillOpacity="0.16" />
      <rect x="72" y="54" width="20" height="26" rx="7" {...S} fill="var(--i3)" fillOpacity="0.3" />
      <rect x="100" y="54" width="20" height="26" rx="7" {...S} />
    </>
  ),

  // A desk scene: paper, mug, pencil, plant. The one big drawing.
  desk: (
    <>
      <path d="M12 82h116" {...S} opacity="0.5" />
      <path d="M24 82V34c0-2.2 1.8-4 4-4h40c2.2 0 4 1.8 4 4v48" {...S} fill="var(--i1)" fillOpacity="0.1" />
      <path d="M34 44h28M34 54h28M34 64h18" {...S} opacity="0.55" />
      <path d="M80 70c0-8 6-14 14-14s14 6 14 14v8a4 4 0 0 1-4 4H84a4 4 0 0 1-4-4Z" {...S} fill="var(--i3)" fillOpacity="0.35" />
      <path d="M108 62c6 0 8 3 8 7s-3 7-8 7" {...S} />
      <path d="M20 30c-4-8 4-10 0-18M28 28c-4-7 3-9 0-16" {...S} stroke="var(--i2)" opacity="0.8" />
      <path d="M96 40l16-16 6 6-16 16-8 2Z" {...S} stroke="var(--i2)" fill="var(--i2)" fillOpacity="0.15" />
    </>
  ),

  // A magnifier over a line of text
  search: (
    <>
      <circle cx="60" cy="48" r="22" {...S} fill="var(--i1)" fillOpacity="0.1" />
      <path d="M76 64l18 18" {...S} strokeWidth="3" />
      <path d="M50 44h20M50 54h12" {...S} opacity="0.6" />
    </>
  ),

  // A page being scanned: a bar of light across it
  scan: (
    <>
      <path d="M40 24c0-2.2 1.8-4 4-4h52c2.2 0 4 1.8 4 4v56c0 2.2-1.8 4-4 4H44c-2.2 0-4-1.8-4-4Z" {...S} fill="var(--i1)" fillOpacity="0.1" />
      <path d="M52 36h36M52 46h36M52 56h24" {...S} opacity="0.55" />
      <path d="M24 66h92" {...S} stroke="var(--i2)" strokeWidth="3" />
      <path d="M28 76h12M100 76h12" {...S} opacity="0.4" />
    </>
  ),

  // A QR block: three finder squares and a few modules
  qr: (
    <>
      <rect x="30" y="18" width="80" height="64" rx="6" {...S} fill="var(--i1)" fillOpacity="0.1" />
      <rect x="38" y="26" width="18" height="18" rx="3" {...S} strokeWidth="2.4" />
      <rect x="84" y="26" width="18" height="18" rx="3" {...S} strokeWidth="2.4" />
      <rect x="38" y="56" width="18" height="18" rx="3" {...S} strokeWidth="2.4" />
      <rect x="44" y="32" width="6" height="6" fill="currentColor" />
      <rect x="90" y="32" width="6" height="6" fill="currentColor" />
      <rect x="44" y="62" width="6" height="6" fill="currentColor" />
      <rect x="66" y="30" width="8" height="8" fill="var(--i2)" fillOpacity="0.8" />
      <rect x="66" y="52" width="8" height="8" fill="currentColor" opacity="0.6" />
      <rect x="86" y="56" width="10" height="10" fill="var(--i2)" fillOpacity="0.6" />
    </>
  ),

  // A key with a tag
  key: (
    <>
      <circle cx="44" cy="50" r="13" {...S} fill="var(--i1)" fillOpacity="0.16" />
      <path d="M56 50h44" {...S} />
      <path d="M88 50v10M98 50v7" {...S} />
      <path d="M44 37v-8" {...S} opacity="0.5" />
    </>
  ),

  // Two pages side by side, the changed line marked
  compare: (
    <>
      <rect x="14" y="22" width="42" height="56" rx="4" {...S} fill="var(--i1)" fillOpacity="0.16" />
      <path d="M22 38h26M22 50h18M22 62h26" {...S} />
      <rect x="84" y="22" width="42" height="56" rx="4" {...S} />
      <path d="M92 38h26M92 50h18M92 62h26" {...S} stroke="var(--i2)" />
    </>
  ),

  // Two arrows swapping
  swap: (
    <>
      <path d="M26 40h70" {...S} />
      <path d="M88 30l10 10-10 10" {...S} />
      <path d="M114 62H44" {...S} stroke="var(--i2)" />
      <path d="M52 52l-10 10 10 10" {...S} stroke="var(--i2)" />
    </>
  ),
};

export type IllName = keyof typeof D;

/** One drawing, sized by its container. */
export function Ill({ name, className = '' }: { name: IllName; className?: string }) {
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden="true" focusable="false">
      {D[name]}
    </svg>
  );
}

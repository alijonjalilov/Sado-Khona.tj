/* Original generative covers: every title gets a Persian arch (mihrab) with its own motif. */
import { memo, type ReactNode } from 'react';
import type { CoverMotif, CoverSpec, CoverTone } from '../data/types';

const TONES: Record<CoverTone, { bg: string; fg: string; accent: string }> = {
  red: { bg: '#8F2929', fg: '#F0EDE6', accent: '#101010' },
  ink: { bg: '#101010', fg: '#F0EDE6', accent: '#B64A43' },
  cream: { bg: '#F0EDE6', fg: '#101010', accent: '#8F2929' },
  graphite: { bg: '#1B1B1B', fg: '#F0EDE6', accent: '#B64A43' },
  paper: { bg: '#FFFFFF', fg: '#101010', accent: '#8F2929' },
};

export const ARCH = 'M40 286 V150 C40 98 96 66 150 34 C204 66 260 98 260 150 V286 Z';

function Motif({ motif, fg, accent, id }: { motif: CoverMotif; fg: string; accent: string; id: string }) {
  const s = { fill: 'none', stroke: fg, strokeWidth: 1.4 } as const;
  const items: Record<CoverMotif, ReactNode> = {
    arch: (
      <g {...s}>
        {[0, 18, 36, 54, 72].map((d) => (
          <path key={d} d={`M${40 + d} 300 V${150 + d * 0.6} C${40 + d} ${98 + d} ${96 + d * 0.5} ${66 + d * 1.1} 150 ${34 + d * 1.25} C${204 - d * 0.5} ${66 + d * 1.1} ${260 - d} ${98 + d} ${260 - d} ${150 + d * 0.6} V300`} opacity={1 - d / 110} />
        ))}
        <circle cx="150" cy="210" r="14" fill={accent} stroke="none" />
      </g>
    ),
    star: (
      <g {...s} transform="translate(150 180)">
        {[78, 54, 30].map((r, i) => (
          <g key={r} opacity={1 - i * 0.22}>
            <rect x={-r} y={-r} width={r * 2} height={r * 2} />
            <rect x={-r} y={-r} width={r * 2} height={r * 2} transform="rotate(45)" />
          </g>
        ))}
        <circle r="10" fill={accent} stroke="none" />
      </g>
    ),
    waves: (
      <g {...s}>
        {Array.from({ length: 9 }, (_, i) => {
          const y = 110 + i * 20;
          const a = 6 + Math.sin(i) * 9;
          return <path key={i} d={`M30 ${y} C70 ${y - a} 110 ${y + a} 150 ${y} S230 ${y - a} 270 ${y}`} opacity={0.35 + (i % 3) * 0.25} />;
        })}
        <path d="M30 190 C70 160 110 220 150 190 S230 160 270 190" stroke={accent} strokeWidth="3" />
      </g>
    ),
    sun: (
      <g {...s} transform="translate(150 200)">
        <circle r="46" fill={accent} stroke="none" />
        {Array.from({ length: 36 }, (_, i) => {
          const a = (i / 36) * Math.PI * 2;
          const r2 = i % 2 ? 96 : 118;
          return <line key={i} x1={Math.cos(a) * 58} y1={Math.sin(a) * 58} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2} opacity="0.75" />;
        })}
      </g>
    ),
    lines: (
      <g stroke={fg} strokeWidth="2" strokeLinecap="round">
        {Array.from({ length: 14 }, (_, i) => {
          const w = 40 + Math.abs(Math.sin(i * 1.7)) * 160;
          return <line key={i} x1={150 - w / 2} x2={150 + w / 2} y1={96 + i * 14} y2={96 + i * 14} opacity={i === 7 ? 1 : 0.55} stroke={i === 7 ? accent : fg} />;
        })}
      </g>
    ),
    rings: (
      <g {...s}>
        {[24, 44, 64, 84, 104, 124].map((r, i) => (
          <circle key={r} cx={120 + i * 4} cy={190} r={r} opacity={1 - i * 0.12} />
        ))}
        <circle cx="120" cy="190" r="10" fill={accent} stroke="none" />
      </g>
    ),
    moon: (
      <g>
        <circle cx="150" cy="180" r="64" fill={fg} />
        <circle cx="176" cy="164" r="58" fill={`url(#bg-${id})`} />
        {[
          [80, 110], [212, 238], [96, 252], [226, 108], [64, 200], [240, 180], [120, 92],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.6} fill={i === 2 ? accent : fg} />
        ))}
      </g>
    ),
    tile: (
      <g {...s} strokeWidth="1">
        {Array.from({ length: 5 }, (_, r) =>
          Array.from({ length: 4 }, (_, c) => {
            const x = 60 + c * 60;
            const y = 80 + r * 56;
            return (
              <g key={`${r}-${c}`} transform={`translate(${x} ${y})`} opacity={(r + c) % 3 === 0 ? 1 : 0.5}>
                <rect x="-16" y="-16" width="32" height="32" />
                <rect x="-16" y="-16" width="32" height="32" transform="rotate(45)" />
              </g>
            );
          }),
        )}
        <g transform="translate(150 192)">
          <rect x="-16" y="-16" width="32" height="32" fill={accent} stroke="none" />
          <rect x="-16" y="-16" width="32" height="32" fill={accent} stroke="none" transform="rotate(45)" />
        </g>
      </g>
    ),
    eye: (
      <g {...s}>
        <path d="M50 190 Q150 100 250 190 Q150 280 50 190 Z" strokeWidth="1.6" />
        <circle cx="150" cy="190" r="40" />
        <circle cx="150" cy="190" r="18" fill={accent} stroke="none" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={70 + i * 20} y1="110" x2={70 + i * 20} y2="122" opacity="0.6" />
        ))}
      </g>
    ),
    river: (
      <g {...s}>
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M${70 + i * 26} 40 C${30 + i * 26} 130 ${170 + i * 14} 200 ${110 + i * 20} 310`} opacity={0.3 + (i % 3) * 0.25} stroke={i === 3 ? accent : fg} strokeWidth={i === 3 ? 3 : 1.4} />
        ))}
      </g>
    ),
  };
  return <>{items[motif]}</>;
}

interface Props {
  spec: CoverSpec;
  title?: string;
  subtitle?: string;
  /** Unique id per instance (SVG clip ids). */
  uid: string;
  className?: string;
  /** Hide printed text (for very small thumbnails). */
  bare?: boolean;
  label?: string;
}

export const Cover = memo(function Cover({ spec, title, subtitle, uid, className = '', bare, label }: Props) {
  const tone = TONES[spec.tone];
  const id = uid.replace(/[^a-z0-9-]/gi, '');
  return (
    <div
      role="img"
      aria-label={label ?? title}
      className={`relative isolate aspect-[3/4] overflow-hidden ${className}`}
      style={{ background: tone.bg, color: tone.fg, containerType: 'inline-size' }}
    >
      <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <clipPath id={`clip-${id}`}>
            <path d={ARCH} />
          </clipPath>
          <linearGradient id={`bg-${id}`}>
            <stop offset="0" stopColor={tone.bg} />
            <stop offset="1" stopColor={tone.bg} />
          </linearGradient>
        </defs>
        <g clipPath={`url(#clip-${id})`}>
          <Motif motif={spec.motif} fg={tone.fg} accent={tone.accent} id={id} />
        </g>
        <path d={ARCH} fill="none" stroke={tone.fg} strokeWidth="1.2" opacity="0.9" />
      </svg>
      {!bare && title && (
        <div className="absolute inset-x-0 bottom-0 px-[9%] pb-[7%]">
          <p className="font-serif text-[clamp(0.75rem,8.2cqw,1.55rem)] leading-[1.08]">
            {title}
          </p>
          {subtitle && <p className="mt-1 text-[clamp(0.55rem,5cqw,0.75rem)] opacity-70">{subtitle}</p>}
        </div>
      )}
    </div>
  );
});

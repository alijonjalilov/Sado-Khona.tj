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
    /* Sunrise over the horizon — «Тулӯъ дар ғуруб» */
    dawn: (
      <g>
        <clipPath id={`hz-${id}`}>
          <rect x="0" y="0" width="300" height="230" />
        </clipPath>
        <g clipPath={`url(#hz-${id})`}>
          <circle cx="150" cy="230" r="52" fill={accent} />
          {Array.from({ length: 19 }, (_, i) => {
            const a = Math.PI + (i / 18) * Math.PI;
            const r1 = 66;
            const r2 = i % 2 ? 112 : 138;
            return <line key={i} x1={150 + Math.cos(a) * r1} y1={230 + Math.sin(a) * r1} x2={150 + Math.cos(a) * r2} y2={230 + Math.sin(a) * r2} stroke={fg} strokeWidth="1.4" opacity="0.8" />;
          })}
        </g>
        <line x1="30" y1="230" x2="270" y2="230" stroke={fg} strokeWidth="1.6" />
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={150 - (90 - i * 17)} x2={150 + (90 - i * 17)} y1={243 + i * 9} y2={243 + i * 9} stroke={i === 0 ? accent : fg} strokeWidth="1.4" opacity={1 - i * 0.16} />
        ))}
        <path d="M150 82 l4.3 12.2 12.9 .3 -10.3 7.8 3.7 12.4 -10.6 -7.4 -10.6 7.4 3.7 -12.4 -10.3 -7.8 12.9 -.3 Z" fill="none" stroke={fg} strokeWidth="1.3" />
      </g>
    ),
    /* Two crossed knives and drops — «Тафсилоти як марг» */
    knives: (
      <g>
        {[-24, 24].map((deg) => (
          <g key={deg} transform={`translate(150 178) rotate(${deg} 0 -40)`} fill="none" stroke={fg} strokeWidth="1.5" strokeLinejoin="round">
            <path d="M0 -112 C9 -70 10 -20 9 18 L-7 18 C-6 -25 -4 -70 0 -112 Z" />
            <line x1="-15" y1="22" x2="15" y2="22" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="-6" y="26" width="12" height="50" rx="4" />
            <line x1="-6" y1="42" x2="6" y2="42" opacity="0.6" />
            <line x1="-6" y1="58" x2="6" y2="58" opacity="0.6" />
          </g>
        ))}
        {[[150, 262, 7], [131, 270, 4], [170, 268, 5], [114, 262, 2.6], [186, 276, 3]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={accent} />
        ))}
      </g>
    ),
    /* A seedling in four stages — «Тарбият» */
    growth: (
      <g fill="none" stroke={fg} strokeWidth="1.5" strokeLinecap="round">
        <line x1="40" y1="252" x2="260" y2="252" />
        {[
          { x: 78, h: 14, leaves: 0 },
          { x: 120, h: 44, leaves: 1 },
          { x: 166, h: 84, leaves: 2 },
          { x: 214, h: 132, leaves: 3 },
        ].map((p, i) => (
          <g key={i}>
            <path d={`M${p.x} 252 C${p.x - 4} ${252 - p.h * 0.5} ${p.x + 4} ${252 - p.h * 0.7} ${p.x} ${252 - p.h}`} />
            {Array.from({ length: p.leaves }, (_, j) => {
              const y = 252 - p.h * (0.45 + j * 0.2);
              return (
                <g key={j}>
                  <path d={`M${p.x} ${y} q-16 -6 -24 -20 q16 2 24 20`} />
                  <path d={`M${p.x} ${y - 8} q16 -6 24 -20 q-16 2 -24 20`} />
                </g>
              );
            })}
            {i === 3 && <circle cx={p.x} cy={252 - p.h - 14} r="14" fill={accent} stroke="none" />}
            {i === 0 && <circle cx={p.x} cy={256} r="5" fill={accent} stroke="none" />}
          </g>
        ))}
      </g>
    ),
    /* Barn — «Молхона» */
    barn: (
      <g fill="none" stroke={fg} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M80 258 V160 L150 108 L220 160 V258" />
        <path d="M70 168 L150 100 L230 168" />
        <rect x="122" y="196" width="56" height="62" />
        <path d="M122 196 L178 258 M178 196 L122 258" />
        <rect x="138" y="140" width="24" height="24" fill={accent} stroke="none" />
        <line x1="150" y1="100" x2="150" y2="78" />
        <path d="M150 78 l16 0 l-6 -5 M150 78 l-12 0" />
        <line x1="40" y1="258" x2="260" y2="258" />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${48 + i * 26} 258 l3 -9 l3 9`} opacity="0.6" />
        ))}
        {[96, 106, 194, 204].map((x) => (
          <line key={x} x1={x} y1="210" x2={x} y2="246" opacity="0.5" />
        ))}
      </g>
    ),
    /* Magnifying glass and footprints — «Шерлок Холмс» */
    magnifier: (
      <g>
        {Array.from({ length: 9 }, (_, i) => {
          const t = i / 8;
          const x = 70 + t * 150;
          const y = 270 - t * 200 + Math.sin(t * 6) * 14;
          return <ellipse key={i} cx={x + (i % 2 ? 8 : -8)} cy={y} rx="4.5" ry="7.5" fill={fg} opacity={0.25 + t * 0.5} transform={`rotate(-35 ${x} ${y})`} />;
        })}
        <circle cx="138" cy="160" r="56" fill="none" stroke={fg} strokeWidth="2.2" />
        <circle cx="138" cy="160" r="48" fill="none" stroke={fg} strokeWidth="0.8" opacity="0.5" />
        <line x1="178" y1="200" x2="226" y2="252" stroke={fg} strokeWidth="11" strokeLinecap="round" />
        <circle cx="138" cy="160" r="9" fill={accent} />
      </g>
    ),
    /* Mountains with a tunnel and light at its end — «Нақби Истиқлол» */
    tunnel: (
      <g fill="none" stroke={fg} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M20 200 L70 120 L95 150 L140 70 L175 125 L200 98 L280 205" />
        <path d="M20 225 L60 170 L90 195 L130 135 L165 180 L205 150 L280 230" opacity="0.55" />
        <path d="M118 112 L140 70 L158 98" opacity="0.6" />
        <path d="M102 286 V248 A48 48 0 0 1 198 248 V286" strokeWidth="2" />
        <path d="M116 286 V250 A34 34 0 0 1 184 250 V286" opacity="0.5" />
        <circle cx="150" cy="258" r="13" fill={accent} stroke="none" />
        <path d="M150 272 L132 286 M150 272 L168 286" opacity="0.7" />
        <line x1="150" y1="276" x2="150" y2="286" strokeDasharray="3 3" opacity="0.7" />
      </g>
    ),
    /* Blossoming branch — «Занони Сабзбаҳор» */
    blossom: (
      <g>
        <g fill="none" stroke={fg} strokeWidth="1.6" strokeLinecap="round">
          <path d="M70 286 C95 240 100 200 130 170 C160 140 200 140 215 100 C216 96 204 86 190 84" />
          <path d="M120 182 C100 168 84 150 78 128" />
          <path d="M165 148 C185 158 212 170 236 168" />
          <path d="M98 225 C122 222 140 232 152 246" opacity="0.7" />
        </g>
        {[
          [78, 124, 1], [190, 84, 0.9], [236, 168, 1], [152, 248, 0.8], [190, 120, 0.8], [104, 150, 0.7], [140, 160, 0.7],
        ].map(([x, y, sc], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-8" rx="4.5" ry="8" transform={`rotate(${a})`} fill="none" stroke={fg} strokeWidth="1.2" />
            ))}
            <circle r="2.2" fill={fg} />
          </g>
        ))}
        <g transform="translate(176 206) scale(1.35)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-8" rx="5" ry="8.5" transform={`rotate(${a})`} fill={accent} />
          ))}
          <circle r="2.5" fill={fg} />
        </g>
        {[[96, 92], [232, 210], [60, 200], [130, 110]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.8" fill={fg} opacity="0.6" />
        ))}
      </g>
    ),
    /* Open book with birds flying from its pages — «Ҳикояҳо» */
    pages: (
      <g>
        <g fill="none" stroke={fg} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M150 250 C125 236 92 234 64 242 V200 C92 192 125 194 150 208 Z" />
          <path d="M150 250 C175 236 208 234 236 242 V200 C208 192 175 194 150 208 Z" />
          <path d="M150 208 V250" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${78 + i * 6} ${212 + i * 9} C${100} ${206 + i * 9} ${122} ${210 + i * 9} ${140} ${218 + i * 9}`} opacity="0.5" />
          ))}
          {[0, 1, 2].map((i) => (
            <path key={'r' + i} d={`M${222 - i * 6} ${212 + i * 9} C${200} ${206 + i * 9} ${178} ${210 + i * 9} ${160} ${218 + i * 9}`} opacity="0.5" />
          ))}
        </g>
        {[
          [120, 178, 0.7, 0.55], [168, 160, 0.8, 0.7], [110, 132, 0.9, 0.8], [190, 116, 1, 1], [140, 96, 1.1, 1],
        ].map(([x, y, sc, op], i) => (
          <path key={i} d="M-12 0 Q-6 -8 0 0 Q6 -8 12 0" transform={`translate(${x} ${y}) scale(${sc})`} fill="none" stroke={fg} strokeWidth="1.6" strokeLinecap="round" opacity={op} />
        ))}
        <path d="M-14 0 Q-7 -10 0 0 Q7 -10 14 0 Q7 -4 0 2 Q-7 -4 -14 0 Z" transform="translate(168 70) scale(1.3)" fill={accent} />
      </g>
    ),
    /* Oil lamp (чироғ) — evening stories — Равшани Маҳсумзод «Ҳикояҳо» */
    lamp: (
      <g>
        {[38, 58, 80].map((r, i) => (
          <circle key={r} cx="150" cy="150" r={r} fill="none" stroke={fg} strokeWidth="1" opacity={0.35 - i * 0.1} />
        ))}
        <path d="M150 128 C140 140 141 156 150 164 C159 156 160 140 150 128 Z" fill={accent} />
        <g fill="none" stroke={fg} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
          <path d="M150 166 V176" />
          <path d="M96 196 C110 180 190 180 214 192 C200 206 170 214 150 214 C124 214 104 208 96 196 Z" />
          <path d="M214 192 L236 180" />
          <path d="M96 196 C82 196 74 186 80 178" />
          <path d="M132 214 L126 238 H174 L168 214" />
          <path d="M112 238 H188 V246 H112 Z" />
          <path d="M60 268 H240" opacity="0.6" />
        </g>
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

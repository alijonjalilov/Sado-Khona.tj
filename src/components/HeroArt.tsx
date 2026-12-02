/* Hero illustration: a listener in headphones drawn as one line inside a tall arch.
   Original artwork made for SADO-KHONA (inline SVG — no external image). */
export function HeroArt({ label, className = '' }: { label: string; className?: string }) {
  const bars = Array.from({ length: 34 }, (_, i) => 6 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31)) * 34 * Math.sin((Math.PI * (i + 1)) / 35));
  return (
    <svg viewBox="0 0 400 540" role="img" aria-label={label} className={className}>
      <defs>
        <clipPath id="hero-arch">
          <path d="M20 540 V230 C20 140 110 80 200 18 C290 80 380 140 380 230 V540 Z" />
        </clipPath>
      </defs>
      <path d="M20 540 V230 C20 140 110 80 200 18 C290 80 380 140 380 230 V540 Z" fill="#1B1B1B" />
      <g clipPath="url(#hero-arch)">
        {/* moon / record behind the head */}
        <circle cx="236" cy="250" r="128" fill="none" stroke="#F0EDE6" strokeOpacity="0.08" strokeWidth="1" />
        <circle cx="236" cy="250" r="96" fill="none" stroke="#F0EDE6" strokeOpacity="0.06" strokeWidth="1" />
        {/* shoulders */}
        <path d="M58 540 C70 470 120 450 168 444 L190 438 C214 452 262 456 300 470 C340 486 360 512 366 540 Z" fill="#101010" />
        {/* head + neck, one continuous line */}
        <path
          className="hero-line"
          d="M176 446 C170 420 166 400 158 382 C138 356 128 318 132 284 C136 228 176 188 232 186 C286 184 322 220 330 262 C333 276 330 286 332 294 C340 308 352 322 356 336 C358 344 348 348 340 350 C342 356 344 362 340 366 C344 372 342 380 336 384 C338 396 334 410 318 414 C302 418 284 418 274 424 C268 440 270 456 278 470"
          fill="none"
          stroke="#F0EDE6"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* eye, closed — listening */}
        <path d="M300 292 C306 297 314 297 320 292" fill="none" stroke="#F0EDE6" strokeWidth="1.8" strokeLinecap="round" />
        {/* headphone band */}
        <path d="M198 300 C182 226 214 168 268 166 C298 165 318 180 326 200" fill="none" stroke="#8F2929" strokeWidth="9" strokeLinecap="round" />
        {/* ear cup */}
        <rect x="178" y="292" width="40" height="66" rx="18" fill="#8F2929" />
        <rect x="190" y="304" width="16" height="42" rx="8" fill="#101010" opacity="0.35" />
        {/* sound bars entering the ear */}
        <g fill="#F0EDE6">
          {bars.map((h, i) => (
            <rect key={i} x={30 + i * 4.4} y={500 - h / 2} width="1.8" height={h} rx="0.9" opacity={0.25 + (i / 34) * 0.6} />
          ))}
        </g>
      </g>
      <path d="M20 540 V230 C20 140 110 80 200 18 C290 80 380 140 380 230 V540" fill="none" stroke="#F0EDE6" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}

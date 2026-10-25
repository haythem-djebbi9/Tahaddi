// Friendly "Damdoom" brain mascot — inline SVG so it works with no assets.
export function Mascot({ size = 120, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={className} role="img" aria-label="دمدوم">
      <defs>
        <radialGradient id="brainG" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="100%" stopColor="#F472B6" />
        </radialGradient>
      </defs>
      {/* body */}
      <ellipse cx="100" cy="150" rx="46" ry="34" fill="#FBBF24" />
      <rect x="62" y="120" width="76" height="40" rx="20" fill="#FDE68A" />
      {/* brain head */}
      <g>
        <path d="M60 70 Q50 48 72 44 Q78 28 100 32 Q122 28 128 44 Q150 48 140 70 Q152 84 138 98 Q140 116 118 116 L82 116 Q60 116 62 98 Q48 84 60 70 Z" fill="url(#brainG)" stroke="#DB2777" strokeWidth="3" />
        {/* brain squiggles */}
        <path d="M100 44 V112 M82 54 Q92 64 82 74 Q92 84 82 94 M118 54 Q108 64 118 74 Q108 84 118 94" fill="none" stroke="#DB2777" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
      </g>
      {/* glasses */}
      <g stroke="#DC2626" strokeWidth="4" fill="#fff">
        <circle cx="84" cy="80" r="15" />
        <circle cx="116" cy="80" r="15" />
        <line x1="99" y1="80" x2="101" y2="80" />
      </g>
      {/* eyes */}
      <circle cx="84" cy="80" r="6" fill="#1E293B" />
      <circle cx="116" cy="80" r="6" fill="#1E293B" />
      <circle cx="86" cy="78" r="2" fill="#fff" />
      <circle cx="118" cy="78" r="2" fill="#fff" />
      {/* smile */}
      <path d="M86 98 Q100 110 114 98" fill="none" stroke="#DB2777" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

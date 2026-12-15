// Geometric placeholder covers: quiet architectural compositions drawn in
// hairlines, with a single terracotta element. Deterministic per project.

const INK = "var(--color-ink)";
const RULE = "var(--color-rule-strong)";
const ACCENT = "var(--color-accent)";
const WASH = "var(--color-accent-wash)";
const DEEP = "var(--color-paper-deep)";

function Composition({ style }: { style: number }) {
  switch (((style % 6) + 6) % 6) {
    case 0: // Arch and horizon
      return (
        <>
          <rect x="0" y="0" width="400" height="300" fill={DEEP} />
          <line x1="0" y1="222" x2="400" y2="222" stroke={RULE} />
          <path d="M150 222 V120 a50 50 0 0 1 100 0 V222" fill="none" stroke={INK} strokeWidth="1" />
          <path d="M168 222 V128 a32 32 0 0 1 64 0 V222 Z" fill={ACCENT} opacity="0.85" />
          <line x1="40" y1="250" x2="360" y2="250" stroke={RULE} strokeDasharray="1 5" />
        </>
      );
    case 1: // Courtyard plan
      return (
        <>
          <rect x="0" y="0" width="400" height="300" fill={DEEP} />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={40 + i * 40} y1="0" x2={40 + i * 40} y2="300" stroke={RULE} strokeWidth="0.5" />
          ))}
          <rect x="120" y="70" width="160" height="160" fill="none" stroke={INK} strokeWidth="1" />
          <rect x="160" y="110" width="80" height="80" fill={WASH} stroke={ACCENT} strokeWidth="1" />
          <circle cx="200" cy="150" r="6" fill={ACCENT} />
        </>
      );
    case 2: // Sun over a slab
      return (
        <>
          <rect x="0" y="0" width="400" height="300" fill={DEEP} />
          <circle cx="250" cy="130" r="62" fill={ACCENT} opacity="0.85" />
          <rect x="70" y="182" width="260" height="22" fill={INK} />
          <line x1="70" y1="232" x2="330" y2="232" stroke={RULE} />
          <line x1="100" y1="204" x2="100" y2="232" stroke={INK} />
          <line x1="300" y1="204" x2="300" y2="232" stroke={INK} />
        </>
      );
    case 3: // Stair section
      return (
        <>
          <rect x="0" y="0" width="400" height="300" fill={DEEP} />
          <path
            d="M60 240 H120 V210 H170 V180 H220 V150 H270 V120 H340"
            fill="none"
            stroke={INK}
            strokeWidth="1"
          />
          <path d="M60 240 H120 V210 H170 V180 H220 V150 H270 V120 H340 V240 Z" fill={WASH} opacity="0.7" />
          <rect x="300" y="60" width="18" height="60" fill={ACCENT} />
          <line x1="40" y1="240" x2="360" y2="240" stroke={INK} />
        </>
      );
    case 4: // Colonnade
      return (
        <>
          <rect x="0" y="0" width="400" height="300" fill={DEEP} />
          <line x1="50" y1="90" x2="350" y2="90" stroke={INK} />
          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x={66 + i * 42}
              y="90"
              width="10"
              height="140"
              fill={i === 4 ? ACCENT : "none"}
              stroke={i === 4 ? ACCENT : INK}
              strokeWidth="1"
            />
          ))}
          <line x1="50" y1="230" x2="350" y2="230" stroke={INK} />
        </>
      );
    default: // Quarter circle plan
      return (
        <>
          <rect x="0" y="0" width="400" height="300" fill={DEEP} />
          <path d="M110 230 V90 a140 140 0 0 1 140 140 Z" fill={WASH} stroke={INK} strokeWidth="1" />
          <line x1="110" y1="230" x2="320" y2="230" stroke={INK} />
          <rect x="270" y="190" width="40" height="40" fill={ACCENT} />
        </>
      );
  }
}

export function Cover({
  style,
  label,
  className = "",
}: {
  style: number;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        className="block h-full w-full transition-transform duration-[900ms] ease-[var(--ease-quiet)] group-hover:scale-[1.025]"
        aria-hidden
      >
        <Composition style={style} />
      </svg>
      {label && (
        <span className="eyebrow num absolute left-4 top-4 !text-ink-soft">{label}</span>
      )}
    </div>
  );
}

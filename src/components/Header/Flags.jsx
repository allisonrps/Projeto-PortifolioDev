/* Round flag icons (inline SVG, so they render everywhere — Windows has no flag emojis) */
export function FlagBR({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs><clipPath id="clipBR"><circle cx="16" cy="16" r="16" /></clipPath></defs>
      <g clipPath="url(#clipBR)">
        <rect width="32" height="32" fill="#009c3b" />
        <path d="M16 4.5 L29 16 L16 27.5 L3 16 Z" fill="#ffdf00" />
        <circle cx="16" cy="16" r="6.4" fill="#002776" />
        <path d="M9.7 14.6 C13.6 13 18.8 13.6 22.3 17" stroke="#fff" strokeWidth="1.3" fill="none" />
      </g>
      <circle cx="16" cy="16" r="15.5" fill="none" stroke="rgba(255,255,255,0.25)" />
    </svg>
  );
}

export function FlagUS({ size = 20 }) {
  const stripes = Array.from({ length: 7 }, (_, i) => i);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs><clipPath id="clipUS"><circle cx="16" cy="16" r="16" /></clipPath></defs>
      <g clipPath="url(#clipUS)">
        <rect width="32" height="32" fill="#fff" />
        {stripes.map((i) => (
          <rect key={i} y={i * 4.6} width="32" height="2.3" fill="#b22234" />
        ))}
        <rect width="17" height="16.1" fill="#3c3b6e" />
        {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
          <circle key={`${r}${c}`} cx={3 + c * 4 + (r % 2) * 2} cy={3 + r * 4.4} r="0.9" fill="#fff" />
        )))}
      </g>
      <circle cx="16" cy="16" r="15.5" fill="none" stroke="rgba(255,255,255,0.25)" />
    </svg>
  );
}

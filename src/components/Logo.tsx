/** 말풍선 안의 십자: 의료인의 목소리. 배경·선 색을 바꿔 밝은 헤더와 어두운 푸터에 함께 쓴다. */
export function LogoMark({ size = 28, inverted = false }: { size?: number; inverted?: boolean }) {
  const bg = inverted ? "#ffffff" : "var(--color-brand-600)";
  const fg = inverted ? "var(--color-ink-900)" : "#ffffff";
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden className="shrink-0">
      <rect width="28" height="28" rx="7" fill={bg} />
      <path
        d="M8.5 8.5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-5.5l-3.5 3v-3h-2a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z"
        fill="none"
        stroke={fg}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M14 11v4.5M11.75 13.25h4.5" stroke={fg} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

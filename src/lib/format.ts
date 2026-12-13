/** SQLite datetime('now')는 UTC 'YYYY-MM-DD HH:MM:SS' 형식이다. */
export function parseDbDate(s: string) {
  return new Date(s.replace(" ", "T") + (s.endsWith("Z") ? "" : "Z"));
}

export function timeAgo(s: string, now = Date.now()) {
  const diff = Math.max(0, now - parseDbDate(s).getTime()) / 1000;
  if (diff < 60) return "방금 전";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`;
  return formatDate(s);
}

export function formatDate(s: string) {
  const d = parseDbDate(s);
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(d)
    .replace(/\s/g, "")
    .replace(/\.$/, "");
}

/** 리뷰 작성 시점으로 작성자를 짐작하지 못하도록 월 단위까지만 보여준다. → "2026년 12월" */
export function formatMonth(s: string) {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long" }).format(
    parseDbDate(s),
  );
}

/** 만원 단위 정수 → "3,850만원" */
export function manwon(n: number | null | undefined) {
  return n == null ? "-" : `${n.toLocaleString("ko-KR")}만원`;
}

export function won(n: number | null | undefined) {
  return n == null ? "-" : `${n.toLocaleString("ko-KR")}원`;
}

export function rating(n: number | null | undefined) {
  return n == null ? "-" : n.toFixed(1);
}

export function careerLabel(years: number) {
  return years === 0 ? "신입" : `${years}년차`;
}

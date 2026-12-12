import type { PolicyTone } from "@/lib/constants";
import type { PolicyDistribution } from "@/lib/queries";

// 상태(좋음/주의/나쁨) 색. 의미가 정해진 색이므로 다른 용도로 쓰지 않고, 항상 글자 라벨과 함께 쓴다.
const TONE_COLOR: Record<PolicyTone, string> = {
  good: "#0aac23",
  warn: "#fbb315",
  bad: "#dc3c3d",
  unknown: "#cbd5e1",
};

function Dot({ tone }: { tone: PolicyTone }) {
  return (
    <span aria-hidden className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: TONE_COLOR[tone] }} />
  );
}

/** 근무 제도 한 항목의 응답 분포: 얇은 비율 막대 + 범례(항목명과 응답 수). */
export function PolicyBar({ item }: { item: PolicyDistribution }) {
  const parts = item.counts.filter((c) => c.count > 0);
  const share = (n: number) => Math.round((n / item.total) * 100);
  const summary = item.counts.map((c) => `${c.value} ${c.count}명`).join(", ");

  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-slate-700">{item.label}</span>
        <span className="text-xs text-slate-500">응답 {item.total}명</span>
      </div>
      {item.total === 0 ? (
        <p className="mt-1.5 text-xs text-slate-400">아직 응답이 없어요.</p>
      ) : (
        <>
          <div role="img" aria-label={`${item.label}: ${summary}`} className="mt-1.5 flex h-2 gap-0.5">
            {parts.map((c) => (
              <span
                key={c.value}
                title={`${c.value} ${c.count}명 (${share(c.count)}%)`}
                className="h-full rounded-full"
                style={{ flexGrow: c.count, flexBasis: 0, backgroundColor: TONE_COLOR[c.tone] }}
              />
            ))}
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
            {item.counts.map((c) => (
              <li key={c.value} className={`flex items-center gap-1 ${c.count === 0 ? "text-slate-400" : ""}`}>
                <Dot tone={c.tone} />
                {c.value} <b className="font-semibold">{c.count}</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** 리뷰 카드에 붙는 응답 표시: "● 연차·휴가 사용: 눈치 보며 사용" */
export function PolicyChip({ label, value, tone }: { label: string; value: string; tone: PolicyTone }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-600">
      <Dot tone={tone} />
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value}</span>
    </span>
  );
}

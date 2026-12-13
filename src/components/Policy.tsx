import type { PolicyTone } from "@/lib/constants";
import type { PolicyDistribution } from "@/lib/queries";

// 상태(좋음/주의/나쁨) 색. 의미가 정해진 색이므로 다른 용도로 쓰지 않고, 항상 글자 라벨과 함께 쓴다.
const TONE_COLOR: Record<PolicyTone, string> = {
  good: "#0aac23",
  warn: "#fbb315",
  bad: "#dc3c3d",
  unknown: "#cbd5e1",
};

/**
 * 응답이 이만큼 모이기 전에는 비율(%) 대신 사람 수로 보여준다.
 * 2명 중 1명을 '50%'로 쓰면 많은 사람이 답한 것처럼 읽히기 때문이다.
 */
export const PERCENT_MIN = 5;

/** "2명 중 1명", 응답이 PERCENT_MIN 이상이면 "60%" */
export function shareText(count: number, total: number) {
  return total < PERCENT_MIN ? `${total}명 중 ${count}명` : `${Math.round((count / total) * 100)}%`;
}

export function ToneDot({ tone, faded = false, size = 8 }: { tone: PolicyTone; faded?: boolean; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, backgroundColor: TONE_COLOR[tone], opacity: faded ? 0.4 : 1 }}
    />
  );
}

/**
 * 한 질문의 대표 답. 가장 많이 나온 답을 크게 보여주고, 1등이 여럿이면 '의견이 갈려요'라고 쓴다.
 * '모름'은 대표 답이 되지 않고 따로 센다.
 */
export function policyHeadline(item: PolicyDistribution): { title: string; tone?: PolicyTone; detail: string } {
  if (item.total === 0) return { title: "아직 응답이 없어요", detail: "" };
  const unknown = item.counts.filter((c) => c.tone === "unknown").reduce((sum, c) => sum + c.count, 0);
  const known = item.counts.filter((c) => c.tone !== "unknown" && c.count > 0);
  if (known.length === 0) return { title: "모름", tone: "unknown", detail: shareText(unknown, item.total) };

  const max = Math.max(...known.map((c) => c.count));
  const tops = known.filter((c) => c.count === max);
  if (tops.length > 1) {
    return { title: "의견이 갈려요", detail: tops.map((c) => `${c.value} ${c.count}명`).join(" · ") };
  }
  const unknownNote = unknown > 0 ? ` · ${unknown}명은 모름` : "";
  return { title: tops[0].value, tone: tops[0].tone, detail: shareText(tops[0].count, item.total) + unknownNote };
}

const SLOT_SIZE = {
  md: { w: 28, h: 14, gap: 4, radius: 4 },
  sm: { w: 20, h: 10, gap: 3, radius: 3 },
};

/**
 * 응답 칸. 응답이 PERCENT_MIN명보다 적으면 칸 하나가 1명이고 빈 칸은 점선으로 남겨,
 * 아직 몇 명밖에 답하지 않았는지 한눈에 보이게 한다. 그 이상이면 같은 폭의 비율 막대로 바꾼다.
 */
export function ResponseSlots({ item, size = "md" }: { item: PolicyDistribution; size?: "md" | "sm" }) {
  const s = SLOT_SIZE[size];
  const answered = item.counts.filter((c) => c.count > 0);
  const summary = answered.map((c) => `${c.value} ${c.count}명`).join(", ");
  const width = s.w * PERCENT_MIN + s.gap * (PERCENT_MIN - 1);

  if (item.total >= PERCENT_MIN) {
    return (
      <div role="img" aria-label={`응답 ${item.total}명: ${summary}`} className="flex shrink-0" style={{ width, height: s.h, gap: 2 }}>
        {answered.map((c) => (
          <span
            key={c.value}
            title={`${c.value} ${c.count}명 (${shareText(c.count, item.total)})`}
            style={{ flexGrow: c.count, flexBasis: 0, borderRadius: s.radius, backgroundColor: TONE_COLOR[c.tone] }}
          />
        ))}
      </div>
    );
  }

  const filled = answered.flatMap((c) => Array.from({ length: c.count }, () => c.tone));
  const empty = PERCENT_MIN - filled.length;
  return (
    <div
      role="img"
      aria-label={`응답 ${item.total}명: ${summary || "없음"}. ${empty}명이 더 답하면 비율로 보여줘요`}
      className="flex shrink-0"
      style={{ gap: s.gap }}
    >
      {filled.map((tone, i) => (
        <span key={i} style={{ width: s.w, height: s.h, borderRadius: s.radius, backgroundColor: TONE_COLOR[tone] }} />
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <span
          key={`e${i}`}
          className="box-border border-[1.5px] border-dashed border-ink-300"
          style={{ width: s.w, height: s.h, borderRadius: s.radius }}
        />
      ))}
    </div>
  );
}

/** 병원 상세의 근무 제도 한 질문: 대표 답 + 응답 칸 + 답별 응답 수 */
export function PolicyRow({ item }: { item: PolicyDistribution }) {
  const h = policyHeadline(item);
  return (
    <div className="border-t border-ink-100 py-[18px] last:pb-0.5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2.5">
        <div className="min-w-0">
          <h3 className="text-sm font-medium text-ink-500">{item.label}</h3>
          <p
            className={`mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 tracking-tight ${item.total === 0 ? "text-base text-ink-500" : "text-[19px] font-bold"}`}
          >
            {h.tone && <ToneDot tone={h.tone} size={10} />}
            {h.title}
            {h.detail && <span className="text-sm font-medium tracking-normal text-ink-600">{h.detail}</span>}
          </p>
        </div>
        {item.total > 0 && <ResponseSlots item={item} />}
      </div>
      {item.total > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-[22px] gap-y-1.5 text-sm">
          {item.counts.map((c) => (
            <li key={c.value} className={`flex items-center gap-1.5 ${c.count === 0 ? "text-ink-500" : "text-ink-800"}`}>
              <ToneDot tone={c.tone} faded={c.count === 0} />
              {c.value} <b className="font-semibold text-ink-700">{c.count}명</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 홈 카드처럼 좁은 곳의 근무 제도 한 줄: 질문 이름, 답과 응답 수, 작은 응답 칸 */
export function PolicyCompactRow({ item }: { item: PolicyDistribution }) {
  let text: string;
  if (item.total === 0) text = "아직 응답이 없어요";
  else if (item.total < PERCENT_MIN) {
    text = item.counts
      .filter((c) => c.count > 0)
      .map((c) => `${c.value} ${c.count}명`)
      .join(" · ");
  } else {
    const h = policyHeadline(item);
    text = `${h.title} ${h.detail}`;
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0 text-sm">
        <span className="block font-semibold text-ink-900">{item.label}</span>
        <span className="text-ink-600">{text}</span>
      </div>
      {item.total > 0 && <ResponseSlots item={item} size="sm" />}
    </div>
  );
}

/** 리뷰 카드에 붙는 응답 표시: "● 연차 눈치 보며 사용" */
export function PolicyChip({ label, value, tone }: { label: string; value: string; tone: PolicyTone }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-ink-50 px-2.5 py-1 text-[13px]">
      <ToneDot tone={tone} />
      <span className="text-ink-500">{label}</span>
      <b className="font-semibold text-ink-800">{value}</b>
    </span>
  );
}

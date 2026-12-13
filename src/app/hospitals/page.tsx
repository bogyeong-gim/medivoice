import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Card, Empty, Select, Stars } from "@/components/ui";
import { BEST_MIN_RESPONSES, BEST_MIN_SHARE, BEST_TITLES, HOSPITAL_TYPES, REGIONS } from "@/lib/constants";
import { bestHospitals, searchHospitals, type BestList } from "@/lib/queries";
import { rating } from "@/lib/format";

export const metadata: Metadata = { title: "병원 리뷰" };

type SP = { q?: string; region?: string; type?: string };

/**
 * 항목별 '일하기 좋은 곳'. 응답이 충분한 곳만, 좋은 쪽 비율이 높은 순으로 보여준다.
 * 블라인드의 카테고리별 기업 순위를 참고했지만, 리뷰가 적을 때의 오해와 병원과의 분쟁을 피하려고 나쁜 순위는 만들지 않는다.
 */
function BestSection({ lists, region }: { lists: BestList[]; region: string }) {
  const filled = lists.filter((l) => l.hospitals.length > 0);
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight">일하기 좋은 곳{region ? ` · ${region}` : ""}</h2>
        <p className="mt-0.5 text-sm text-ink-500">
          응답이 {BEST_MIN_RESPONSES}명 이상이고, 그중 {Math.round(BEST_MIN_SHARE * 100)}% 이상이 좋다고 답한 곳만 보여요.
          나쁜 쪽 순위는 만들지 않아요.
        </p>
      </div>
      {filled.length === 0 ? (
        <Empty>
          아직 응답이 {BEST_MIN_RESPONSES}명 이상 모인 곳이 없어요. 리뷰가 쌓이면 ‘연차를 자유롭게 쓰는 곳’처럼 항목별로
          보여 드릴게요.
        </Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filled.map((l) => (
            <Card key={l.key} className="p-5!">
              <h3 className="font-bold">{BEST_TITLES[l.key]}</h3>
              <p className="text-[13px] text-ink-500">‘{l.answer}’ 응답 기준</p>
              <ol className="mt-3 divide-y divide-ink-100">
                {l.hospitals.map((h, i) => (
                  <li key={h.id} className="flex items-center gap-3 py-2.5">
                    <span className="w-4 text-sm font-bold text-brand-700 tabular-nums">{i + 1}</span>
                    <Link href={`/hospitals/${h.id}#overview`} className="min-w-0 flex-1 hover:underline">
                      <span className="block truncate font-semibold text-ink-900">{h.name}</span>
                      <span className="block truncate text-xs text-ink-500">
                        {h.address ?? h.region} · {h.type}
                      </span>
                    </Link>
                    <span className="shrink-0 text-sm text-ink-700 tabular-nums">
                      {h.answered}명 중 <b>{h.good}명</b>
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

export default async function HospitalsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 60) ?? "";
  const region = REGIONS.includes(sp.region as never) ? sp.region : "";
  const type = HOSPITAL_TYPES.includes(sp.type as never) ? sp.type : "";
  const [hospitals, best] = await Promise.all([
    searchHospitals({ q, region, type }),
    // 검색어 없이 들어왔을 때만 (고른 지역이 있으면 그 지역 안에서)
    q ? null : bestHospitals({ region, minResponses: BEST_MIN_RESPONSES, minShare: BEST_MIN_SHARE }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">병원 리뷰</h1>
          <p className="text-sm text-ink-500">병원·재활센터에서 직접 일해본 의료인들의 솔직한 평가</p>
        </div>
        <Link href="/hospitals/new" className="btn-secondary">
          + 병원·센터 등록
        </Link>
      </div>

      <Card>
        <form className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
          <input name="q" defaultValue={q} placeholder="병원·센터 이름 또는 동네 (예: 강남구)" className="input" />
          <Select name="region" options={REGIONS} placeholder="전체 지역" defaultValue={region} />
          <Select name="type" options={HOSPITAL_TYPES} placeholder="전체 유형" defaultValue={type} />
          <button className="btn-primary">검색</button>
        </form>
      </Card>

      {best && <BestSection lists={best} region={region ?? ""} />}

      {best && <h2 className="pt-2 text-xl font-bold tracking-tight">전체 병원·센터</h2>}
      {hospitals.length === 0 ? (
        <Empty>
          검색 결과가 없어요.{" "}
          <Link href="/hospitals/new" className="text-brand-700 underline">
            병원·센터를 직접 등록
          </Link>
          하고 첫 리뷰를 남겨보세요.
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {hospitals.map((h) => (
            <li key={h.id}>
              <Link
                href={`/hospitals/${h.id}`}
                className="block rounded-2xl border border-ink-200 bg-white p-4 transition hover:border-brand-400 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink-900">{h.name}</p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {h.address ?? h.region} · {h.type}
                    </p>
                  </div>
                  <div className="text-right">
                    <Stars value={h.avg_rating} />
                    <p className="text-sm font-bold">{rating(h.avg_rating)}</p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Badge>리뷰 {h.review_count}</Badge>
                  <Badge tone="brand">연봉 {h.salary_count}</Badge>
                  {h.recommend_rate != null && <Badge>추천 {Math.round(h.recommend_rate * 100)}%</Badge>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

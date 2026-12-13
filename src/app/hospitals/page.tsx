import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Card, Empty, Select, Stars } from "@/components/ui";
import { HOSPITAL_TYPES, REGIONS } from "@/lib/constants";
import { searchHospitals } from "@/lib/queries";
import { rating } from "@/lib/format";

export const metadata: Metadata = { title: "병원 리뷰" };

type SP = { q?: string; region?: string; type?: string };

export default async function HospitalsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 60) ?? "";
  const region = REGIONS.includes(sp.region as never) ? sp.region : "";
  const type = HOSPITAL_TYPES.includes(sp.type as never) ? sp.type : "";
  const hospitals = searchHospitals({ q, region, type });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">병원 리뷰</h1>
          <p className="text-sm text-slate-500">병원·재활센터에서 직접 일해본 의료인들의 솔직한 평가</p>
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

      {hospitals.length === 0 ? (
        <Empty>
          검색 결과가 없어요.{" "}
          <Link href="/hospitals/new" className="text-teal-700 underline">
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
                className="block rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-400 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{h.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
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
                  <Badge tone="teal">연봉 {h.salary_count}</Badge>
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

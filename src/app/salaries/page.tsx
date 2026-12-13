import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Card, Empty, LockedNotice, SectionTitle, Select } from "@/components/ui";
import { getCurrentUser, hasContributed } from "@/lib/auth";
import { averageWageRatio, BenefitCell, BenefitSummaryList, WageNote, WageRatio } from "@/components/Salary";
import { benefitSummary, listSalaries, salaryStat } from "@/lib/queries";
import { NEAR_MINIMUM, ratioLabel } from "@/lib/wage";
import { CAREER_BANDS, careerBand, HOSPITAL_TYPES, PROFESSIONS, REGIONS } from "@/lib/constants";
import { manwon, won } from "@/lib/format";

export const metadata: Metadata = { title: "연봉·처우" };

type SP = { profession?: string; region?: string; type?: string };

function pick<T extends readonly string[]>(v: string | undefined, options: T) {
  return v && options.includes(v) ? v : "";
}

export default async function SalariesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const profession = pick(sp.profession, PROFESSIONS);
  const region = pick(sp.region, REGIONS);
  const type = pick(sp.type, HOSPITAL_TYPES);

  const user = await getCurrentUser();
  const unlocked = user ? hasContributed(user.id) : false;
  const rows = listSalaries({ profession, region, hospitalType: type });
  const overall = salaryStat(rows.map((r) => r.annual_salary));
  const bands = CAREER_BANDS.map((b) => ({
    ...b,
    stat: salaryStat(rows.filter((r) => r.career_years >= b.min && r.career_years <= b.max).map((r) => r.annual_salary)),
  }));
  const perCase = salaryStat(rows.flatMap((r) => (r.per_case_incentive != null ? [r.per_case_incentive] : [])));
  const wage = averageWageRatio(rows);
  const benefits = benefitSummary(rows);
  const query = new URLSearchParams({ profession, region, type }).toString();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">연봉·처우</h1>
          <p className="text-sm text-slate-500">의료인이 직접 등록한 연봉, 인센티브, 근무 조건 (세전·만원 단위)</p>
        </div>
        <Link href="/salaries/new" className="btn-primary">
          + 내 연봉 등록
        </Link>
      </div>

      <Card>
        <form className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <Select name="profession" options={PROFESSIONS} placeholder="전체 직종" defaultValue={profession} />
          <Select name="region" options={REGIONS} placeholder="전체 지역" defaultValue={region} />
          <Select name="type" options={HOSPITAL_TYPES} placeholder="전체 근무지 유형" defaultValue={type} />
          <button className="btn-primary">조회</button>
        </form>
      </Card>

      {!overall ? (
        <Empty>조건에 맞는 연봉 정보가 없어요. 첫 번째로 등록해 주세요!</Empty>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-sm text-slate-500">평균 연봉</p>
              <p className="mt-1 text-2xl font-extrabold">{manwon(overall.avg)}</p>
              <p className="text-xs text-slate-400">{overall.count}건 기준</p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500">중앙값</p>
              <p className="mt-1 text-2xl font-extrabold">{unlocked ? manwon(overall.median) : "🔒"}</p>
              <p className="text-xs text-slate-400">
                {unlocked ? `${manwon(overall.min)} ~ ${manwon(overall.max)}` : "기여 후 공개"}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500">도수 건당 수당</p>
              <p className="mt-1 text-2xl font-extrabold">{perCase ? (unlocked ? won(perCase.avg) : "🔒") : "-"}</p>
              <p className="text-xs text-slate-400">{perCase ? `${perCase.count}건 평균` : "데이터 없음"}</p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500">최저시급 대비</p>
              <p className="mt-1 text-2xl font-extrabold">{wage ? `평균 ${ratioLabel(wage.ratio)}` : "-"}</p>
              <p className="text-xs text-slate-400">
                {wage ? `환산 시급 ${won(wage.hourly)} · ${wage.count}건 기준` : "주 근무시간을 입력한 연봉이 없어요"}
              </p>
              {wage && wage.nearMinimum > 0 && (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  최저시급의 {NEAR_MINIMUM}배 미만 {wage.nearMinimum}건
                </p>
              )}
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <SectionTitle title="경력별 연봉" />
              <ul className="space-y-3">
                {bands.map((b) => (
                  <li key={b.label} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-sm">
                    <span className="text-slate-600">{b.label}</span>
                    <span className="h-3 overflow-hidden rounded-full bg-slate-100">
                      {b.stat && (
                        <span
                          className="block h-full rounded-full bg-teal-500"
                          style={{ width: `${Math.min(100, (b.stat.avg / Math.max(overall.max, 1)) * 100)}%` }}
                        />
                      )}
                    </span>
                    <span className="w-32 text-right">
                      {b.stat ? (
                        <>
                          <b>{manwon(b.stat.avg)}</b> <span className="text-xs text-slate-400">({b.stat.count})</span>
                        </>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <SectionTitle title="처우·복지" />
              <p className="-mt-2 mb-3 text-xs text-slate-500">
                연봉을 등록하며 체크한 항목이에요 ({benefits.total}건 응답).
              </p>
              <BenefitSummaryList summary={benefits} />
            </Card>
          </div>

          <Card>
            <SectionTitle title={`상세 데이터 (${rows.length})`} />
            {unlocked ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm [&_td]:pr-3 [&_th]:pr-3">
                  <thead className="text-xs text-slate-500">
                    <tr className="border-b border-slate-100">
                      <th className="py-2">직종</th>
                      <th>경력</th>
                      <th>근무지</th>
                      <th>연봉</th>
                      <th>시급 환산</th>
                      <th>인센티브</th>
                      <th>주 근무</th>
                      <th>일 환자</th>
                      <th>처우·복지</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 100).map((s) => (
                      <tr key={s.id} className="border-b border-slate-50 align-top">
                        <td className="py-2">{s.profession}</td>
                        <td>{careerBand(s.career_years)}</td>
                        <td>
                          {s.hospital_id ? (
                            <Link href={`/hospitals/${s.hospital_id}`} className="text-teal-700 hover:underline">
                              {s.hospital_name}
                            </Link>
                          ) : (
                            <span className="text-slate-500">
                              {s.region} {s.hospital_type}
                            </span>
                          )}
                        </td>
                        <td className="font-semibold">{manwon(s.annual_salary)}</td>
                        <td>
                          <WageRatio row={s} />
                        </td>
                        <td>
                          {s.incentive_type}
                          {s.per_case_incentive != null && (
                            <span className="block text-xs text-slate-500">{won(s.per_case_incentive)}/건</span>
                          )}
                        </td>
                        <td>{s.weekly_hours ? `${s.weekly_hours}h` : "-"}</td>
                        <td>{s.daily_patients ?? "-"}</td>
                        <td className="max-w-56 py-2">
                          <BenefitCell row={s} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <LockedNotice loggedIn={!!user} next={`/salaries?${query}`} />
            )}
          </Card>
        </>
      )}
      <p className="text-xs text-slate-400">
        <Badge>안내</Badge> 사용자가 직접 입력한 정보로, 실제와 다를 수 있습니다. 5건 미만인 구간은 참고용으로만 봐주세요.
        등록자를 알아볼 수 없도록 경력은 구간으로만 표시합니다.
      </p>
      <WageNote />
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Badge, Card, Empty, LockedNotice, SectionTitle, Stars } from "@/components/ui";
import { PolicyBar, PolicyChip } from "@/components/Policy";
import { BenefitSummaryList, WageNote, WageRatio } from "@/components/Salary";
import { getCurrentUser, hasContributed } from "@/lib/auth";
import {
  benefitSummary,
  getHospital,
  getPolicySummary,
  getRatingSummary,
  hasReviewed,
  listHospitalSalaries,
  listReviews,
  type Review,
} from "@/lib/queries";
import { formatMonth, manwon, rating, won } from "@/lib/format";
import { careerBand, POLICY_FIELDS, RATING_FIELDS } from "@/lib/constants";

type Props = { params: Promise<{ id: string }> };

/** 기여하지 않은 사용자에게 공개하는 리뷰 수 */
const FREE_REVIEWS = 1;

/** 리뷰 한 건의 근무 환경 응답 (기능 추가 전 리뷰는 비어 있다) */
function reviewPolicies(r: Review) {
  return POLICY_FIELDS.flatMap((f) => {
    const opt = f.options.find((o) => o.value === r[f.key]);
    return opt ? [{ label: f.label, value: opt.value, tone: opt.tone }] : [];
  });
}

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const h = id ? getHospital(id) : undefined;
  return { title: h ? `${h.name} 리뷰·연봉` : "병원" };
}

export default async function HospitalPage({ params }: Props) {
  const id = parseId((await params).id);
  const hospital = id ? getHospital(id) : undefined;
  if (!hospital) notFound();

  const user = await getCurrentUser();
  const unlocked = user ? hasContributed(user.id) : false;
  const reviewed = user ? hasReviewed(hospital.id, user.id) : false;
  const summary = getRatingSummary(hospital.id);
  const policies = getPolicySummary(hospital.id);
  const reviews = listReviews(hospital.id);
  const salaries = listHospitalSalaries(hospital.id);
  const benefits = benefitSummary(salaries);
  const visibleReviews = unlocked ? reviews : reviews.slice(0, FREE_REVIEWS);
  const lockedReviews = unlocked ? [] : reviews.slice(FREE_REVIEWS);
  const here = `/hospitals/${hospital.id}`;

  const subRatings: { label: string; value: number | null }[] = [
    { label: RATING_FIELDS[0].label, value: summary.pay },
    { label: RATING_FIELDS[1].label, value: summary.worklife },
    { label: RATING_FIELDS[2].label, value: summary.culture },
    { label: RATING_FIELDS[3].label, value: summary.growth },
    { label: RATING_FIELDS[4].label, value: summary.management },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              {hospital.region} · {hospital.type}
            </p>
            <h1 className="mt-1 text-2xl font-bold">{hospital.name}</h1>
            {hospital.address && <p className="mt-1 text-sm text-slate-500">{hospital.address}</p>}
          </div>
          <div className="flex gap-2">
            {reviewed ? (
              <span className="btn-secondary cursor-default opacity-70">리뷰 작성 완료</span>
            ) : (
              <Link href={`${here}/review`} className="btn-primary">
                리뷰 쓰기
              </Link>
            )}
            <Link href={`/salaries/new?hospital=${hospital.id}`} className="btn-secondary">
              연봉 등록
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="text-center sm:border-r sm:border-slate-100 sm:pr-8">
            <p className="text-4xl font-extrabold">{rating(summary.overall)}</p>
            <Stars value={summary.overall} size="lg" />
            <p className="mt-1 text-xs text-slate-500">리뷰 {summary.count}개</p>
            {summary.recommend_rate != null && (
              <p className="mt-2 text-sm">
                <b>추천 {Math.round(summary.recommend_rate * 100)}%</b>{" "}
                <span className="text-xs text-slate-500">
                  ({summary.recommend_count}명 중 {Math.round(summary.recommend_rate * summary.recommend_count)}명)
                </span>
              </p>
            )}
          </div>
          <ul className="space-y-2">
            {subRatings.map((r) => (
              <li key={r.label} className="flex items-center gap-3 text-sm">
                <span className="w-20 shrink-0 text-slate-600">{r.label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className="block h-full rounded-full bg-teal-500"
                    style={{ width: `${((r.value ?? 0) / 5) * 100}%` }}
                  />
                </span>
                <span className="w-8 text-right font-semibold">{rating(r.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card>
        <SectionTitle title="근무 환경" />
        <p className="-mt-2 mb-4 text-sm text-slate-500">
          면접에서 묻기 어려운 것들, 이곳에서 일해본 사람들의 응답이에요.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          {policies.map((p) => (
            <PolicyBar key={p.key} item={p} />
          ))}
        </div>
      </Card>

      <section id="salaries">
        <Card>
          <SectionTitle title={`연봉·처우 (${salaries.length})`} />
          {salaries.length === 0 ? (
            <Empty>아직 등록된 연봉 정보가 없어요.</Empty>
          ) : unlocked ? (
            <div className="space-y-5">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm [&_td]:pr-4 [&_th]:pr-4">
                  <thead className="text-xs text-slate-500">
                    <tr className="border-b border-slate-100">
                      <th className="py-2">직종</th>
                      <th>경력</th>
                      <th>연봉</th>
                      <th>시급 환산</th>
                      <th>인센티브</th>
                      <th>주 근무</th>
                      <th>일 환자</th>
                      <th>기준</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salaries.map((s) => (
                      <tr key={s.id} className="border-b border-slate-50">
                        <td className="py-2">{s.profession}</td>
                        <td>{careerBand(s.career_years)}</td>
                        <td className="font-semibold">{manwon(s.annual_salary)}</td>
                        <td className="py-2">
                          <WageRatio row={s} />
                        </td>
                        <td>
                          {s.incentive_type}
                          {s.per_case_incentive != null && ` (${won(s.per_case_incentive)}/건)`}
                        </td>
                        <td>{s.weekly_hours ? `${s.weekly_hours}시간` : "-"}</td>
                        <td>{s.daily_patients ? `${s.daily_patients}명` : "-"}</td>
                        <td>{s.base_year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-700">
                  처우·복지 <span className="font-normal text-slate-500">(응답 {benefits.total}건)</span>
                </p>
                <BenefitSummaryList summary={benefits} />
              </div>
              <WageNote />
            </div>
          ) : (
            <LockedNotice loggedIn={!!user} next={here} />
          )}
        </Card>
      </section>

      <section>
        <SectionTitle title={`리뷰 (${reviews.length})`} />
        {reviews.length === 0 ? (
          <Empty>
            아직 리뷰가 없어요.{" "}
            <Link href={`${here}/review`} className="text-teal-700 underline">
              첫 리뷰를 남겨주세요
            </Link>
          </Empty>
        ) : (
          <div className="space-y-3">
            {visibleReviews.map((r) => {
              const answers = reviewPolicies(r);
              return (
              <Card key={r.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <Stars value={r.rating_overall} />
                  <span className="font-semibold">{r.rating_overall.toFixed(1)}</span>
                  <Badge>{r.profession}</Badge>
                  <Badge tone={r.status === "재직 중" ? "teal" : "slate"}>{r.status}</Badge>
                  {r.recommend != null && (
                    <Badge tone={r.recommend ? "teal" : "amber"}>{r.recommend ? "추천" : "비추천"}</Badge>
                  )}
                  <span className="ml-auto text-xs text-slate-400">{formatMonth(r.created_at)}</span>
                </div>
                <h3 className="mt-3 font-bold text-slate-900">“{r.title}”</h3>
                {answers.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {answers.map((a) => (
                      <PolicyChip key={a.label} {...a} />
                    ))}
                  </div>
                )}
                <dl className="mt-3 space-y-3 text-sm">
                  <div>
                    <dt className="font-semibold text-teal-700">장점</dt>
                    <dd className="whitespace-pre-wrap text-slate-700">{r.pros}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-red-600">단점</dt>
                    <dd className="whitespace-pre-wrap text-slate-700">{r.cons}</dd>
                  </div>
                  {r.advice && (
                    <div>
                      <dt className="font-semibold text-slate-600">원장·경영진에게 한마디</dt>
                      <dd className="whitespace-pre-wrap text-slate-700">{r.advice}</dd>
                    </div>
                  )}
                </dl>
              </Card>
              );
            })}
            {lockedReviews.length > 0 && (
              <>
                <ul className="space-y-2">
                  {lockedReviews.slice(0, 3).map((r) => (
                    <li key={r.id} className="select-none rounded-2xl border border-slate-200 bg-white p-4 blur-[3px]">
                      <p className="font-semibold">“{r.title}”</p>
                      <p className="text-sm text-slate-500">장점과 단점 내용은 기여 후 볼 수 있습니다.</p>
                    </li>
                  ))}
                </ul>
                <LockedNotice loggedIn={!!user} next={here} />
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

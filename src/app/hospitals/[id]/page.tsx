import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Badge, Card, Empty, LockedNotice, Stars } from "@/components/ui";
import { PERCENT_MIN, PolicyChip, PolicyRow, policyHeadline, shareText, ToneDot } from "@/components/Policy";
import { averageWageRatio, BenefitSummaryList, WageNote, WageRatio } from "@/components/Salary";
import { HiddenNotice, ReportMenu } from "@/components/Moderation";
import { getCurrentUser, hasContributed, isMember } from "@/lib/auth";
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
import { ratioLabel } from "@/lib/wage";
import { careerBand, POLICY_FIELDS, RATING_FIELDS } from "@/lib/constants";

type Props = { params: Promise<{ id: string }> };

/** 기여하지 않은 사용자에게 공개하는 리뷰 수 */
const FREE_REVIEWS = 1;

/** 리뷰 한 건의 근무 환경 응답 (기능 추가 전 리뷰는 비어 있다) */
function reviewPolicies(r: Review) {
  return POLICY_FIELDS.flatMap((f) => {
    const opt = f.options.find((o) => o.value === r[f.key]);
    return opt ? [{ label: f.short, value: opt.value, tone: opt.tone }] : [];
  });
}

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const h = id ? await getHospital(id) : undefined;
  return { title: h ? `${h.name} 리뷰·연봉` : "병원" };
}

/** 병원 머리의 숫자 한 칸 */
function Stat({ label, children, detail }: { label: string; children: ReactNode; detail?: string }) {
  return (
    <div className="px-5 pt-5 pb-[18px] shadow-[inset_-1px_0_0_var(--color-ink-100),inset_0_-1px_0_var(--color-ink-100)] sm:px-[22px] sm:pt-[22px] sm:pb-5">
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className="mt-2.5 text-[22px] leading-[1.2] font-bold tracking-[-0.02em] tabular-nums">{children}</dd>
      {detail && <dd className="mt-1.5 text-[13px] text-ink-500">{detail}</dd>}
    </div>
  );
}

/** 기여 전에는 연봉 숫자 대신 보여준다 */
function LockedValue() {
  return <span className="text-base font-semibold tracking-normal text-ink-500">등록 후 공개</span>;
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-0.5 shrink-0 text-brand-600">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export default async function HospitalPage({ params }: Props) {
  const id = parseId((await params).id);
  const hospital = id ? await getHospital(id) : undefined;
  if (!hospital) notFound();

  const user = await getCurrentUser();
  const member = isMember(user);
  const [unlocked, reviewed, summary, policies, allReviews, salaries] = await Promise.all([
    user ? hasContributed(user.id) : false,
    user ? hasReviewed(hospital.id, user.id) : false,
    getRatingSummary(hospital.id),
    getPolicySummary(hospital.id),
    listReviews(hospital.id, user?.id ?? 0),
    listHospitalSalaries(hospital.id),
  ]);
  // 신고로 숨긴 리뷰는 개수·열람 제한에서 빼고, 목록 끝에 숨겼다는 안내만 남긴다.
  const reviews = allReviews.filter((r) => !r.hidden_at);
  const hiddenReviews = allReviews.filter((r) => r.hidden_at);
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

  // 머리의 숫자 칸
  const leaveItem = policies.find((p) => p.key === "leave_usage")!;
  const leave = policyHeadline(leaveItem);
  const policyAnswered = Math.max(...policies.map((p) => p.total));
  const wage = averageWageRatio(salaries);
  const avgSalary = salaries.length ? Math.round(salaries.reduce((sum, s) => sum + s.annual_salary, 0) / salaries.length) : null;
  const professions = [...new Set(salaries.map((s) => s.profession))];
  const bands = [...new Set(salaries.map((s) => careerBand(s.career_years)))];
  const salaryDetail =
    (professions.length === 1 ? `${professions[0]} ${salaries.length}건` : `${salaries.length}건 · 직종 ${professions.length}개`) +
    (bands.length === 1 ? ` · ${bands[0]}` : "");

  return (
    <div className="bleed">
      <section className="border-b border-ink-200 bg-white">
        <div className="container-x pt-6">
          <nav aria-label="위치" className="flex flex-wrap gap-1.5 text-sm text-ink-500">
            <Link href="/hospitals" className="hover:underline">
              병원 리뷰
            </Link>
            <span aria-hidden>›</span>
            <Link href={`/hospitals?region=${encodeURIComponent(hospital.region)}`} className="hover:underline">
              {hospital.region}
            </Link>
            <span aria-hidden>›</span>
            <Link href={`/hospitals?type=${encodeURIComponent(hospital.type)}`} className="hover:underline">
              {hospital.type}
            </Link>
          </nav>
          <div className="mt-3.5 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[clamp(26px,3vw,34px)] leading-[1.2] font-bold tracking-[-0.03em]">{hospital.name}</h1>
              <p className="mt-2 text-[15px] text-ink-600">
                {hospital.address ?? hospital.region} · {hospital.type}
              </p>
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

          <div className="mt-7 flex flex-wrap overflow-hidden rounded-[14px] border border-ink-200 bg-white">
            <div className="min-w-0 flex-[1_1_250px] bg-brand-50 px-[26px] py-[22px] shadow-[inset_-1px_0_0_var(--color-ink-200)]">
              <p className="text-sm text-ink-700">총점</p>
              <p className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-[56px] leading-none font-bold tracking-[-0.04em] tabular-nums">{rating(summary.overall)}</span>
                <span className="text-xl font-medium text-ink-600">/ 5</span>
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <Stars value={summary.overall} size="md" />
                <span className="text-[13px] text-ink-700">리뷰 {summary.count}건</span>
              </div>
            </div>
            <dl className="m-0 grid min-w-0 flex-[3_1_560px] grid-cols-[repeat(auto-fit,minmax(160px,1fr))]">
              <Stat
                label="동료에게 추천"
                detail={summary.recommend_count ? `추천 ${summary.recommend_yes} · 비추천 ${summary.recommend_count - summary.recommend_yes}` : "아직 응답이 없어요"}
              >
                {summary.recommend_count ? shareText(summary.recommend_yes, summary.recommend_count) : "-"}
              </Stat>
              <Stat label="연차·휴가 사용" detail={leaveItem.total ? leave.detail : "아직 응답이 없어요"}>
                <span className="flex items-center gap-2 text-xl font-semibold tracking-normal">
                  {leave.tone && <ToneDot tone={leave.tone} size={10} />}
                  {leaveItem.total ? leave.title : "-"}
                </span>
              </Stat>
              <Stat
                label="평균 연봉"
                detail={!salaries.length ? "아직 등록된 연봉이 없어요" : unlocked ? salaryDetail : "리뷰나 연봉 1건을 등록하면 보여요"}
              >
                {!salaries.length ? "-" : unlocked ? manwon(avgSalary) : <LockedValue />}
              </Stat>
              <Stat
                label="최저시급 대비"
                detail={
                  !wage
                    ? salaries.length
                      ? "주 근무시간이 있는 연봉이 없어요"
                      : "연봉이 등록되면 계산해요"
                    : unlocked
                      ? `환산 시급 평균 ${won(wage.hourly)}`
                      : "리뷰나 연봉 1건을 등록하면 보여요"
                }
              >
                {!wage ? "-" : unlocked ? ratioLabel(wage.ratio) : <LockedValue />}
              </Stat>
            </dl>
          </div>

          <nav aria-label="병원 정보 메뉴" className="mt-5 flex gap-7 text-[15px] font-semibold text-ink-600">
            <a href="#overview" className="py-3 hover:text-ink-900">
              근무 제도
            </a>
            <a href="#reviews" className="py-3 hover:text-ink-900">
              리뷰 {reviews.length}
            </a>
            <a href="#salaries" className="py-3 hover:text-ink-900">
              연봉 {salaries.length}
            </a>
          </nav>
        </div>
      </section>

      <div className="container-x flex flex-wrap items-start gap-6 pt-7 pb-14">
        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
          <Card id="overview" className="scroll-mt-20">
            <h2 className="text-xl font-bold tracking-tight">근무 제도</h2>
            <p className="mt-1.5 text-[15px] text-ink-600">
              면접에서 묻기 어려운 것들이에요.{" "}
              {policyAnswered ? `이 병원에서 일해본 ${policyAnswered}명이 답했어요.` : "아직 답한 사람이 없어요."}
            </p>
            {policies.some((p) => p.total > 0 && p.total < PERCENT_MIN) && (
              <p className="mt-1 text-[13px] text-ink-500">
                칸 하나가 응답 1명이에요. {PERCENT_MIN}명이 모이면 비율(%)로 바꿔 보여줘요.
              </p>
            )}
            <div className="mt-4">
              {policies.map((p) => (
                <PolicyRow key={p.key} item={p} />
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3.5 text-xl font-bold tracking-tight">항목별 평점</h2>
            {summary.count === 0 ? (
              <Empty>아직 리뷰가 없어요.</Empty>
            ) : (
              <div className="flex flex-col gap-3 text-[15px]">
                {subRatings.map((r) => (
                  <div key={r.label} className="grid grid-cols-[7em_minmax(0,1fr)_2.5em] items-center gap-3.5">
                    <span className="text-ink-700">{r.label}</span>
                    <span className="h-2 rounded-full bg-ink-100">
                      <span className="block h-full rounded-full bg-brand-600" style={{ width: `${((r.value ?? 0) / 5) * 100}%` }} />
                    </span>
                    <span className="text-right font-semibold tabular-nums">{rating(r.value)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card id="salaries" className="scroll-mt-20">
            <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
              <h2 className="text-xl font-bold tracking-tight">연봉·처우</h2>
              <span className="text-[13px] text-ink-500">{salaries.length}건 · 세전 · 경력은 구간으로 표시</span>
            </div>
            {salaries.length === 0 ? (
              <Empty>아직 등록된 연봉 정보가 없어요.</Empty>
            ) : unlocked ? (
              <div className="space-y-6">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-separate border-spacing-0 text-[15px]">
                    <thead>
                      <tr className="text-left text-[13px] text-ink-500 [&>th]:border-b [&>th]:border-ink-300 [&>th]:px-2.5 [&>th]:py-2.5 [&>th]:font-medium [&>th:first-child]:pl-0 [&>th:last-child]:pr-0">
                        <th scope="col">직종</th>
                        <th scope="col">경력</th>
                        <th scope="col" className="text-right">
                          연봉
                        </th>
                        <th scope="col">시급 환산</th>
                        <th scope="col">인센티브</th>
                        <th scope="col" className="text-right">
                          주 근무
                        </th>
                        <th scope="col" className="text-right">
                          일 환자
                        </th>
                        <th scope="col" className="text-right">
                          기준
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {salaries.map((s) => (
                        <tr
                          key={s.id}
                          className="align-top [&>*]:border-b [&>*]:border-ink-100 [&>*]:px-2.5 [&>*]:py-3.5 [&>:first-child]:pl-0 [&>:last-child]:pr-0 [&:last-child>*]:border-b-0"
                        >
                          <th scope="row" className="text-left font-medium">
                            {s.profession}
                          </th>
                          <td>{careerBand(s.career_years)}</td>
                          <td className="text-right font-bold whitespace-nowrap tabular-nums">{manwon(s.annual_salary)}</td>
                          <td className="tabular-nums">
                            <WageRatio row={s} />
                          </td>
                          <td>
                            {s.incentive_type}
                            {s.per_case_incentive != null && (
                              <span className="whitespace-nowrap">
                                {" "}
                                {s.incentive_type.includes("건당") ? "" : "건당 "}
                                {won(s.per_case_incentive)}
                              </span>
                            )}
                          </td>
                          <td className="text-right whitespace-nowrap tabular-nums">{s.weekly_hours ? `${s.weekly_hours}시간` : "-"}</td>
                          <td className="text-right whitespace-nowrap tabular-nums">{s.daily_patients ? `${s.daily_patients}명` : "-"}</td>
                          <td className="text-right text-ink-500 tabular-nums">{s.base_year}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <p className="mb-2.5 text-[15px] font-semibold text-ink-800">
                    처우·복지 <span className="text-sm font-normal text-ink-500">응답 {benefits.total}건</span>
                  </p>
                  <BenefitSummaryList summary={benefits} />
                </div>
                <WageNote />
              </div>
            ) : (
              <LockedNotice loggedIn={!!user} next={here} />
            )}
          </Card>

          <section id="reviews" className="flex scroll-mt-20 flex-col gap-3.5">
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-bold tracking-tight">리뷰 {reviews.length}</h2>
              {reviews.length > 1 && <span className="text-sm text-ink-500">최신순</span>}
            </div>
            {reviews.length === 0 ? (
              <Empty>
                아직 리뷰가 없어요.{" "}
                <Link href={`${here}/review`} className="text-brand-700 underline">
                  첫 리뷰를 남겨주세요
                </Link>
              </Empty>
            ) : (
              <>
                {visibleReviews.map((r) => {
                  const answers = reviewPolicies(r);
                  return (
                    <article
                      key={r.id}
                      id={`review-${r.id}`}
                      className="scroll-mt-20 rounded-[14px] border border-ink-200 bg-white p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Stars value={r.rating_overall} size="md" />
                        <span className="mr-1 text-[15px] font-bold tabular-nums">{r.rating_overall.toFixed(1)}</span>
                        <Badge>{r.profession}</Badge>
                        <Badge>{r.status}</Badge>
                        {r.recommend != null && (
                          <Badge tone={r.recommend ? "brand" : "amber"}>{r.recommend ? "추천" : "비추천"}</Badge>
                        )}
                        <span className="ml-auto text-[13px] text-ink-500">{formatMonth(r.created_at)}</span>
                      </div>
                      <h3 className="mt-3.5 text-lg leading-snug font-bold tracking-tight">“{r.title}”</h3>
                      {answers.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {answers.map((a) => (
                            <PolicyChip key={a.label} {...a} />
                          ))}
                        </div>
                      )}
                      <dl className="mt-[18px] flex flex-col gap-3.5 text-[15px] leading-[1.7]">
                        <div>
                          <dt className="text-sm font-semibold text-brand-600">장점</dt>
                          <dd className="mt-0.5 whitespace-pre-wrap text-ink-800">{r.pros}</dd>
                        </div>
                        <div>
                          <dt className="text-sm font-semibold text-red-700">단점</dt>
                          <dd className="mt-0.5 whitespace-pre-wrap text-ink-800">{r.cons}</dd>
                        </div>
                        {r.advice && (
                          <div>
                            <dt className="text-sm font-semibold text-ink-600">원장·경영진에게 한마디</dt>
                            <dd className="mt-0.5 whitespace-pre-wrap text-ink-800">{r.advice}</dd>
                          </div>
                        )}
                      </dl>
                      <div className="mt-4 flex justify-end border-t border-ink-100 pt-3">
                        <ReportMenu type="review" id={r.id} viewer={r.is_mine ? "author" : member ? "member" : "guest"} />
                      </div>
                    </article>
                  );
                })}
                {lockedReviews.length > 0 && (
                  <>
                    <ul className="space-y-2">
                      {lockedReviews.slice(0, 3).map((r) => (
                        <li
                          key={r.id}
                          aria-hidden
                          className="rounded-[14px] border border-ink-200 bg-white px-5 py-4 blur-[3px] select-none"
                        >
                          <p className="font-semibold">“{r.title}”</p>
                          <p className="text-sm text-ink-500">장점과 단점 내용은 기여 후 볼 수 있습니다.</p>
                        </li>
                      ))}
                    </ul>
                    <LockedNotice loggedIn={!!user} next={here} />
                  </>
                )}
              </>
            )}
            {hiddenReviews.map((r) => (
              <div key={r.id} id={`review-${r.id}`} className="scroll-mt-20">
                <HiddenNotice type="review" id={r.id} hiddenAt={r.hidden_at!} isAuthor={!!r.is_mine} />
              </div>
            ))}
          </section>
        </div>

        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
          <section className="rounded-[14px] border border-ink-200 bg-white p-[22px]">
            <h2 className="text-base font-bold">이 정보는 어떻게 모았나요</h2>
            <p className="mt-2 text-sm leading-[1.65] text-ink-600">
              이 병원에서 일했거나 일하고 있는 의료인이 직접 남긴 리뷰 {reviews.length}건과 연봉 {salaries.length}건이에요.
            </p>
            <ul className="mt-3 flex flex-col gap-1.5 text-sm text-ink-700">
              {summary.latest && <li>최근 리뷰 · {formatMonth(summary.latest)}</li>}
              <li>면허를 확인한 회원만 리뷰·연봉을 남길 수 있어요</li>
              <li>리뷰는 병원당 1인 1건</li>
              <li>욕설·비하 표현은 등록되지 않아요</li>
            </ul>
            <Link href="/guide" className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline">
              이용 규칙 보기 →
            </Link>
          </section>
          <section className="rounded-[14px] border border-ink-200 bg-white p-[22px]">
            <h2 className="text-base font-bold">작성자 보호</h2>
            <ul className="mt-3 flex flex-col gap-2.5 text-sm text-ink-800">
              <li className="flex gap-2">
                <CheckIcon />
                리뷰에 닉네임이 나오지 않아요
              </li>
              <li className="flex gap-2">
                <CheckIcon />
                작성 날짜는 월 단위로만 보여요
              </li>
              <li className="flex gap-2">
                <CheckIcon />
                연봉 경력은 구간으로만 보여요
              </li>
            </ul>
            <Link href="/guide#privacy" className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline">
              자세히 보기 →
            </Link>
          </section>
          <section className="rounded-[14px] bg-brand-600 p-[22px] text-white">
            {reviewed ? (
              <>
                <h2 className="text-[17px] font-bold">연봉도 알려줄 수 있나요?</h2>
                <p className="mt-2 text-sm leading-[1.65] text-white/90">
                  병원을 밝히지 않고 지역·직종 통계로만 등록할 수도 있어요.
                </p>
                <Link
                  href={`/salaries/new?hospital=${hospital.id}`}
                  className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-white px-[18px] text-[15px] font-semibold text-brand-600 hover:bg-brand-50"
                >
                  연봉 등록
                </Link>
              </>
            ) : (
              <>
                <h2 className="text-[17px] font-bold">이 병원에서 일해봤나요?</h2>
                <p className="mt-2 text-sm leading-[1.65] text-white/90">
                  다음 사람이 면접에서 묻지 못하는 것을 알려주세요.
                  {!unlocked && " 리뷰 1건이면 모든 병원의 리뷰와 연봉을 볼 수 있어요."}
                </p>
                <Link
                  href={`${here}/review`}
                  className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-white px-[18px] text-[15px] font-semibold text-brand-600 hover:bg-brand-50"
                >
                  리뷰 쓰기
                </Link>
              </>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

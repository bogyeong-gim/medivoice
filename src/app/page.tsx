import Link from "next/link";
import { Empty, SectionTitle, Stars } from "@/components/ui";
import { PERCENT_MIN, PolicyCompactRow, shareText } from "@/components/Policy";
import { getCurrentUser, hasContributed } from "@/lib/auth";
import {
  getHospital,
  getPolicySummary,
  getRatingSummary,
  hotPosts,
  recentReviews,
  salaryByProfession,
  siteStats,
  type RatingSummary,
} from "@/lib/queries";
import { boardBySlug } from "@/lib/constants";
import { formatMonth, manwon, rating } from "@/lib/format";

/** "2명 중 1명" (응답이 적을 때) 또는 "60%" */
function recommendText(s: RatingSummary) {
  return s.recommend_count ? shareText(s.recommend_yes, s.recommend_count) : "-";
}

function recommendLabel(recommend: number | null) {
  return recommend == null ? "" : recommend ? " · 추천" : " · 비추천";
}

/** 작성자 보호를 아이콘 대신 실제 입력과 화면 표시를 나란히 놓아 보여준다. 화면에 실제로 구현된 동작만 적는다. */
const PRIVACY_ROWS = [
  { item: "닉네임", input: "물리치료곰", shown: "보이지 않음" },
  { item: "작성 날짜", input: "12월 9일 오후 3시", shown: "12월", note: "월 단위로만" },
  { item: "직종", input: "작업치료사", shown: "작업치료사", note: "같은 직종이 적은 병원이면 숨길 수 있어요" },
  { item: "연봉의 경력", input: "4년", shown: "3~5년", note: "구간으로만" },
  { item: "연봉의 병원", input: "○○정형외과의원", shown: "밝히지 않고 등록할 수 있어요" },
];

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 text-brand-600">
      <path d="M12 3l7 3v5.5c0 4.2-2.9 7.9-7 9.5-4.1-1.6-7-5.3-7-9.5V6l7-3z" />
      <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
    </svg>
  );
}

export default async function Home() {
  const user = await getCurrentUser();
  const [unlocked, stats, reviews, allSalaries, posts] = await Promise.all([
    user ? hasContributed(user.id) : false,
    siteStats(),
    recentReviews(6),
    salaryByProfession(),
    hotPosts(4),
  ]);
  const salaries = allSalaries.slice(0, 6);

  // 첫 화면 카드: 가장 최근에 리뷰가 등록된 병원
  const featuredId = reviews[0]?.hospital_id;
  // 큰 인용 카드: 첫 화면 카드와 다른 병원의 최근 리뷰 (없으면 최근 리뷰)
  const quote = reviews.find((r) => r.hospital_id !== featuredId) ?? reviews[0];
  const [featured, quoteSummary] = await Promise.all([
    featuredId
      ? Promise.all([getHospital(featuredId), getRatingSummary(featuredId), getPolicySummary(featuredId)]).then(
          ([hospital, summary, policies]) => ({ hospital: hospital!, summary, policies }),
        )
      : null,
    quote ? getRatingSummary(quote.hospital_id) : null,
  ]);
  const others = reviews.filter((r) => r.id !== quote?.id).slice(0, 3);
  const maxSalary = Math.max(...salaries.map((s) => s.avg), 1);

  return (
    <div className="bleed">
      <section className="bg-brand-50">
        <div className="container-x flex flex-wrap items-center gap-12 pt-14 pb-16 sm:pt-16 sm:pb-[72px]">
          <div className="min-w-0 flex-[1_1_480px]">
            <h1 className="text-[clamp(2rem,4vw,2.875rem)] leading-[1.2] font-bold tracking-[-0.03em]">
              지원하기 전에,
              <br />
              먼저 일해본 사람에게
              <br />
              확인하세요
            </h1>
            <p className="mt-5 max-w-[34em] text-[17px] leading-[1.65] text-ink-600">
              함께 일할 사람들 분위기는 어떤지, 연차는 눈치 안 보고 쓰는지, 퇴근은 제때 하는지. 면접에서 묻기 어려운
              것들을 의료인이 익명으로 남긴 리뷰와 연봉으로 확인하세요.
            </p>
            <form action="/hospitals" className="mt-8 flex max-w-[540px] gap-2">
              <label htmlFor="home-q" className="sr-only">
                병원 검색
              </label>
              <input
                id="home-q"
                name="q"
                type="search"
                placeholder="채용공고에서 본 병원 이름 또는 동네"
                className="h-14 min-w-0 flex-1 rounded-[10px] border-[1.5px] border-ink-300 bg-white px-[18px] text-base text-ink-900 outline-none placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <button className="h-14 shrink-0 rounded-[10px] bg-brand-600 px-[26px] text-base font-semibold text-white hover:bg-brand-700">
                검색
              </button>
            </form>
            <p className="mt-3 text-sm text-ink-600">띄어쓰기가 달라도, 동네 이름만 넣어도 찾아요</p>
            {stats.reviews + stats.salaries > 0 && (
              <p className="mt-9 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-ink-800">
                <ShieldIcon />
                재직·퇴사자가 직접 남긴 리뷰 {stats.reviews}건 · 연봉 {stats.salaries}건
                {stats.updated_at && <span className="text-ink-600">{formatMonth(stats.updated_at)} 갱신</span>}
              </p>
            )}
          </div>

          <div className="min-w-0 flex-[1_1_420px]">
            {featured ? (
              <>
                <p className="mb-3 text-sm font-semibold text-ink-800">최근 리뷰가 등록된 병원</p>
                <Link
                  href={`/hospitals/${featured.hospital.id}`}
                  className="group block rounded-2xl border border-brand-100 bg-white p-[clamp(20px,3vw,26px)] shadow-[0_18px_40px_-20px_rgb(12_85_71/0.45)] transition hover:border-brand-300"
                >
                  <p className="text-[13px] text-ink-500">
                    {featured.hospital.region} · {featured.hospital.type}
                  </p>
                  <p className="mt-0.5 text-[19px] font-bold tracking-tight group-hover:underline">{featured.hospital.name}</p>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex items-baseline gap-1">
                        <span className="text-[40px] leading-none font-bold tracking-[-0.03em] tabular-nums">
                          {rating(featured.summary.overall)}
                        </span>
                        <span className="text-base text-ink-600">/ 5</span>
                      </span>
                      <span>
                        <Stars value={featured.summary.overall} size="md" />
                        <span className="mt-1 block text-[13px] text-ink-500">리뷰 {featured.summary.count}건</span>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[13px] text-ink-500">동료에게 추천</span>
                      <span className="text-xl font-bold tabular-nums">{recommendText(featured.summary)}</span>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-col gap-3.5 border-t border-ink-200 pt-4">
                    {featured.policies.map((p) => (
                      <PolicyCompactRow key={p.key} item={p} />
                    ))}
                  </div>
                  <div className="mt-[18px] flex flex-wrap justify-between gap-2 text-[13px]">
                    <span className="text-ink-500">
                      재직·퇴사자 {featured.summary.count}명의 응답
                      {featured.policies.some((p) => p.total > 0 && p.total < PERCENT_MIN) && " · 칸 하나가 1명"}
                    </span>
                    <span className="font-semibold text-brand-600">병원 보기 →</span>
                  </div>
                </Link>
              </>
            ) : (
              <div className="rounded-2xl border border-brand-100 bg-white p-7 text-center">
                <p className="font-semibold">아직 등록된 리뷰가 없어요</p>
                <p className="mt-1 text-sm text-ink-600">일해본 병원의 근무 환경을 처음으로 알려주세요.</p>
                <Link href="/hospitals" className="btn-primary mt-4">
                  병원 찾아서 리뷰 쓰기
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bg-ink-50">
        <div className="container-x flex flex-wrap gap-8 py-14">
          <div className="min-w-0 flex-[1_1_560px]">
            <SectionTitle title="최신 병원 리뷰" href="/hospitals" more="전체 보기" />
            {quote && quoteSummary ? (
              <Link
                href={`/hospitals/${quote.hospital_id}`}
                className="block rounded-2xl bg-brand-600 p-[clamp(22px,3vw,32px)] text-white transition hover:bg-brand-700"
              >
                <p className="text-sm text-white/80">
                  {quote.hospital_name} · {quote.hospital_type}
                </p>
                <blockquote className="mt-3.5 text-[clamp(20px,2.2vw,24px)] leading-normal font-semibold tracking-[-0.02em]">
                  “{quote.title}”
                </blockquote>
                <p className="mt-3.5 text-sm text-white/85">
                  {quote.profession} · {quote.status}
                  {recommendLabel(quote.recommend)} · {formatMonth(quote.created_at)}
                </p>
                <div className="mt-[22px] flex flex-wrap items-end gap-x-10 gap-y-4 border-t border-white/20 pt-[18px]">
                  <div>
                    <span className="block text-[13px] text-white/80">병원 총점</span>
                    <span className="text-[26px] font-bold tracking-[-0.02em] tabular-nums">{rating(quoteSummary.overall)}</span>
                    <span className="ml-1 text-sm text-white/80">/ 5 · 리뷰 {quoteSummary.count}건</span>
                  </div>
                  <div>
                    <span className="block text-[13px] text-white/80">동료에게 추천</span>
                    <span className="text-[26px] font-bold tracking-[-0.02em] tabular-nums">{recommendText(quoteSummary)}</span>
                  </div>
                  <span className="ml-auto text-[15px] font-semibold">병원 보기 →</span>
                </div>
              </Link>
            ) : (
              <Empty>아직 리뷰가 없어요. 첫 리뷰를 남겨주세요!</Empty>
            )}
            {others.length > 0 && (
              <div className="mt-3.5 divide-y divide-ink-100 overflow-hidden rounded-[14px] border border-ink-200 bg-white">
                {others.map((r) => (
                  <Link key={r.id} href={`/hospitals/${r.hospital_id}`} className="block px-5 py-[18px] hover:bg-ink-50">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className="text-base font-semibold">{r.hospital_name}</span>
                      <span className="text-sm font-semibold tabular-nums">
                        <span aria-hidden className="text-brand-600">
                          ★
                        </span>
                        <span className="sr-only">별점</span> {r.rating_overall.toFixed(1)}
                      </span>
                      <span className="ml-auto text-[13px] text-ink-500">{formatMonth(r.created_at)}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-1 text-[15px] text-ink-800">“{r.title}”</p>
                    <p className="mt-1.5 text-[13px] text-ink-500">
                      {r.profession} · {r.status}
                      {recommendLabel(r.recommend)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-[1_1_400px]">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-bold tracking-tight">직종별 평균 연봉</h2>
              <span className="text-[13px] text-ink-500">세전 · {stats.salaries}건 기준</span>
            </div>
            <div className="rounded-[14px] border border-ink-200 bg-white px-5 pt-2 pb-[18px]">
              {salaries.length === 0 ? (
                <div className="pt-3">
                  <Empty>아직 등록된 연봉 정보가 없어요.</Empty>
                </div>
              ) : (
                <div className="divide-y divide-ink-100">
                  {salaries.map((s) => (
                    <Link
                      key={s.profession}
                      href={`/salaries?profession=${encodeURIComponent(s.profession)}`}
                      className="grid grid-cols-[6.5em_minmax(0,1fr)_auto] items-center gap-3 py-3 hover:text-brand-700"
                    >
                      <span className="text-[15px]">{s.profession}</span>
                      <span className="h-2.5 rounded-full bg-ink-100">
                        <span className="block h-full rounded-full bg-brand-600" style={{ width: `${(s.avg / maxSalary) * 100}%` }} />
                      </span>
                      <span className="text-right text-[15px] font-semibold whitespace-nowrap tabular-nums">
                        {manwon(s.avg)} <span className="text-[13px] font-normal text-ink-500">{s.count}건</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
              <p className="mt-2.5 text-[13px] leading-normal text-ink-500">
                의료인이 직접 입력한 정보예요.
                {salaries.some((s) => s.count < PERCENT_MIN) && " 5건 미만인 직종은 참고용으로만 봐주세요."}
              </p>
              <Link href={unlocked ? "/salaries" : "/salaries/new"} className="btn-secondary mt-3.5 px-4 text-sm">
                {unlocked ? "연봉 자세히 보기" : "내 연봉 등록하고 전체 보기"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="container-x py-16">
          <div className="flex flex-wrap items-start gap-x-14 gap-y-7 rounded-3xl bg-brand-50 p-[clamp(24px,4vw,48px)]">
            <div className="min-w-0 flex-[1_1_280px]">
              <h2 className="text-[30px] leading-[1.3] font-bold tracking-[-0.02em]">
                익명은 이렇게
                <br />
                지켜져요
              </h2>
              <p className="mt-3.5 text-base leading-[1.65] text-ink-700">
                병원이 작성자를 알아내지 못하도록, 사람을 짐작할 수 있는 정보는 처음부터 바꿔서 보여줘요.
              </p>
              <Link href="/guide#privacy" className="mt-4 inline-block text-[15px] font-semibold text-brand-600 hover:underline">
                작성자 보호 자세히 보기 →
              </Link>
            </div>
            <div className="min-w-0 flex-[2_1_560px] rounded-2xl border border-brand-100 bg-white px-[clamp(16px,3vw,24px)] pt-[22px] pb-[18px]">
              <h3 className="text-[17px] font-bold tracking-tight">리뷰와 연봉은 이렇게 보여요</h3>
              <table className="mt-2.5 w-full table-fixed border-separate border-spacing-0 text-sm sm:text-[15px]">
                <thead>
                  <tr className="text-left text-[13px] text-ink-500">
                    <th scope="col" className="w-[22%] border-b border-ink-300 py-2.5 pr-3 font-medium">
                      항목
                    </th>
                    <th scope="col" className="w-[30%] border-b border-ink-300 px-3 py-2.5 font-medium">
                      내가 입력한 것
                    </th>
                    <th scope="col" className="w-[48%] border-b border-ink-300 py-2.5 pl-3 font-medium">
                      다른 사람에게 보이는 것
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {PRIVACY_ROWS.map((row) => (
                    <tr key={row.item} className="[&:last-child>*]:border-b-0">
                      <th scope="row" className="border-b border-ink-100 py-[13px] pr-3 text-left font-medium text-ink-700">
                        {row.item}
                      </th>
                      <td className="border-b border-ink-100 px-3 py-[13px] wrap-anywhere text-ink-500">{row.input}</td>
                      <td className="border-b border-ink-100 py-[13px] pl-3">
                        <b className="font-semibold text-brand-600">{row.shown}</b>
                        {row.note && <span className="text-ink-500"> · {row.note}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2.5 text-[13px] text-ink-500">입력 값은 예시예요.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-ink-50">
        <div className="container-x py-14">
          <SectionTitle title="커뮤니티 인기글" href="/community" more="커뮤니티 가기" />
          {posts.length === 0 ? (
            <Empty>최근 30일 동안 올라온 글이 없어요.</Empty>
          ) : (
            <div className="divide-y divide-ink-100 overflow-hidden rounded-[14px] border border-ink-200 bg-white">
              {posts.map((p) => (
                <Link
                  key={p.id}
                  href={`/community/post/${p.id}`}
                  className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 py-4 hover:bg-ink-50"
                >
                  <span className="w-[5.5em] text-[13px] font-semibold text-brand-600">{boardBySlug(p.board)?.name ?? p.board}</span>
                  <span className="min-w-0 flex-[1_1_280px] text-[15px]">{p.title}</span>
                  <span className="text-[13px] whitespace-nowrap text-ink-500">
                    {p.profession} · 댓글 {p.comment_count} · 좋아요 {p.like_count}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

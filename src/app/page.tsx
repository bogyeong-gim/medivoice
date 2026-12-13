import Link from "next/link";
import { Badge, Card, Empty, SectionTitle, Stars } from "@/components/ui";
import { PostList } from "@/components/PostList";
import { hotPosts, recentReviews, salaryByProfession } from "@/lib/queries";
import { formatMonth, manwon } from "@/lib/format";

export default function Home() {
  const posts = hotPosts(8);
  const reviews = recentReviews(4);
  const salaries = salaryByProfession();

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-teal-600 to-cyan-700 px-6 py-10 text-white">
        <p className="text-sm font-medium text-teal-100">물리치료사 · 도수치료사 · 방사선사 · 임상병리사 · 간호사</p>
        <h1 className="mt-2 text-2xl font-extrabold leading-snug sm:text-3xl">
          병원 안의 진짜 이야기,
          <br />
          의료인끼리 익명으로 나눠요
        </h1>
        <p className="mt-3 max-w-xl text-sm text-teal-50">
          함께 일할 사람들 분위기는 어떤지, 연차는 눈치 안 보고 쓸 수 있는지, 시급으로 따지면 얼마인지. 면접에서 묻기
          어려운 것들을 먼저 일해본 의료인에게 확인하세요.
        </p>
        <form action="/hospitals" className="mt-6 flex max-w-lg gap-2">
          <input
            name="q"
            placeholder="채용공고에서 본 병원 이름으로 검색"
            className="w-full rounded-lg border-0 px-4 py-2.5 text-sm text-slate-900 outline-none ring-2 ring-transparent focus:ring-teal-200"
          />
          <button className="shrink-0 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800">
            검색
          </button>
        </form>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle title="🔥 커뮤니티 인기글" href="/community" />
          <PostList posts={posts} compact />
        </Card>

        <Card>
          <SectionTitle title="최신 병원 리뷰" href="/hospitals" />
          {reviews.length === 0 ? (
            <Empty>아직 리뷰가 없어요. 첫 리뷰를 남겨주세요!</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {reviews.map((r) => (
                <li key={r.id} className="py-3">
                  <Link href={`/hospitals/${r.hospital_id}`} className="group block">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-slate-900 group-hover:text-teal-700">{r.hospital_name}</span>
                      <Stars value={r.rating_overall} />
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-slate-700">“{r.title}”</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {r.profession} · {r.status} · {formatMonth(r.created_at)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <SectionTitle title="직종별 평균 연봉" href="/salaries" more="자세히 보기" />
        {salaries.length === 0 ? (
          <Empty>아직 등록된 연봉 정보가 없어요.</Empty>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {salaries.map((s) => (
              <Link
                key={s.profession}
                href={`/salaries?profession=${encodeURIComponent(s.profession)}`}
                className="rounded-xl border border-slate-200 p-4 hover:border-teal-400"
              >
                <p className="text-sm text-slate-500">{s.profession}</p>
                <p className="mt-1 text-lg font-bold text-slate-900">{manwon(s.avg)}</p>
                <Badge>{s.count}건</Badge>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

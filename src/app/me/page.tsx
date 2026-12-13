import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Card, Empty, SectionTitle } from "@/components/ui";
import { logout } from "@/app/actions/auth";
import { hasContributed, requireUser } from "@/lib/auth";
import { myActivity } from "@/lib/queries";
import { boardBySlug } from "@/lib/constants";
import { careerLabel, manwon, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "내 정보" };

export default async function MePage() {
  const user = await requireUser("/me");
  const [{ posts, reviews, salaries }, contributed] = await Promise.all([myActivity(user.id), hasContributed(user.id)]);

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-xl font-bold">{user.nickname}</h1>
            <p className="text-sm text-ink-500">
              {user.profession} · {careerLabel(user.career_years)} · {user.region}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {contributed ? <Badge tone="brand">전체 열람 가능</Badge> : <Badge tone="amber">기여 전 (일부 열람 제한)</Badge>}
            <Badge tone="brand">면허 확인 완료</Badge>
            <form action={logout}>
              <button className="btn-secondary py-1.5">로그아웃</button>
            </form>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle title={`내가 쓴 리뷰 (${reviews.length})`} />
          {reviews.length === 0 ? (
            <Empty>
              <Link href="/hospitals" className="text-brand-700 underline">
                병원을 찾아 리뷰를 남겨보세요
              </Link>
            </Empty>
          ) : (
            <ul className="divide-y divide-ink-100 text-sm">
              {reviews.map((r) => (
                <li key={r.id} className="py-2">
                  <Link href={`/hospitals/${r.hospital_id}#review-${r.id}`} className="hover:text-brand-700">
                    <b>{r.hospital_name}</b> — {r.title}
                  </Link>
                  {r.hidden_at && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-900">신고로 숨김</span>}
                  <span className="ml-2 text-xs text-ink-400">{timeAgo(r.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <SectionTitle title={`내가 등록한 연봉 (${salaries.length})`} href="/salaries/new" more="등록하기" />
          {salaries.length === 0 ? (
            <Empty>아직 등록한 연봉 정보가 없어요.</Empty>
          ) : (
            <ul className="divide-y divide-ink-100 text-sm">
              {salaries.map((s) => (
                <li key={s.id} className="py-2">
                  {s.base_year}년 · {s.hospital_name ?? "병원 미지정"} · {s.profession} · <b>{manwon(s.annual_salary)}</b>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <SectionTitle title={`내가 쓴 글 (${posts.length})`} href="/community/write" more="글쓰기" />
        {posts.length === 0 ? (
          <Empty>아직 작성한 글이 없어요.</Empty>
        ) : (
          <ul className="divide-y divide-ink-100 text-sm">
            {posts.map((p) => (
              <li key={p.id} className="py-2">
                <span className="mr-2 text-xs text-brand-700">{boardBySlug(p.board)?.name}</span>
                <Link href={`/community/post/${p.id}`} className="hover:text-brand-700">
                  {p.title}
                </Link>
                {p.hidden_at && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-900">신고로 숨김</span>}
                <span className="ml-2 text-xs text-ink-400">{timeAgo(p.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-right text-sm">
        <Link href="/me/delete" className="text-ink-500 hover:text-red-700 hover:underline">
          회원 탈퇴
        </Link>
      </p>
    </div>
  );
}

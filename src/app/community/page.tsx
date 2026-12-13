import Link from "next/link";
import type { Metadata } from "next";
import { Card, SectionTitle } from "@/components/ui";
import { PostList } from "@/components/PostList";
import { BOARDS } from "@/lib/constants";
import { hotPosts, listPosts } from "@/lib/queries";

export const metadata: Metadata = { title: "커뮤니티" };

export default async function CommunityPage() {
  const [hot, recent] = await Promise.all([hotPosts(5), listPosts(null, 20)]);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">커뮤니티</h1>
          <p className="text-sm text-ink-500">직종 · 닉네임만 공개되는 익명 라운지</p>
        </div>
        <Link href="/community/write" className="btn-primary">
          글쓰기
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {BOARDS.map((b) => (
          <Link
            key={b.slug}
            href={`/community/${b.slug}`}
            className="rounded-full border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-700 hover:border-brand-400 hover:text-brand-700"
          >
            {b.name}
          </Link>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
        <Card>
          <SectionTitle title="최신 글" />
          <PostList posts={recent} />
        </Card>
        <Card className="h-fit">
          <SectionTitle title="🔥 인기글" />
          <PostList posts={hot} compact />
        </Card>
      </div>
    </div>
  );
}

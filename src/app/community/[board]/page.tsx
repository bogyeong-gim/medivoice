import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { PostList } from "@/components/PostList";
import { boardBySlug } from "@/lib/constants";
import { countPosts, listPosts } from "@/lib/queries";

const PAGE_SIZE = 20;

type Props = { params: Promise<{ board: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const board = boardBySlug((await params).board);
  return { title: board ? `${board.name} 게시판` : "게시판" };
}

export default async function BoardPage({ params, searchParams }: Props) {
  const board = boardBySlug((await params).board);
  if (!board) notFound();
  const total = await countPosts(board.slug);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number((await searchParams).page) || 1));
  const posts = await listPosts(board.slug, PAGE_SIZE, (page - 1) * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/community" className="text-sm text-brand-700 hover:underline">
            ← 커뮤니티
          </Link>
          <h1 className="mt-1 text-2xl font-bold">{board.name}</h1>
          <p className="text-sm text-ink-500">{board.desc}</p>
        </div>
        <Link href={`/community/write?board=${board.slug}`} className="btn-primary">
          글쓰기
        </Link>
      </div>
      <Card>
        <PostList posts={posts} showBoard={false} />
      </Card>
      {pages > 1 && (
        <nav className="flex justify-center gap-1 text-sm">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/community/${board.slug}?page=${p}`}
              className={`rounded-lg px-3 py-1.5 ${p === page ? "bg-brand-600 text-white" : "bg-white text-ink-600 hover:bg-ink-100"}`}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

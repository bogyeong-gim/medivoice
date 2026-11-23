import Link from "next/link";
import { Empty } from "./ui";
import { boardBySlug } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import type { PostListItem } from "@/lib/queries";

export function PostList({ posts, compact, showBoard = true }: { posts: PostListItem[]; compact?: boolean; showBoard?: boolean }) {
  if (posts.length === 0) return <Empty>아직 게시글이 없어요. 첫 글을 남겨보세요!</Empty>;
  return (
    <ul className="divide-y divide-slate-100">
      {posts.map((p) => (
        <li key={p.id}>
          <Link href={`/community/post/${p.id}`} className="group block py-3">
            {showBoard && <p className="text-xs font-medium text-teal-700">{boardBySlug(p.board)?.name ?? p.board}</p>}
            <p className={`mt-0.5 font-medium text-slate-900 group-hover:text-teal-700 ${compact ? "line-clamp-1 text-sm" : ""}`}>
              {p.title}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-400">
              <span>
                {p.profession} · {p.author}
              </span>
              <span>{timeAgo(p.created_at)}</span>
              <span>♥ {p.like_count}</span>
              <span>💬 {p.comment_count}</span>
              {!compact && <span>조회 {p.views}</span>}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

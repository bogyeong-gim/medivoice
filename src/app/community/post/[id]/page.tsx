import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card } from "@/components/ui";
import { createComment, toggleLike } from "@/app/actions/community";
import { getCurrentUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { boardBySlug } from "@/lib/constants";
import { getPost, hasLiked, listComments } from "@/lib/queries";
import { timeAgo } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const post = id ? getPost(id) : undefined;
  return { title: post?.title ?? "게시글" };
}

export default async function PostPage({ params }: Props) {
  const id = parseId((await params).id);
  if (!id) notFound();
  // 조회수: MVP에서는 렌더링마다 1 증가 (중복 방지는 2단계)
  if (run("UPDATE posts SET views = views + 1 WHERE id = ?", id).changes === 0) notFound();
  const post = getPost(id)!;
  const comments = listComments(id);
  const user = await getCurrentUser();
  const liked = user ? hasLiked(id, user.id) : false;
  const board = boardBySlug(post.board);
  const here = `/community/post/${id}`;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href={`/community/${post.board}`} className="text-sm text-teal-700 hover:underline">
        ← {board?.name ?? "커뮤니티"}
      </Link>
      <Card>
        <h1 className="text-xl font-bold">{post.title}</h1>
        <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-slate-500">
          <span>
            {post.profession} · {post.author}
          </span>
          <span>{timeAgo(post.created_at)}</span>
          <span>조회 {post.views}</span>
        </p>
        <div className="mt-5 whitespace-pre-wrap break-words leading-relaxed text-slate-800">{post.body}</div>
        <div className="mt-6 flex gap-2">
          {user ? (
            <form action={toggleLike.bind(null, id)}>
              <button
                className={`rounded-lg border px-4 py-1.5 text-sm font-medium ${liked ? "border-rose-300 bg-rose-50 text-rose-600" : "border-slate-300 text-slate-600 hover:bg-slate-50"}`}
              >
                {liked ? "♥" : "♡"} 좋아요 {post.like_count}
              </button>
            </form>
          ) : (
            <span className="rounded-lg border border-slate-200 px-4 py-1.5 text-sm text-slate-500">♡ 좋아요 {post.like_count}</span>
          )}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-bold">댓글 {comments.length}</h2>
        <ul className="divide-y divide-slate-100">
          {comments.map((c) => (
            <li key={c.id} className="py-3">
              <p className="text-xs text-slate-500">
                <span className="font-medium text-slate-700">
                  {c.profession} · {c.author}
                </span>
                {c.user_id === post.user_id && <span className="ml-1 text-teal-700">(작성자)</span>}
                <span className="ml-2">{timeAgo(c.created_at)}</span>
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{c.body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          {user ? (
            <ActionForm action={createComment.bind(null, id)} submitLabel="댓글 등록" className="space-y-2" resetOnSuccess>
              <textarea name="body" required maxLength={1000} className="input min-h-20" placeholder="따뜻한 댓글을 남겨주세요" />
            </ActionForm>
          ) : (
            <p className="rounded-lg bg-slate-50 px-3 py-3 text-center text-sm text-slate-500">
              <Link href={`/login?next=${encodeURIComponent(here)}`} className="text-teal-700 underline">
                로그인
              </Link>
              하고 댓글을 남겨보세요.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

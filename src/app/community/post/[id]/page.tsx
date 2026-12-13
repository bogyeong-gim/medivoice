import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { HiddenNotice, ReportMenu } from "@/components/Moderation";
import { Card } from "@/components/ui";
import { createComment, toggleLike } from "@/app/actions/community";
import { getCurrentUser, isMember } from "@/lib/auth";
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
  const post = id ? await getPost(id) : undefined;
  return { title: post ? post.title || "숨긴 글" : "게시글" };
}

export default async function PostPage({ params }: Props) {
  const id = parseId((await params).id);
  if (!id) notFound();
  // 조회수: MVP에서는 렌더링마다 1 증가 (중복 방지는 2단계)
  if ((await run("UPDATE posts SET views = views + 1 WHERE id = ?", id)).changes === 0) notFound();
  const [post, comments] = await Promise.all([getPost(id).then((p) => p!), listComments(id)]);
  // 좋아요·댓글은 가입(면허 확인)이 끝난 회원만. 가입 중인 사람에게는 면허 확인 안내를 보여준다.
  const loggedIn = await getCurrentUser();
  const user = isMember(loggedIn) ? loggedIn : null;
  const liked = user ? await hasLiked(id, user.id) : false;
  const board = boardBySlug(post.board);
  const here = `/community/post/${id}`;
  const viewerOf = (authorId: number): "author" | "member" | "guest" =>
    authorId === loggedIn?.id ? "author" : user ? "member" : "guest";
  const visibleComments = comments.filter((c) => !c.hidden_at).length;

  // 신고로 숨긴 글: 내용과 댓글 대신 숨겼다는 안내만 (작성자에게는 이유와 이의 제기)
  if (post.hidden_at) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link href={`/community/${post.board}`} className="text-sm text-brand-700 hover:underline">
          ← {board?.name ?? "커뮤니티"}
        </Link>
        <HiddenNotice type="post" id={post.id} hiddenAt={post.hidden_at} isAuthor={post.user_id === loggedIn?.id} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href={`/community/${post.board}`} className="text-sm text-brand-700 hover:underline">
        ← {board?.name ?? "커뮤니티"}
      </Link>
      <Card>
        <h1 className="text-xl font-bold">{post.title}</h1>
        <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-ink-500">
          <span>
            {post.profession} · {post.author}
          </span>
          <span>{timeAgo(post.created_at)}</span>
          <span>조회 {post.views}</span>
        </p>
        <div className="mt-5 whitespace-pre-wrap break-words leading-relaxed text-ink-800">{post.body}</div>
        <div className="mt-6 flex items-start gap-2">
          {user ? (
            <form action={toggleLike.bind(null, id)}>
              <button
                className={`rounded-lg border px-4 py-1.5 text-sm font-medium ${liked ? "border-rose-300 bg-rose-50 text-rose-600" : "border-ink-300 text-ink-600 hover:bg-ink-50"}`}
              >
                {liked ? "♥" : "♡"} 좋아요 {post.like_count}
              </button>
            </form>
          ) : (
            <span className="rounded-lg border border-ink-200 px-4 py-1.5 text-sm text-ink-500">♡ 좋아요 {post.like_count}</span>
          )}
          <div className="ml-auto pt-1.5">
            <ReportMenu type="post" id={post.id} viewer={viewerOf(post.user_id)} />
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-bold">댓글 {visibleComments}</h2>
        <ul className="divide-y divide-ink-100">
          {comments.map((c) =>
            c.hidden_at ? (
              <li key={c.id} id={`comment-${c.id}`} className="scroll-mt-20 py-3">
                <HiddenNotice type="comment" id={c.id} hiddenAt={c.hidden_at} isAuthor={c.user_id === loggedIn?.id} />
              </li>
            ) : (
            <li key={c.id} id={`comment-${c.id}`} className="scroll-mt-20 py-3">
              <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-ink-500">
                <span className="font-medium text-ink-700">
                  {c.profession} · {c.author}
                </span>
                {c.user_id === post.user_id && <span className="ml-1 text-brand-700">(작성자)</span>}
                <span>{timeAgo(c.created_at)}</span>
                <span className="ml-auto">
                  <ReportMenu type="comment" id={c.id} viewer={viewerOf(c.user_id)} />
                </span>
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink-800">{c.body}</p>
            </li>
            ),
          )}
        </ul>
        <div className="mt-4">
          {user ? (
            <ActionForm action={createComment.bind(null, id)} submitLabel="댓글 등록" className="space-y-2" resetOnSuccess>
              <textarea name="body" required maxLength={1000} className="input min-h-20" placeholder="따뜻한 댓글을 남겨주세요" />
            </ActionForm>
          ) : loggedIn ? (
            <p className="rounded-lg bg-ink-50 px-3 py-3 text-center text-sm text-ink-500">
              <Link href="/verify" className="text-brand-700 underline">
                면허 확인
              </Link>
              이 끝나면 댓글을 남길 수 있어요.
            </p>
          ) : (
            <p className="rounded-lg bg-ink-50 px-3 py-3 text-center text-sm text-ink-500">
              <Link href={`/login?next=${encodeURIComponent(here)}`} className="text-brand-700 underline">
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

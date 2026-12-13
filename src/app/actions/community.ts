"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { choice, FormError, personalInfoGate, text, toFormState, type FormState } from "@/lib/form";
import { findPersonalInfo } from "@/lib/moderation";
import { BOARDS } from "@/lib/constants";

const BOARD_SLUGS = BOARDS.map((b) => b.slug);

export async function createPost(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/community/write");
  let id: number;
  try {
    const board = choice(fd, "board", "게시판", BOARD_SLUGS);
    const title = text(fd, "title", "제목", { min: 2, max: 80 });
    const body = text(fd, "body", "내용", { min: 5, max: 5000 });
    const gate = personalInfoGate(fd, findPersonalInfo(`${title}\n${body}`));
    if (gate) return gate;
    id = (await run("INSERT INTO posts (board, user_id, title, body) VALUES (?, ?, ?, ?)", board, user.id, title, body)).id;
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/community");
  redirect(`/community/post/${id}`);
}

export async function createComment(postId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser(`/community/post/${postId}`);
  try {
    if (!(await get("SELECT 1 FROM posts WHERE id = ?", postId))) throw new FormError("게시글을 찾을 수 없습니다.");
    const body = text(fd, "body", "댓글", { min: 1, max: 1000 });
    const gate = personalInfoGate(fd, findPersonalInfo(body));
    if (gate) return gate;
    await run("INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)", postId, user.id, body);
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath(`/community/post/${postId}`);
  return { ok: true };
}

export async function toggleLike(postId: number) {
  const user = await requireUser(`/community/post/${postId}`);
  if (!(await get("SELECT 1 FROM posts WHERE id = ?", postId))) return;
  const removed = (await run("DELETE FROM post_likes WHERE post_id = ? AND user_id = ?", postId, user.id)).changes;
  if (!removed) await run("INSERT OR IGNORE INTO post_likes (post_id, user_id) VALUES (?, ?)", postId, user.id);
  revalidatePath(`/community/post/${postId}`);
}

import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { get, run } from "./db";

const COOKIE_NAME = "mv_session";
const SESSION_DAYS = 30;

/** unverified: 면허 서류 제출 전(또는 취소) · pending: 운영자 확인 중 · approved: 가입 완료 · rejected: 반려 */
export type VerifyStatus = "unverified" | "pending" | "approved" | "rejected";

export type CurrentUser = {
  id: number;
  nickname: string;
  profession: string;
  career_years: number;
  region: string;
  is_admin: number;
  verify_status: VerifyStatus;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** 로그인 성공 시 Server Action 안에서 호출한다. */
export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await run(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
    hashToken(token),
    userId,
    expires.toISOString(),
  );
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) await run("DELETE FROM sessions WHERE token_hash = ?", hashToken(token));
  store.delete(COOKIE_NAME);
}

/** 현재 로그인 사용자. 요청당 한 번만 DB를 조회한다. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const user = await get<CurrentUser>(
    `SELECT u.id, u.nickname, u.profession, u.career_years, u.region, u.is_admin, u.verify_status
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`,
    hashToken(token),
    new Date().toISOString(),
  );
  if (!user) return null;
  if (isBootstrapAdmin(user.nickname) && (!user.is_admin || user.verify_status !== "approved")) {
    await run(
      `UPDATE users SET is_admin = 1, verify_status = 'approved', verified_at = COALESCE(verified_at, datetime('now'))
        WHERE id = ?`,
      user.id,
    );
    return { ...user, is_admin: 1, verify_status: "approved" };
  }
  return user;
});

/**
 * 첫 운영자 지정 (배포한 서버에서 명령을 실행하기 어려울 때). Vercel 환경 변수 ADMIN_NICKNAMES에 닉네임을 적으면
 * 그 계정이 다음 요청 때 운영자가 되고 면허 확인도 끝난 것으로 처리된다 (scripts/admin.mts와 같은 결과).
 * 다른 사람이 그 닉네임으로 먼저 가입하지 못하도록, 반드시 내가 가입한 뒤에 적는다. 지정이 끝나면 지워도 된다.
 */
function isBootstrapAdmin(nickname: string) {
  const list = process.env.ADMIN_NICKNAMES;
  if (!list) return false;
  return list
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(nickname);
}

/** 면허 확인까지 끝나 가입이 완료된 회원인지. */
export function isMember(user: CurrentUser | null): boolean {
  return user?.verify_status === "approved";
}

/** 가입이 끝난 회원만. 글·댓글·리뷰·연봉 등록처럼 회원만 할 수 있는 곳에서 쓴다. */
export const getMember = cache(async (): Promise<CurrentUser | null> => {
  const user = await getCurrentUser();
  return isMember(user) ? user : null;
});

/** 로그인만 확인한다 (면허 확인 화면처럼 가입 중인 사람도 들어와야 하는 곳). */
export async function requireLogin(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

/**
 * 회원만 쓸 수 있는 페이지·액션에서 사용. 비로그인이면 로그인으로,
 * 로그인했지만 면허 확인이 끝나지 않았으면 면허 확인 화면으로 보낸다.
 */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await requireLogin(next);
  if (!isMember(user)) redirect("/verify");
  return user;
}

/** 운영자 화면. 운영자가 아니면 화면이 있다는 것도 드러내지 않도록 404로 응답한다. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user?.is_admin) notFound();
  return user;
}

/** 기여 후 열람: 리뷰나 연봉을 1건 이상 등록한 사용자인지. */
export async function hasContributed(userId: number): Promise<boolean> {
  const row = await get<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM reviews WHERE user_id = ?) +
            (SELECT COUNT(*) FROM salaries WHERE user_id = ?) AS n`,
    userId,
    userId,
  );
  return (row?.n ?? 0) > 0;
}

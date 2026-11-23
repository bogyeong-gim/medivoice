import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { get, run } from "./db";

const COOKIE_NAME = "mv_session";
const SESSION_DAYS = 30;

export type CurrentUser = {
  id: number;
  nickname: string;
  profession: string;
  career_years: number;
  region: string;
  is_admin: number;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** 로그인 성공 시 Server Action 안에서 호출한다. */
export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  run(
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
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", hashToken(token));
  store.delete(COOKIE_NAME);
}

/** 현재 로그인 사용자. 요청당 한 번만 DB를 조회한다. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const user = get<CurrentUser>(
    `SELECT u.id, u.nickname, u.profession, u.career_years, u.region, u.is_admin
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`,
    hashToken(token),
    new Date().toISOString(),
  );
  return user ?? null;
});

/** 로그인이 필요한 페이지·액션에서 사용. 비로그인 시 로그인 페이지로 보낸다. */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

/** 기여 후 열람: 리뷰나 연봉을 1건 이상 등록한 사용자인지. */
export function hasContributed(userId: number): boolean {
  const row = get<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM reviews WHERE user_id = ?) +
            (SELECT COUNT(*) FROM salaries WHERE user_id = ?) AS n`,
    userId,
    userId,
  );
  return (row?.n ?? 0) > 0;
}

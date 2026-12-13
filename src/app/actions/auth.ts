"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, destroySession, requireLogin } from "@/lib/auth";
import { all, get, run, transaction } from "@/lib/db";
import { deleteUserRows } from "@/lib/sql";
import { closeRecordsOfUser } from "@/lib/reports";
import { deleteLicenseFile } from "@/lib/license";
import { choice, FormError, integer, safeNext, text, toFormState, type FormState } from "@/lib/form";
import { hashPassword, verifyPassword } from "@/lib/password";
import { PROFESSIONS, REGIONS } from "@/lib/constants";

export async function signup(_prev: FormState, fd: FormData): Promise<FormState> {
  let userId: number;
  try {
    const nickname = text(fd, "nickname", "닉네임", { min: 2, max: 16 });
    if (!/^[가-힣a-zA-Z0-9_]+$/.test(nickname)) {
      throw new FormError("닉네임은 한글, 영문, 숫자, _ 만 사용할 수 있습니다.");
    }
    const password = text(fd, "password", "비밀번호", { min: 8, max: 72 });
    if (password !== String(fd.get("password2") ?? "")) throw new FormError("비밀번호 확인이 일치하지 않습니다.");
    const profession = choice(fd, "profession", "직종", PROFESSIONS);
    const career = integer(fd, "career_years", "경력", { min: 0, max: 50 })!;
    const region = choice(fd, "region", "근무 지역", REGIONS);
    if (fd.get("agree") !== "on") throw new FormError("이용 규칙에 동의해 주세요.");

    if (await get("SELECT 1 FROM users WHERE nickname = ?", nickname)) {
      throw new FormError("이미 사용 중인 닉네임입니다.");
    }
    userId = (
      await run(
        "INSERT INTO users (nickname, password_hash, profession, career_years, region) VALUES (?, ?, ?, ?, ?)",
        nickname,
        hashPassword(password),
        profession,
        career,
        region,
      )
    ).id;
  } catch (e) {
    return toFormState(e);
  }
  // 계정만 만든 상태. 면허 확인 화면(2단계)으로 이어진다.
  await createSession(userId);
  redirect("/verify");
}

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const nickname = String(fd.get("nickname") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const user = await get<{ id: number; password_hash: string; verify_status: string }>(
    "SELECT id, password_hash, verify_status FROM users WHERE nickname = ?",
    nickname,
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "닉네임 또는 비밀번호가 올바르지 않습니다." };
  }
  await createSession(user.id);
  // 면허 확인이 끝나지 않았으면 진행 상황부터 보여준다.
  redirect(user.verify_status === "approved" ? safeNext(fd.get("next")) : "/verify");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

/**
 * 회원 탈퇴. 계정과 함께 리뷰·연봉·글·댓글·좋아요·면허 확인 기록을 모두 지운다 (되돌릴 수 없음).
 * 확인을 기다리던 면허 사진도 함께 지운다. 비밀번호를 다시 받아 본인인지 확인한다.
 */
export async function deleteAccount(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireLogin("/me/delete");
  try {
    const row = await get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id);
    if (!row || !verifyPassword(String(fd.get("password") ?? ""), row.password_hash)) {
      throw new FormError("비밀번호가 올바르지 않습니다.");
    }
    if (fd.get("confirm") !== "on") throw new FormError("지워지는 내용을 확인했다고 체크해 주세요.");
    if (user.is_admin && ((await get<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE is_admin = 1"))?.n ?? 0) <= 1) {
      throw new FormError("마지막 운영자는 탈퇴할 수 없어요. 다른 운영자를 먼저 정해 주세요 (npm run admin).");
    }
    const files = await all<{ file_name: string }>(
      "SELECT file_name FROM license_checks WHERE user_id = ? AND file_name IS NOT NULL",
      user.id,
    );
    // 지워질 글에 걸린 신고·숨김 기록을 먼저 닫고 (지운 글 번호가 새 글에 다시 쓰일 수 있어서),
    // 세션·리뷰·연봉·글·댓글·좋아요·면허 확인 기록과 계정을 한 번에 지운다.
    await transaction(async (tx) => {
      await closeRecordsOfUser(user.id, tx);
      await deleteUserRows(tx, user.id);
    });
    for (const f of files) await deleteLicenseFile(f.file_name);
  } catch (e) {
    return toFormState(e);
  }
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/goodbye");
}

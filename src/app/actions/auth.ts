"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession } from "@/lib/auth";
import { get, run } from "@/lib/db";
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

    if (get("SELECT 1 FROM users WHERE nickname = ?", nickname)) {
      throw new FormError("이미 사용 중인 닉네임입니다.");
    }
    userId = run(
      "INSERT INTO users (nickname, password_hash, profession, career_years, region) VALUES (?, ?, ?, ?, ?)",
      nickname,
      hashPassword(password),
      profession,
      career,
      region,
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
  const user = get<{ id: number; password_hash: string; verify_status: string }>(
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

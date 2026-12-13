"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isMember, requireAdmin, requireLogin } from "@/lib/auth";
import { get, transaction } from "@/lib/db";
import { choice, FormError, text, toFormState, type FormState } from "@/lib/form";
import { deleteLicenseFile, saveLicenseFile } from "@/lib/license";
import { getLicenseCheck } from "@/lib/queries";
import { logAdmin } from "@/lib/admin-log";
import { LICENSE_REJECT_REASONS, PROFESSIONS } from "@/lib/constants";

/**
 * 머리글(면허 확인 상태, 운영자의 요청 수)은 공통 레이아웃에 있어서, 같은 화면으로 돌아가는 액션 뒤에는 다시 그려지지 않는다.
 * 확인 상태가 바뀌는 액션은 레이아웃까지 새로 그린 뒤 이동한다.
 */
function done(to: string): never {
  revalidatePath("/", "layout");
  redirect(to);
}

/** 회원: 면허 사진 제출. 확인 중인 요청이 있으면 새 사진으로 바꾸고 이전 사진은 지운다. */
export async function submitLicense(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireLogin("/verify");
  if (isMember(user)) redirect("/me");

  let saved: string | null = null;
  let committed = false;
  try {
    const profession = choice(fd, "profession", "직종", PROFESSIONS);
    if (fd.get("consent") !== "on") throw new FormError("면허 확인을 위한 개인정보 수집·이용에 동의해 주세요.");
    const file = await saveLicenseFile(fd.get("license"));
    saved = file.fileName;

    const replaced = await transaction(async (tx) => {
      const prev = await tx.get<{ id: number; file_name: string | null }>(
        "SELECT id, file_name FROM license_checks WHERE user_id = ? AND status = 'pending'",
        user.id,
      );
      if (prev) {
        await tx.run(
          "UPDATE license_checks SET status = 'canceled', file_name = NULL, reviewed_at = datetime('now') WHERE id = ?",
          prev.id,
        );
      }
      await tx.run(
        "INSERT INTO license_checks (user_id, profession, file_name, file_type) VALUES (?, ?, ?, ?)",
        user.id,
        profession,
        file.fileName,
        file.mime,
      );
      await tx.run("UPDATE users SET verify_status = 'pending', profession = ? WHERE id = ?", profession, user.id);
      return prev?.file_name;
    });
    committed = true;
    await deleteLicenseFile(replaced);
  } catch (e) {
    if (saved && !committed) await deleteLicenseFile(saved);
    if (committed) console.error("이전 면허 사진 삭제 실패 (운영자 화면을 열 때 다시 정리됨)", e);
    else return toFormState(e);
  }
  done("/verify");
}

/** 회원: 확인 중인 요청 취소. 사진을 바로 지운다. */
export async function cancelLicense() {
  const user = await requireLogin("/verify");
  const pending = await get<{ id: number; file_name: string | null }>(
    "SELECT id, file_name FROM license_checks WHERE user_id = ? AND status = 'pending'",
    user.id,
  );
  if (pending) {
    await transaction(async (tx) => {
      await tx.run(
        "UPDATE license_checks SET status = 'canceled', file_name = NULL, reviewed_at = datetime('now') WHERE id = ?",
        pending.id,
      );
      await tx.run("UPDATE users SET verify_status = 'unverified' WHERE id = ? AND verify_status = 'pending'", user.id);
    });
    await deleteLicenseFile(pending.file_name);
  }
  done("/verify");
}

async function pendingCheck(fd: FormData) {
  const check = await getLicenseCheck(Number(fd.get("id")));
  // 다른 운영자가 먼저 처리했거나 회원이 취소한 요청
  return check?.status === "pending" ? check : null;
}

/** 운영자: 승인. 회원의 가입이 끝나고, 사진은 바로 지운다. */
export async function approveLicense(fd: FormData) {
  const admin = await requireAdmin();
  const check = await pendingCheck(fd);
  if (check) {
    await transaction(async (tx) => {
      const r = await tx.run(
        `UPDATE license_checks SET status = 'approved', file_name = NULL, reviewed_at = datetime('now'), reviewed_by = ?
          WHERE id = ? AND status = 'pending'`,
        admin.id,
        check.id,
      );
      if (r.changes === 0) return;
      await tx.run(
        "UPDATE users SET verify_status = 'approved', verified_at = datetime('now'), profession = ? WHERE id = ?",
        check.profession,
        check.user_id,
      );
    });
    await logAdmin(admin, "license.approve", "license_check", check.id);
    await deleteLicenseFile(check.file_name);
  }
  done("/admin/verifications");
}

/** 운영자: 반려. 이유는 회원의 면허 확인 화면에 그대로 보인다. 사진은 바로 지운다. */
export async function rejectLicense(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const check = await pendingCheck(fd);
  if (check) {
    let reason: string;
    try {
      const picked = String(fd.get("reason") ?? "");
      reason =
        picked === "other"
          ? text(fd, "reason_text", "반려 이유", { min: 5, max: 200 })
          : choice(fd, "reason", "반려 이유", LICENSE_REJECT_REASONS);
    } catch (e) {
      return toFormState(e);
    }
    await transaction(async (tx) => {
      const r = await tx.run(
        `UPDATE license_checks SET status = 'rejected', reject_reason = ?, file_name = NULL, reviewed_at = datetime('now'), reviewed_by = ?
          WHERE id = ? AND status = 'pending'`,
        reason,
        admin.id,
        check.id,
      );
      if (r.changes === 0) return;
      await tx.run("UPDATE users SET verify_status = 'rejected' WHERE id = ?", check.user_id);
    });
    await logAdmin(admin, "license.reject", "license_check", check.id);
    await deleteLicenseFile(check.file_name);
  }
  done("/admin/verifications");
}

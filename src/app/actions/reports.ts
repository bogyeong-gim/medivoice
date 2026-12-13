"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { db, run, transaction, type Q } from "@/lib/db";
import { choice, FormError, text, toFormState, type FormState } from "@/lib/form";
import { closeRecordsOfTarget, getTakedown, getTarget, isReportTarget, TARGET_TABLE, targetFromUrl } from "@/lib/reports";
import { logAdmin } from "@/lib/admin-log";
import { REPORT_REASONS, RIGHTS_REASONS, TAKEDOWN_DAYS, type ReportTarget } from "@/lib/constants";

/** 회원: 리뷰·글·댓글 신고. 바로 숨기지 않고 운영자가 확인한다 (여럿이 몰려 신고해 숨기는 일을 막기 위해). */
export async function reportContent(type: ReportTarget, id: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    if (!isReportTarget(type)) throw new FormError("신고할 대상을 찾을 수 없어요.");
    const target = await getTarget(type, id);
    if (!target || target.hidden_at) throw new FormError("이미 숨겨졌거나 지워진 글이에요.");
    if (target.author_id === user.id) throw new FormError("내가 쓴 글은 신고할 수 없어요.");
    const reason = choice(fd, "reason", "신고 이유", REPORT_REASONS);
    const detail = text(fd, "detail", "자세한 내용", { max: 500, optional: true });
    const r = await run(
      "INSERT OR IGNORE INTO reports (target_type, target_id, reporter_id, kind, reason, detail) VALUES (?, ?, ?, 'member', ?, ?)",
      type,
      id,
      user.id,
      reason,
      detail || null,
    );
    if (r.changes === 0) return { ok: true, message: "이미 신고한 글이에요. 운영자가 확인하고 있어요." };
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "신고가 접수됐어요. 운영자가 확인한 뒤 처리해요. 신고한 사람은 작성자에게 알려지지 않아요." };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 회원이 아니어도: 권리침해 신고 (병원·기관·개인). 연락받을 이메일은 처리 뒤 30일이 지나면 지운다. */
export async function submitRightsReport(_prev: FormState, fd: FormData): Promise<FormState> {
  try {
    const raw = String(fd.get("target") ?? "");
    const [t, n] = raw.split("-");
    const parsed = isReportTarget(t) && Number(n) > 0 ? { type: t, id: Number(n) } : targetFromUrl(String(fd.get("url") ?? ""));
    if (!parsed) throw new FormError("신고할 글의 주소를 찾지 못했어요. 리뷰·글·댓글 옆의 ‘신고’를 눌러 들어오거나, 글 주소를 붙여 넣어 주세요.");
    const target = await getTarget(parsed.type, parsed.id);
    if (!target) throw new FormError("해당 글을 찾을 수 없어요. 이미 지워졌을 수 있어요.");
    const reason = choice(fd, "reason", "신고 이유", RIGHTS_REASONS);
    const who = choice(fd, "who", "신고하는 분", ["병원·기관", "글에 나온 본인", "대리인"] as const);
    const detail = text(fd, "detail", "침해 내용", { min: 20, max: 2000 });
    const contact = text(fd, "contact", "연락받을 이메일", { max: 120 });
    if (!EMAIL.test(contact)) throw new FormError("연락받을 이메일 주소를 확인해 주세요.");
    if (fd.get("consent") !== "on") throw new FormError("연락처 수집·이용에 동의해 주세요.");
    await run(
      "INSERT INTO reports (target_type, target_id, reporter_id, kind, reason, detail, contact) VALUES (?, ?, NULL, 'rights', ?, ?, ?)",
      parsed.type,
      parsed.id,
      reason,
      `[${who}] ${detail}`,
      contact,
    );
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: "권리침해 신고가 접수됐어요. 운영자가 글을 확인한 뒤 적어 주신 이메일로 처리 결과를 알려 드려요.",
  };
}

function targetOf(fd: FormData) {
  const type = String(fd.get("type") ?? "");
  const id = Number(fd.get("id"));
  if (!isReportTarget(type) || !(id > 0)) return null;
  return { type, id };
}

async function closeReports(type: ReportTarget, id: number, q: Q = db) {
  await q.run(
    "UPDATE reports SET status = 'done', resolved_at = datetime('now') WHERE target_type = ? AND target_id = ? AND status = 'open'",
    type,
    id,
  );
}

function done(): never {
  revalidatePath("/", "layout");
  redirect("/admin/reports");
}

/** 운영자: 글 숨기기(임시조치). 30일 안에 다시 보이기나 삭제를 정한다. */
export async function hideContent(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const t = targetOf(fd);
  const target = t && (await getTarget(t.type, t.id));
  if (!t || !target) return { error: "대상을 찾을 수 없어요." };
  let reason: string;
  try {
    const picked = String(fd.get("reason") ?? "");
    reason =
      picked === "other"
        ? text(fd, "reason_text", "숨기는 이유", { min: 5, max: 200 })
        : picked === "rights"
          ? "권리침해 신고가 접수되어 확인하는 동안 숨겼어요."
          : choice(fd, "reason", "숨기는 이유", REPORT_REASONS);
  } catch (e) {
    return toFormState(e);
  }
  await transaction(async (tx) => {
    await tx.run(`UPDATE ${TARGET_TABLE[t.type]} SET hidden_at = datetime('now') WHERE id = ? AND hidden_at IS NULL`, t.id);
    await tx.run(
      `INSERT INTO takedowns (target_type, target_id, author_id, reason, review_by)
       VALUES (?, ?, ?, ?, datetime('now', ?))`,
      t.type,
      t.id,
      target.author_id,
      reason,
      `+${TAKEDOWN_DAYS} days`,
    );
    await closeReports(t.type, t.id, tx);
  });
  await logAdmin(admin, "content.hide", t.type, t.id);
  done();
}

/** 운영자: 신고를 살펴봤지만 문제없음. 신고만 닫는다. */
export async function dismissReports(fd: FormData) {
  const admin = await requireAdmin();
  const t = targetOf(fd);
  if (t) {
    await closeReports(t.type, t.id);
    await logAdmin(admin, "reports.dismiss", t.type, t.id);
  }
  done();
}

/** 운영자: 숨긴 글을 다시 보이게 한다. */
export async function restoreContent(fd: FormData) {
  const admin = await requireAdmin();
  const td = await getTakedown(Number(fd.get("takedown")));
  if (td?.status === "hidden") {
    await transaction(async (tx) => {
      await tx.run(`UPDATE ${TARGET_TABLE[td.target_type]} SET hidden_at = NULL WHERE id = ?`, td.target_id);
      await tx.run(
        "UPDATE takedowns SET status = 'restored', decided_at = datetime('now'), decided_by = ? WHERE id = ?",
        admin.id,
        td.id,
      );
    });
    await logAdmin(admin, "content.restore", td.target_type, td.target_id);
  }
  done();
}

/** 운영자: 숨긴 글을 지운다. 글은 되돌릴 수 없고, 숨긴 기록만 남는다. */
export async function deleteContent(fd: FormData) {
  const admin = await requireAdmin();
  const td = await getTakedown(Number(fd.get("takedown")));
  if (td?.status === "hidden") {
    await transaction(async (tx) => {
      await tx.run(
        "UPDATE takedowns SET status = 'deleted', decided_at = datetime('now'), decided_by = ? WHERE id = ?",
        admin.id,
        td.id,
      );
      // 숨긴 뒤 들어온 권리침해 신고, 커뮤니티 글이면 딸린 댓글의 신고·숨김 기록도 함께 닫는다.
      await closeRecordsOfTarget(td.target_type, td.target_id, tx);
      if (td.target_type === "post") {
        // 데이터베이스가 외래 키 연쇄 삭제를 하지 않아도 남지 않도록 딸린 댓글·좋아요를 직접 지운다.
        await tx.run("DELETE FROM post_likes WHERE post_id = ?", td.target_id);
        await tx.run("DELETE FROM comments WHERE post_id = ?", td.target_id);
      }
      await tx.run(`DELETE FROM ${TARGET_TABLE[td.target_type]} WHERE id = ?`, td.target_id);
    });
    await logAdmin(admin, "content.delete", td.target_type, td.target_id);
  }
  done();
}

/** 작성자: 숨긴 내 글에 이의 제기. 운영자 화면에 함께 보인다. */
export async function objectTakedown(takedownId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    const td = await getTakedown(takedownId);
    if (!td || td.status !== "hidden" || td.author_id !== user.id) throw new FormError("이의를 제기할 수 없는 글이에요.");
    if (td.objection) throw new FormError("이미 이의를 제기했어요. 운영자가 확인하고 있어요.");
    const objection = text(fd, "objection", "이의 내용", { min: 10, max: 1000 });
    await run("UPDATE takedowns SET objection = ?, objection_at = datetime('now') WHERE id = ?", objection, td.id);
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "이의 제기가 접수됐어요. 운영자가 다시 확인해요." };
}


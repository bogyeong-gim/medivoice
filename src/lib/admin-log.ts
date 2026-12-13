import "server-only";
import { all, db, type Q } from "./db";

/** 운영자 작업 종류. 화면(/admin/log)에 보이는 이름과 함께 둔다. */
export const ADMIN_ACTIONS = {
  "license.view": "면허 사진 열람",
  "license.approve": "면허 승인",
  "license.reject": "면허 반려",
  "content.hide": "글 숨김",
  "content.restore": "다시 보이기",
  "content.delete": "글 삭제",
  "reports.dismiss": "신고 닫기",
} as const;
export type AdminAction = keyof typeof ADMIN_ACTIONS;

export async function logAdmin(
  admin: { id: number; nickname: string },
  action: AdminAction,
  targetType: string | null = null,
  targetId: number | null = null,
  q: Q = db,
) {
  try {
    await q.run(
      "INSERT INTO admin_log (admin_id, admin_name, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)",
      admin.id,
      admin.nickname,
      action,
      targetType,
      targetId,
    );
  } catch (e) {
    // 기록 실패가 운영자 작업 자체를 막지는 않는다.
    console.error("운영자 작업 기록 실패", e);
  }
}

export type AdminLogEntry = {
  id: number;
  admin_name: string;
  action: AdminAction;
  target_type: string | null;
  target_id: number | null;
  created_at: string;
};

export async function recentAdminLog(limit = 200) {
  return all<AdminLogEntry>(
    "SELECT id, admin_name, action, target_type, target_id, created_at FROM admin_log ORDER BY id DESC LIMIT ?",
    limit,
  );
}

// 보관 기한이 지난 개인정보 정리. Next 서버(src/lib/retention.ts, 정기 실행 /api/cron/cleanup)와
// scripts/cleanup.mts(순수 Node) 양쪽에서 쓰므로 server-only를 붙이지 않는다. 기한은 호출하는 쪽에서 constants.ts 값을 넘긴다.
// 여기 규칙을 바꾸면 개인정보처리방침(src/app/privacy/page.tsx)도 함께 고친다.
import { deleteUserRows, type Q } from "./sql.ts";
import { LICENSE_FILE_NAME, type LicenseStore } from "./license-store.ts";

export type RetentionConfig = {
  /** 확인을 기다리는 면허 사진 보관 기한 */
  licensePendingDays: number;
  /** 면허 확인을 마치지 않은 계정 보관 기한 (마지막 활동 기준) */
  unfinishedAccountDays: number;
  /** 권리침해 신고자 연락처 보관 기한 (처리 뒤) */
  rightsContactDays: number;
  /** 처리가 끝난 신고·숨김 처리 기록 보관 기한 */
  moderationRecordDays: number;
  /** 운영자 작업 기록 보관 기한 */
  adminLogDays: number;
};

export async function runRetention(q: Q, store: LicenseStore, c: RetentionConfig) {
  const result = {
    expiredLicenses: 0,
    deletedAccounts: 0,
    deletedSessions: 0,
    clearedContacts: 0,
    oldRecords: 0,
    orphanFiles: 0,
  };

  // 1) 기한 안에 확인하지 못한 면허 사진: 지우고, 회원은 다시 올릴 수 있게 '제출 전'으로
  const stale = await q.all<{ id: number; user_id: number; file_name: string | null }>(
    `SELECT id, user_id, file_name FROM license_checks
      WHERE status = 'pending' AND created_at < datetime('now', ?)`,
    `-${c.licensePendingDays} days`,
  );
  for (const s of stale) {
    await q.run("UPDATE license_checks SET status = 'expired', file_name = NULL, reviewed_at = datetime('now') WHERE id = ?", s.id);
    await q.run("UPDATE users SET verify_status = 'unverified' WHERE id = ? AND verify_status = 'pending'", s.user_id);
    if (s.file_name && LICENSE_FILE_NAME.test(s.file_name)) await store.remove(s.file_name);
    result.expiredLicenses++;
  }

  // 2) 면허 확인을 마치지 않은 채 오래 둔 계정: 지운다. 운영자, 확인 중인 계정, 글이 하나라도 있는 계정은 건드리지 않는다.
  const since = `-${c.unfinishedAccountDays} days`;
  const unfinished = await q.all<{ id: number }>(
    `SELECT id FROM users
      WHERE is_admin = 0 AND verify_status IN ('unverified', 'rejected')
        AND created_at < datetime('now', ?)
        AND NOT EXISTS (SELECT 1 FROM license_checks lc
                         WHERE lc.user_id = users.id AND COALESCE(lc.reviewed_at, lc.created_at) >= datetime('now', ?))
        AND NOT EXISTS (SELECT 1 FROM reviews WHERE user_id = users.id)
        AND NOT EXISTS (SELECT 1 FROM salaries WHERE user_id = users.id)
        AND NOT EXISTS (SELECT 1 FROM posts WHERE user_id = users.id)
        AND NOT EXISTS (SELECT 1 FROM comments WHERE user_id = users.id)`,
    since,
    since,
  );
  for (const u of unfinished) {
    await deleteUserRows(q, u.id);
    result.deletedAccounts++;
  }

  // 3) 만료된 로그인 세션
  result.deletedSessions = (await q.run("DELETE FROM sessions WHERE expires_at < ?", new Date().toISOString())).changes;

  // 4) 처리가 끝난 권리침해 신고의 연락처
  result.clearedContacts = (
    await q.run(
      `UPDATE reports SET contact = NULL
        WHERE contact IS NOT NULL AND status = 'done' AND resolved_at < datetime('now', ?)`,
      `-${c.rightsContactDays} days`,
    )
  ).changes;

  // 5) 오래된 처리 기록: 처리가 끝난 신고, 결정이 끝난 숨김 기록, 운영자 작업 기록
  const recordSince = `-${c.moderationRecordDays} days`;
  result.oldRecords =
    (await q.run("DELETE FROM reports WHERE status = 'done' AND resolved_at < datetime('now', ?)", recordSince)).changes +
    (await q.run("DELETE FROM takedowns WHERE status <> 'hidden' AND decided_at < datetime('now', ?)", recordSince)).changes +
    (await q.run("DELETE FROM admin_log WHERE created_at < datetime('now', ?)", `-${c.adminLogDays} days`)).changes;

  // 6) 확인 중인 요청에 걸려 있지 않은 사진 파일 (삭제 실패로 남았거나 DB 기록 전에 멈춘 것).
  //    방금 저장하고 아직 DB에 적기 전인 파일은 건드리지 않도록 10분 지난 것만.
  const keep = new Set(
    (
      await q.all<{ file_name: string }>(
        "SELECT file_name FROM license_checks WHERE status = 'pending' AND file_name IS NOT NULL",
      )
    ).map((r) => r.file_name),
  );
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const f of await store.list()) {
    if (!LICENSE_FILE_NAME.test(f.name) || keep.has(f.name) || f.savedAt >= cutoff) continue;
    await store.remove(f.name);
    result.orphanFiles++;
  }
  return result;
}

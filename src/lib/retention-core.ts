// 보관 기한이 지난 개인정보 정리. Next 서버(src/lib/retention.ts)와 scripts/cleanup.mts(순수 Node) 양쪽에서 쓰므로
// node 내장 모듈 말고는 import하지 않는다. 기한은 호출하는 쪽에서 src/lib/constants.ts 값을 넘긴다.
// 여기 규칙을 바꾸면 개인정보처리방침(src/app/privacy/page.tsx)도 함께 고친다.
import type { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export type RetentionConfig = {
  uploadDir: string;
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

const FILE_NAME = /^[a-f0-9]{32}\.(jpg|png|webp|pdf)$/;

function removeFile(dir: string, name: string | null) {
  if (!name || !FILE_NAME.test(name)) return;
  fs.rmSync(path.join(dir, name), { force: true });
}

export function runRetention(db: DatabaseSync, c: RetentionConfig) {
  const result = {
    expiredLicenses: 0,
    deletedAccounts: 0,
    deletedSessions: 0,
    clearedContacts: 0,
    oldRecords: 0,
    orphanFiles: 0,
  };

  // 1) 기한 안에 확인하지 못한 면허 사진: 지우고, 회원은 다시 올릴 수 있게 '제출 전'으로
  const stale = db
    .prepare(
      `SELECT id, user_id, file_name FROM license_checks
        WHERE status = 'pending' AND created_at < datetime('now', ?)`,
    )
    .all(`-${c.licensePendingDays} days`) as { id: number; user_id: number; file_name: string | null }[];
  for (const s of stale) {
    db.prepare("UPDATE license_checks SET status = 'expired', file_name = NULL, reviewed_at = datetime('now') WHERE id = ?").run(s.id);
    db.prepare("UPDATE users SET verify_status = 'unverified' WHERE id = ? AND verify_status = 'pending'").run(s.user_id);
    removeFile(c.uploadDir, s.file_name);
    result.expiredLicenses++;
  }

  // 2) 면허 확인을 마치지 않은 채 오래 둔 계정: 지운다. 운영자, 확인 중인 계정, 글이 하나라도 있는 계정은 건드리지 않는다.
  const since = `-${c.unfinishedAccountDays} days`;
  result.deletedAccounts = Number(
    db
      .prepare(
        `DELETE FROM users
          WHERE is_admin = 0 AND verify_status IN ('unverified', 'rejected')
            AND created_at < datetime('now', ?)
            AND NOT EXISTS (SELECT 1 FROM license_checks lc
                             WHERE lc.user_id = users.id AND COALESCE(lc.reviewed_at, lc.created_at) >= datetime('now', ?))
            AND NOT EXISTS (SELECT 1 FROM reviews WHERE user_id = users.id)
            AND NOT EXISTS (SELECT 1 FROM salaries WHERE user_id = users.id)
            AND NOT EXISTS (SELECT 1 FROM posts WHERE user_id = users.id)
            AND NOT EXISTS (SELECT 1 FROM comments WHERE user_id = users.id)`,
      )
      .run(since, since).changes,
  );

  // 3) 만료된 로그인 세션
  result.deletedSessions = Number(
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString()).changes,
  );

  // 4) 처리가 끝난 권리침해 신고의 연락처
  result.clearedContacts = Number(
    db
      .prepare(
        `UPDATE reports SET contact = NULL
          WHERE contact IS NOT NULL AND status = 'done' AND resolved_at < datetime('now', ?)`,
      )
      .run(`-${c.rightsContactDays} days`).changes,
  );

  // 5) 오래된 처리 기록: 처리가 끝난 신고, 결정이 끝난 숨김 기록, 운영자 작업 기록
  const recordSince = `-${c.moderationRecordDays} days`;
  const changes = (sql: string, since: string) => Number(db.prepare(sql).run(since).changes);
  result.oldRecords =
    changes("DELETE FROM reports WHERE status = 'done' AND resolved_at < datetime('now', ?)", recordSince) +
    changes("DELETE FROM takedowns WHERE status <> 'hidden' AND decided_at < datetime('now', ?)", recordSince) +
    changes("DELETE FROM admin_log WHERE created_at < datetime('now', ?)", `-${c.adminLogDays} days`);

  // 6) 확인 중인 요청에 걸려 있지 않은 사진 파일 (삭제 실패로 남았거나 DB 기록 전에 멈춘 것).
  //    방금 저장하고 아직 DB에 적기 전인 파일은 건드리지 않도록 10분 지난 것만.
  if (fs.existsSync(c.uploadDir)) {
    const keep = new Set(
      (db.prepare("SELECT file_name FROM license_checks WHERE status = 'pending' AND file_name IS NOT NULL").all() as {
        file_name: string;
      }[]).map((r) => r.file_name),
    );
    const cutoff = Date.now() - 10 * 60 * 1000;
    for (const name of fs.readdirSync(c.uploadDir)) {
      if (!FILE_NAME.test(name) || keep.has(name)) continue;
      const stat = fs.statSync(path.join(c.uploadDir, name), { throwIfNoEntry: false });
      if (stat && stat.mtimeMs < cutoff) {
        removeFile(c.uploadDir, name);
        result.orphanFiles++;
      }
    }
  }
  return result;
}

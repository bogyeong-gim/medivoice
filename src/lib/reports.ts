import "server-only";
import { all, db, get, type Q } from "./db";
import type { ReportTarget } from "./constants";

/** 신고 대상(리뷰·글·댓글)의 요약. 운영자 화면과 권리침해 신고에서 쓴다. */
export type TargetInfo = {
  type: ReportTarget;
  id: number;
  author_id: number;
  author: string;
  /** 이 대상을 볼 수 있는 주소 */
  url: string;
  title: string;
  body: string;
  hidden_at: string | null;
  created_at: string;
};

export function isReportTarget(v: unknown): v is ReportTarget {
  return v === "review" || v === "post" || v === "comment";
}

export async function getTarget(type: ReportTarget, id: number): Promise<TargetInfo | null> {
  if (type === "review") {
    const r = await get<{ id: number; user_id: number; author: string; hospital_id: number; hospital: string; title: string; pros: string; cons: string; hidden_at: string | null; created_at: string }>(
      `SELECT r.id, r.user_id, u.nickname AS author, r.hospital_id, h.name AS hospital, r.title, r.pros, r.cons, r.hidden_at, r.created_at
         FROM reviews r JOIN users u ON u.id = r.user_id JOIN hospitals h ON h.id = r.hospital_id WHERE r.id = ?`,
      id,
    );
    return r
      ? {
          type,
          id,
          author_id: r.user_id,
          author: r.author,
          url: `/hospitals/${r.hospital_id}#review-${r.id}`,
          title: `[${r.hospital}] ${r.title}`,
          body: `장점: ${r.pros}\n단점: ${r.cons}`,
          hidden_at: r.hidden_at,
          created_at: r.created_at,
        }
      : null;
  }
  if (type === "post") {
    const p = await get<{ id: number; user_id: number; author: string; title: string; body: string; hidden_at: string | null; created_at: string }>(
      `SELECT p.id, p.user_id, u.nickname AS author, p.title, p.body, p.hidden_at, p.created_at
         FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
      id,
    );
    return p
      ? { type, id, author_id: p.user_id, author: p.author, url: `/community/post/${p.id}`, title: p.title, body: p.body, hidden_at: p.hidden_at, created_at: p.created_at }
      : null;
  }
  const c = await get<{ id: number; user_id: number; author: string; post_id: number; post_title: string; body: string; hidden_at: string | null; created_at: string }>(
    `SELECT c.id, c.user_id, u.nickname AS author, c.post_id, p.title AS post_title, c.body, c.hidden_at, c.created_at
       FROM comments c JOIN users u ON u.id = c.user_id JOIN posts p ON p.id = c.post_id WHERE c.id = ?`,
    id,
  );
  return c
    ? {
        type,
        id,
        author_id: c.user_id,
        author: c.author,
        url: `/community/post/${c.post_id}#comment-${c.id}`,
        title: `‘${c.post_title}’의 댓글`,
        body: c.body,
        hidden_at: c.hidden_at,
        created_at: c.created_at,
      }
    : null;
}

/** 권리침해 신고에 붙여 넣은 주소에서 대상을 찾는다. 예: /hospitals/3#review-12, /community/post/5#comment-9 */
export function targetFromUrl(raw: string): { type: ReportTarget; id: number } | null {
  const s = raw.trim();
  let m = /#review-(\d+)/.exec(s);
  if (m) return { type: "review", id: Number(m[1]) };
  m = /#comment-(\d+)/.exec(s);
  if (m) return { type: "comment", id: Number(m[1]) };
  m = /\/community\/post\/(\d+)/.exec(s);
  if (m) return { type: "post", id: Number(m[1]) };
  return null;
}

/** 표 이름은 사용자 입력이 아니라 이 표에서만 고른다. */
export const TARGET_TABLE: Record<ReportTarget, string> = { review: "reviews", post: "posts", comment: "comments" };

export type ReportRow = {
  id: number;
  kind: "member" | "rights";
  reason: string;
  detail: string | null;
  contact: string | null;
  created_at: string;
};

/** 운영자 화면: 처리 전 신고를 대상별로 묶는다. 대상이 이미 지워졌으면 빼고 돌려준다(호출하는 쪽에서 닫음). */
export async function openReportGroups() {
  const keys = await all<{ target_type: ReportTarget; target_id: number; first_at: string }>(
    `SELECT target_type, target_id, MIN(created_at) AS first_at FROM reports
      WHERE status = 'open' GROUP BY target_type, target_id ORDER BY first_at`,
  );
  return Promise.all(
    keys.map(async (k) => ({
      type: k.target_type,
      id: k.target_id,
      target: await getTarget(k.target_type, k.target_id),
      reports: await all<ReportRow>(
        `SELECT id, kind, reason, detail, contact, created_at FROM reports
          WHERE status = 'open' AND target_type = ? AND target_id = ? ORDER BY id`,
        k.target_type,
        k.target_id,
      ),
    })),
  );
}

export async function openReportCount() {
  const row = await get<{ n: number }>(
    "SELECT COUNT(*) AS n FROM (SELECT 1 FROM reports WHERE status = 'open' GROUP BY target_type, target_id)",
  );
  return row?.n ?? 0;
}

export type Takedown = {
  id: number;
  target_type: ReportTarget;
  target_id: number;
  author_id: number | null;
  reason: string;
  status: "hidden" | "restored" | "deleted";
  hidden_at: string;
  review_by: string;
  objection: string | null;
  objection_at: string | null;
  decided_at: string | null;
};

const TAKEDOWN_COLS =
  "id, target_type, target_id, author_id, reason, status, hidden_at, review_by, objection, objection_at, decided_at";

/** 숨긴 대상의 현재 임시조치 (작성자에게 이유와 이의제기 폼을 보여줄 때). */
export async function activeTakedown(type: ReportTarget, id: number, q: Q = db) {
  return q.get<Takedown>(
    `SELECT ${TAKEDOWN_COLS} FROM takedowns WHERE target_type = ? AND target_id = ? AND status = 'hidden' ORDER BY id DESC LIMIT 1`,
    type,
    id,
  );
}

export async function getTakedown(id: number, q: Q = db) {
  return q.get<Takedown>(`SELECT ${TAKEDOWN_COLS} FROM takedowns WHERE id = ?`, id);
}

/** 운영자 화면: 숨겨 둔 글. 기한이 가까운 것부터. */
export async function hiddenTakedowns() {
  const rows = await all<Takedown>(`SELECT ${TAKEDOWN_COLS} FROM takedowns WHERE status = 'hidden' ORDER BY review_by`);
  return Promise.all(rows.map(async (t) => ({ ...t, target: await getTarget(t.target_type, t.target_id) })));
}

/** 운영자 화면: 최근 결정한 기록. 지운 글은 내용 없이 기록만 남는다. */
export async function recentTakedownDecisions(limit = 20) {
  return all<Takedown & { decider: string | null }>(
    `SELECT t.${TAKEDOWN_COLS.split(", ").join(", t.")}, u.nickname AS decider
       FROM takedowns t LEFT JOIN users u ON u.id = t.decided_by
      WHERE t.status IN ('restored', 'deleted') ORDER BY t.decided_at DESC, t.id DESC LIMIT ?`,
    limit,
  );
}

/**
 * 글이 지워질 때(삭제 결정, 탈퇴) 그 글에 걸린 열린 신고와 숨김 기록을 닫는다.
 * SQLite는 마지막 번호의 글을 지우면 그 번호를 새 글에 다시 쓰므로, 닫지 않으면 같은 번호로 올라온 새 글에 옛 신고가 붙는다.
 * idsSql은 이 파일 안에서 정한 SELECT 문이다 (사용자 입력이 아님).
 * 지우는 일과 한 묶음(transaction)으로 처리하려면 그 묶음의 q를 넘긴다.
 */
async function closeRecordsWhere(q: Q, type: ReportTarget, idsSql: string, params: number[]) {
  await q.run(
    `UPDATE reports SET status = 'done', resolved_at = datetime('now')
      WHERE status = 'open' AND target_type = ? AND target_id IN (${idsSql})`,
    type,
    ...params,
  );
  await q.run(
    `UPDATE takedowns SET status = 'deleted', decided_at = datetime('now')
      WHERE status = 'hidden' AND target_type = ? AND target_id IN (${idsSql})`,
    type,
    ...params,
  );
}

/** 글 하나(와 커뮤니티 글이면 딸린 댓글)를 지우기 직전에 부른다. */
export async function closeRecordsOfTarget(type: ReportTarget, id: number, q: Q = db) {
  await closeRecordsWhere(q, type, "SELECT ?", [id]);
  if (type === "post") await closeRecordsWhere(q, "comment", "SELECT id FROM comments WHERE post_id = ?", [id]);
}

/** 회원을 지우기 직전에 부른다. 그 회원의 리뷰·글·댓글과, 그 회원 글에 달린 다른 사람 댓글까지. */
export async function closeRecordsOfUser(userId: number, q: Q = db) {
  await closeRecordsWhere(q, "review", "SELECT id FROM reviews WHERE user_id = ?", [userId]);
  await closeRecordsWhere(q, "post", "SELECT id FROM posts WHERE user_id = ?", [userId]);
  await closeRecordsWhere(
    q,
    "comment",
    "SELECT id FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)",
    [userId, userId],
  );
}

/**
 * 신고된 글이 그사이 지워졌으면(작성자 탈퇴 등) 그 신고를 닫고, 숨겨 두던 기록은 '지움'으로 마친다.
 * 운영자 화면을 열 때 실행.
 */
export async function closeOrphanReports() {
  for (const [type, table] of Object.entries(TARGET_TABLE)) {
    await db.run(
      `UPDATE reports SET status = 'done', resolved_at = datetime('now')
        WHERE status = 'open' AND target_type = ? AND target_id NOT IN (SELECT id FROM ${table})`,
      type,
    );
    await db.run(
      `UPDATE takedowns SET status = 'deleted', decided_at = datetime('now')
        WHERE status = 'hidden' AND target_type = ? AND target_id NOT IN (SELECT id FROM ${table})`,
      type,
    );
  }
}

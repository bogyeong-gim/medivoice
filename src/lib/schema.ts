// 이 파일은 Next 서버와 scripts/*.mts(순수 Node) 양쪽에서 사용하므로 node 내장 모듈과 타입 말고는 import하지 않는다.
import type { Client } from "@libsql/client";
import path from "node:path";

/**
 * 스키마 버전. SCHEMA나 ADDED_COLUMNS를 바꾸면 1 올린다.
 * 서버는 시작할 때 이 값만 확인하고, DB에 적힌 버전이 낮을 때만 아래 스키마를 다시 적용한다.
 */
export const SCHEMA_VERSION = 1;

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  nickname TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  profession TEXT NOT NULL,
  career_years INTEGER NOT NULL DEFAULT 0,
  region TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0,
  -- 면허 확인 상태: unverified(제출 전·취소) | pending(확인 중) | approved(가입 완료) | rejected(반려)
  verify_status TEXT NOT NULL DEFAULT 'unverified',
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 면허 확인 요청. 면허 사진은 data/license-uploads 에 잠시 두고, 승인·반려·취소하면 지운 뒤 file_name을 비운다.
-- 이름·면허번호처럼 사진 속에 있는 정보는 어디에도 옮겨 적지 않는다.
CREATE TABLE IF NOT EXISTS license_checks (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profession TEXT NOT NULL,
  file_name TEXT,
  file_type TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | approved | rejected | canceled
  reject_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_license_checks_status ON license_checks(status, id);
CREATE INDEX IF NOT EXISTS idx_license_checks_user ON license_checks(user_id, id);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hospitals (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  region TEXT NOT NULL,
  address TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (name, region)
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  hospital_id INTEGER NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profession TEXT NOT NULL,
  status TEXT NOT NULL,
  -- 항목 5개의 평균(소수 첫째 자리, 예: 3.4). INTEGER 칼럼이어도 SQLite는 소수를 그대로 저장한다.
  rating_overall INTEGER NOT NULL CHECK (rating_overall BETWEEN 1 AND 5),
  rating_pay INTEGER NOT NULL CHECK (rating_pay BETWEEN 1 AND 5),
  rating_worklife INTEGER NOT NULL CHECK (rating_worklife BETWEEN 1 AND 5),
  rating_culture INTEGER NOT NULL CHECK (rating_culture BETWEEN 1 AND 5),
  rating_growth INTEGER NOT NULL CHECK (rating_growth BETWEEN 1 AND 5),
  rating_management INTEGER NOT NULL CHECK (rating_management BETWEEN 1 AND 5),
  title TEXT NOT NULL,
  pros TEXT NOT NULL,
  cons TEXT NOT NULL,
  advice TEXT,
  recommend INTEGER,
  leave_usage TEXT,
  parental_leave TEXT,
  overtime TEXT,
  team_climate TEXT,
  show_profession INTEGER NOT NULL DEFAULT 1,
  hidden_at TEXT, -- 신고를 받아 운영자가 숨긴 시각 (NULL이면 보임). 자세한 내용은 takedowns
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_reviews_hospital ON reviews(hospital_id);

CREATE TABLE IF NOT EXISTS salaries (
  id INTEGER PRIMARY KEY,
  hospital_id INTEGER REFERENCES hospitals(id) ON DELETE SET NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profession TEXT NOT NULL,
  career_years INTEGER NOT NULL,
  region TEXT NOT NULL,
  hospital_type TEXT NOT NULL,
  annual_salary INTEGER NOT NULL,
  incentive_type TEXT NOT NULL,
  per_case_incentive INTEGER,
  weekly_hours INTEGER,
  daily_patients INTEGER,
  benefits TEXT,
  benefit_items TEXT,
  base_year INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_salaries_prof ON salaries(profession, career_years);

CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  board TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  hidden_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_posts_board ON posts(board, id DESC);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  hidden_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);

CREATE TABLE IF NOT EXISTS post_likes (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, user_id)
);

-- 신고. target_type: review | post | comment
-- 회원 신고는 reporter_id, 회원이 아닌 사람(병원 등)의 권리침해 신고는 reporter_id 없이 contact(연락받을 이메일)를 받는다.
-- contact는 처리 결과를 알린 뒤 30일이 지나면 지운다 (src/lib/retention.ts).
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id INTEGER NOT NULL,
  reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'member', -- member: 회원 신고 | rights: 권리침해 신고
  reason TEXT NOT NULL,
  detail TEXT,
  contact TEXT,
  status TEXT NOT NULL DEFAULT 'open', -- open | done
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT,
  UNIQUE (target_type, target_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, target_type, target_id);

-- 운영자가 신고를 보고 글을 숨긴 기록(임시조치). 숨긴 뒤 30일(review_by) 안에 다시 보이기나 삭제를 정한다.
-- 작성자는 그동안 이의를 제기할 수 있다. 삭제하면 글은 지우고 이 기록만 남긴다.
CREATE TABLE IF NOT EXISTS takedowns (
  id INTEGER PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id INTEGER NOT NULL,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'hidden', -- hidden | restored | deleted
  hidden_at TEXT NOT NULL DEFAULT (datetime('now')),
  review_by TEXT NOT NULL,
  objection TEXT,
  objection_at TEXT,
  decided_at TEXT,
  decided_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_takedowns_target ON takedowns(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_takedowns_status ON takedowns(status, review_by);

-- 운영자 작업 기록. 개인정보(면허 사진 등)를 다루는 운영자의 접속·처리 기록을 남긴다 (개인정보의 안전성 확보조치 기준).
-- 회원 쪽 기록이 아니라 운영자 쪽 기록이다. 운영자 계정이 지워져도 남도록 외래 키 없이 닉네임도 함께 적는다.
CREATE TABLE IF NOT EXISTS admin_log (
  id INTEGER PRIMARY KEY,
  admin_id INTEGER NOT NULL,
  admin_name TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_admin_log_created ON admin_log(created_at);
`;

/** 개발용 면허 사진 임시 보관함 (운영에서는 Vercel Blob). 웹에서 바로 열리지 않는 곳(git에서도 제외된 data/ 아래)에 둔다. */
export function defaultLicenseUploadDir() {
  return process.env.LICENSE_UPLOAD_DIR ?? path.join(process.cwd(), "data", "license-uploads");
}

/**
 * 처음 스키마 이후에 추가된 컬럼. CREATE TABLE IF NOT EXISTS는 이미 있는 테이블을 바꾸지 않으므로
 * 기존 DB에는 ALTER TABLE로 붙인다. 새 DB는 위 SCHEMA에 이미 포함되어 있다.
 */
const ADDED_COLUMNS: [table: string, column: string, ddl: string][] = [
  ["reviews", "recommend", "recommend INTEGER"],
  ["reviews", "leave_usage", "leave_usage TEXT"],
  ["reviews", "parental_leave", "parental_leave TEXT"],
  ["reviews", "overtime", "overtime TEXT"],
  ["reviews", "show_profession", "show_profession INTEGER NOT NULL DEFAULT 1"],
  ["reviews", "team_climate", "team_climate TEXT"],
  ["salaries", "benefit_items", "benefit_items TEXT"],
  // 면허 확인 기능보다 먼저 만든 계정은 '제출 전'으로 시작해 면허 확인을 거쳐야 한다.
  ["users", "verify_status", "verify_status TEXT NOT NULL DEFAULT 'unverified'"],
  ["users", "verified_at", "verified_at TEXT"],
  // 신고를 받아 숨긴 글
  ["reviews", "hidden_at", "hidden_at TEXT"],
  ["posts", "hidden_at", "hidden_at TEXT"],
  ["comments", "hidden_at", "hidden_at TEXT"],
];

/** DB를 SCHEMA_VERSION에 맞춘다. 이미 맞으면 질의 한 번으로 끝난다. 여러 서버가 동시에 실행해도 안전하다. */
export async function ensureSchema(db: Client) {
  try {
    const r = await db.execute("SELECT value FROM meta WHERE key = 'schema_version'");
    if (Number(r.rows[0]?.value) >= SCHEMA_VERSION) return;
  } catch {
    // 처음 만드는 DB (meta 표가 아직 없다)
  }
  try {
    // 로컬 파일 DB만 해당. Turso는 직접 관리하므로 거절해도 괜찮다.
    await db.execute("PRAGMA journal_mode = WAL");
  } catch {}
  await db.executeMultiple(SCHEMA);
  for (const table of new Set(ADDED_COLUMNS.map(([t]) => t))) {
    const cols = (await db.execute(`PRAGMA table_info(${table})`)).rows.map((r) => String(r.name));
    for (const [t, column, ddl] of ADDED_COLUMNS) {
      if (t !== table || cols.includes(column)) continue;
      try {
        await db.execute(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
      } catch (e) {
        // 다른 서버가 먼저 붙였으면 괜찮다.
        if (!String(e).includes("duplicate column")) throw e;
      }
    }
  }
  await db.execute({
    sql: "INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    args: [String(SCHEMA_VERSION)],
  });
}

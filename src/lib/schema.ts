// 이 파일은 Next 서버와 scripts/seed.ts(순수 Node) 양쪽에서 사용하므로 다른 모듈을 import하지 않는다.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export const SCHEMA = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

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
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_posts_board ON posts(board, id DESC);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);

CREATE TABLE IF NOT EXISTS post_likes (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, user_id)
);
`;

export function defaultDbPath() {
  return process.env.DB_PATH ?? path.join(process.cwd(), "data", "medivoice.db");
}

/** 면허 사진 임시 보관함. 웹에서 바로 열리지 않는 곳(git에서도 제외된 data/ 아래)에 둔다. */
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
];

function migrate(db: DatabaseSync) {
  for (const [table, column, ddl] of ADDED_COLUMNS) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}

export function openDb(dbPath = defaultDbPath()): DatabaseSync {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  // next build는 여러 워커가 동시에 DB를 열기 때문에, 잠겨 있으면 바로 실패하지 않고 잠시 기다린다.
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);
  migrate(db);
  return db;
}

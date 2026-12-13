import "server-only";
import { all, get } from "./db";
import { BENEFIT_ITEMS, POLICY_FIELDS, type BenefitItem, type PolicyKey, type PolicyTone } from "./constants";

// ---------- 병원 ----------

export type HospitalListItem = {
  id: number;
  name: string;
  type: string;
  region: string;
  /** 출퇴근 거리를 가늠할 수 있도록 목록에 구·동까지 보여준다 */
  address: string | null;
  review_count: number;
  salary_count: number;
  avg_rating: number | null;
  recommend_rate: number | null;
};

export async function searchHospitals(f: { q?: string; region?: string; type?: string }, limit = 50) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  // 채용공고의 병원 이름은 띄어쓰기가 제각각이라 공백을 무시하고, 동네(주소)로도 찾을 수 있게 한다.
  const q = f.q?.replace(/\s+/g, "");
  if (q) {
    where.push("(REPLACE(h.name, ' ', '') LIKE ? OR REPLACE(IFNULL(h.address, ''), ' ', '') LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  if (f.region) {
    where.push("h.region = ?");
    params.push(f.region);
  }
  if (f.type) {
    where.push("h.type = ?");
    params.push(f.type);
  }
  return all<HospitalListItem>(
    `SELECT h.id, h.name, h.type, h.region, h.address,
            (SELECT COUNT(*) FROM reviews r WHERE r.hospital_id = h.id AND r.hidden_at IS NULL) AS review_count,
            (SELECT COUNT(*) FROM salaries s WHERE s.hospital_id = h.id) AS salary_count,
            (SELECT AVG(rating_overall) FROM reviews r WHERE r.hospital_id = h.id AND r.hidden_at IS NULL) AS avg_rating,
            (SELECT AVG(recommend) FROM reviews r WHERE r.hospital_id = h.id AND r.hidden_at IS NULL) AS recommend_rate
       FROM hospitals h
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY review_count DESC, h.name
      LIMIT ?`,
    ...params,
    limit,
  );
}

export type Hospital = { id: number; name: string; type: string; region: string; address: string | null };

export async function getHospital(id: number) {
  return get<Hospital>("SELECT id, name, type, region, address FROM hospitals WHERE id = ?", id);
}

export async function listHospitalOptions() {
  return all<{ id: number; name: string; region: string }>("SELECT id, name, region FROM hospitals ORDER BY name");
}

export type RatingSummary = {
  count: number;
  overall: number | null;
  pay: number | null;
  worklife: number | null;
  culture: number | null;
  growth: number | null;
  management: number | null;
  /** 추천 응답 중 '추천'의 비율 (0~1). 응답이 없으면 null */
  recommend_rate: number | null;
  /** 추천 여부에 답한 사람 수 */
  recommend_count: number;
  /** 그중 '추천'이라고 답한 사람 수 */
  recommend_yes: number;
  /** 가장 최근 리뷰 작성 시각. 리뷰가 없으면 null */
  latest: string | null;
};

export async function getRatingSummary(hospitalId: number) {
  return (await get<RatingSummary>(
    `SELECT COUNT(*) AS count, AVG(rating_overall) AS overall, AVG(rating_pay) AS pay,
            AVG(rating_worklife) AS worklife, AVG(rating_culture) AS culture,
            AVG(rating_growth) AS growth, AVG(rating_management) AS management,
            AVG(recommend) AS recommend_rate, COUNT(recommend) AS recommend_count,
            IFNULL(SUM(recommend), 0) AS recommend_yes, MAX(created_at) AS latest
       FROM reviews WHERE hospital_id = ? AND hidden_at IS NULL`,
    hospitalId,
  ))!;
}

/** 홈 첫 화면의 근거 줄: 전체 리뷰·연봉 수와 마지막으로 등록된 시각 */
export async function siteStats() {
  return (await get<{ reviews: number; salaries: number; updated_at: string | null }>(
    `SELECT (SELECT COUNT(*) FROM reviews WHERE hidden_at IS NULL) AS reviews,
            (SELECT COUNT(*) FROM salaries) AS salaries,
            (SELECT MAX(created_at) FROM (SELECT created_at FROM reviews WHERE hidden_at IS NULL UNION ALL SELECT created_at FROM salaries))
              AS updated_at`,
  ))!;
}

export type PolicyDistribution = {
  key: PolicyKey;
  label: string;
  short: string;
  total: number;
  counts: { value: string; tone: PolicyTone; count: number }[];
};

/** 근무 환경 체크 응답 분포. 기능 추가 전에 작성된 리뷰(NULL)는 세지 않는다. */
export async function getPolicySummary(hospitalId: number): Promise<PolicyDistribution[]> {
  // 컬럼 이름은 사용자 입력이 아니라 상수(POLICY_FIELDS의 key)에서 온다.
  const rows = await all<Record<PolicyKey, string | null>>(
    `SELECT ${POLICY_FIELDS.map((f) => f.key).join(", ")} FROM reviews WHERE hospital_id = ? AND hidden_at IS NULL`,
    hospitalId,
  );
  return POLICY_FIELDS.map((f) => {
    const counts = f.options.map((o) => ({ ...o, count: rows.filter((r) => r[f.key] === o.value).length }));
    return { key: f.key, label: f.label, short: f.short, total: counts.reduce((sum, c) => sum + c.count, 0), counts };
  });
}

export type Review = {
  id: number;
  /** 작성자가 직종을 숨겼으면 '직종 비공개' */
  profession: string;
  status: string;
  rating_overall: number;
  recommend: number | null;
  team_climate: string | null;
  leave_usage: string | null;
  parental_leave: string | null;
  overtime: string | null;
  title: string;
  pros: string;
  cons: string;
  advice: string | null;
  created_at: string;
  /** 신고를 받아 숨긴 시각. 숨긴 리뷰는 내용이 빈 문자열로 온다 */
  hidden_at: string | null;
  /** 보는 사람이 쓴 리뷰인지 (1/0). 리뷰 작성자 계정은 화면 코드로 넘기지 않고 이 값만 쓴다 */
  is_mine: number;
};

// 숨긴 직종은 SQL에서 가려서 화면 쪽 코드로 원래 값이 넘어가지 않게 한다.
// 신고로 숨긴 리뷰는 내용도 SQL에서 비운다.
const REVIEW_COLUMNS = `
  r.id, CASE WHEN r.show_profession = 1 THEN r.profession ELSE '직종 비공개' END AS profession,
  r.status, r.rating_overall, r.recommend, r.team_climate, r.leave_usage, r.parental_leave, r.overtime,
  CASE WHEN r.hidden_at IS NULL THEN r.title ELSE '' END AS title,
  CASE WHEN r.hidden_at IS NULL THEN r.pros ELSE '' END AS pros,
  CASE WHEN r.hidden_at IS NULL THEN r.cons ELSE '' END AS cons,
  CASE WHEN r.hidden_at IS NULL THEN r.advice END AS advice,
  r.created_at, r.hidden_at`;

/** viewerId: 지금 보는 회원 (내 리뷰에 신고 버튼을 숨기고, 숨긴 내 리뷰에 이의 제기 폼을 보여줄 때). 비회원은 0 */
export async function listReviews(hospitalId: number, viewerId = 0) {
  return all<Review>(
    `SELECT ${REVIEW_COLUMNS}, (r.user_id = ?) AS is_mine FROM reviews r WHERE r.hospital_id = ? ORDER BY r.id DESC`,
    viewerId,
    hospitalId,
  );
}

export async function hasReviewed(hospitalId: number, userId: number) {
  return !!(await get("SELECT 1 FROM reviews WHERE hospital_id = ? AND user_id = ?", hospitalId, userId));
}

export async function recentReviews(limit = 5) {
  return all<Review & { hospital_id: number; hospital_name: string; hospital_type: string }>(
    `SELECT ${REVIEW_COLUMNS}, 0 AS is_mine, h.id AS hospital_id, h.name AS hospital_name, h.type AS hospital_type
       FROM reviews r JOIN hospitals h ON h.id = r.hospital_id
      WHERE r.hidden_at IS NULL
      ORDER BY r.id DESC LIMIT ?`,
    limit,
  );
}

// ---------- 연봉 ----------

export type SalaryRow = {
  id: number;
  hospital_id: number | null;
  hospital_name: string | null;
  profession: string;
  career_years: number;
  region: string;
  hospital_type: string;
  annual_salary: number;
  incentive_type: string;
  per_case_incentive: number | null;
  weekly_hours: number | null;
  daily_patients: number | null;
  /** 그 밖의 복지 (자유 입력) */
  benefits: string | null;
  /** 체크한 처우·복지. 기능 추가 전에 등록된 연봉은 null (응답 없음) */
  benefit_items: BenefitItem[] | null;
  base_year: number;
};

const SALARY_SELECT = `
  SELECT s.id, s.hospital_id, h.name AS hospital_name, s.profession, s.career_years, s.region, s.hospital_type,
         s.annual_salary, s.incentive_type, s.per_case_incentive, s.weekly_hours, s.daily_patients,
         s.benefits, s.benefit_items, s.base_year
    FROM salaries s LEFT JOIN hospitals h ON h.id = s.hospital_id`;

function parseBenefitItems(raw: unknown): BenefitItem[] | null {
  if (typeof raw !== "string") return null;
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? BENEFIT_ITEMS.filter((b) => list.includes(b)) : null;
  } catch {
    return null;
  }
}

async function salaryRows(sql: string, ...params: (string | number)[]): Promise<SalaryRow[]> {
  return (await all<Omit<SalaryRow, "benefit_items"> & { benefit_items: string | null }>(sql, ...params)).map((r) => ({
    ...r,
    benefit_items: parseBenefitItems(r.benefit_items),
  }));
}

export type BenefitSummary = { total: number; items: { item: BenefitItem; count: number }[] };

/** 처우·복지 체크 응답 수와 항목별 체크 수. 응답이 없던 예전 연봉(null)은 세지 않는다. */
export function benefitSummary(rows: SalaryRow[]): BenefitSummary {
  const answered = rows.flatMap((r) => (r.benefit_items ? [r.benefit_items] : []));
  return {
    total: answered.length,
    items: BENEFIT_ITEMS.map((item) => ({ item, count: answered.filter((a) => a.includes(item)).length })),
  };
}

export async function listSalaries(f: { profession?: string; region?: string; hospitalType?: string }) {
  const where: string[] = [];
  const params: string[] = [];
  if (f.profession) {
    where.push("s.profession = ?");
    params.push(f.profession);
  }
  if (f.region) {
    where.push("s.region = ?");
    params.push(f.region);
  }
  if (f.hospitalType) {
    where.push("s.hospital_type = ?");
    params.push(f.hospitalType);
  }
  return salaryRows(
    `${SALARY_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY s.id DESC`,
    ...params,
  );
}

export async function listHospitalSalaries(hospitalId: number) {
  return salaryRows(`${SALARY_SELECT} WHERE s.hospital_id = ? ORDER BY s.career_years`, hospitalId);
}

export type SalaryStat = { count: number; avg: number; median: number; min: number; max: number };

export function salaryStat(values: number[]): SalaryStat | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  return {
    count: sorted.length,
    avg: Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length),
    median,
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
}

export async function salaryByProfession() {
  return all<{ profession: string; count: number; avg: number }>(
    `SELECT profession, COUNT(*) AS count, CAST(ROUND(AVG(annual_salary)) AS INTEGER) AS avg
       FROM salaries GROUP BY profession ORDER BY count DESC`,
  );
}

// ---------- 커뮤니티 ----------

export type PostListItem = {
  id: number;
  board: string;
  title: string;
  author: string;
  profession: string;
  views: number;
  created_at: string;
  comment_count: number;
  like_count: number;
};

const POST_LIST_SELECT = `
  SELECT p.id, p.board, p.title, u.nickname AS author, u.profession, p.views, p.created_at,
         (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.hidden_at IS NULL) AS comment_count,
         (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS like_count
    FROM posts p JOIN users u ON u.id = p.user_id`;

// 신고로 숨긴 글은 목록에 넣지 않는다 (글 주소로 들어오면 숨겼다는 안내가 보인다).
export async function listPosts(board: string | null, limit = 30, offset = 0) {
  return board
    ? all<PostListItem>(
        `${POST_LIST_SELECT} WHERE p.board = ? AND p.hidden_at IS NULL ORDER BY p.id DESC LIMIT ? OFFSET ?`,
        board,
        limit,
        offset,
      )
    : all<PostListItem>(`${POST_LIST_SELECT} WHERE p.hidden_at IS NULL ORDER BY p.id DESC LIMIT ? OFFSET ?`, limit, offset);
}

export async function countPosts(board: string) {
  return (await get<{ n: number }>("SELECT COUNT(*) AS n FROM posts WHERE board = ? AND hidden_at IS NULL", board))!.n;
}

/** 최근 30일 글 중 좋아요·댓글이 많은 글 */
export async function hotPosts(limit = 8) {
  return all<PostListItem>(
    `SELECT * FROM (${POST_LIST_SELECT} WHERE p.created_at >= datetime('now', '-30 days') AND p.hidden_at IS NULL)
      ORDER BY like_count * 3 + comment_count * 2 + views / 20 DESC, id DESC LIMIT ?`,
    limit,
  );
}

export type PostDetail = PostListItem & { body: string; user_id: number; hidden_at: string | null };

/** 숨긴 글은 제목·내용을 비워서 돌려준다. */
export async function getPost(id: number) {
  return get<PostDetail>(
    `SELECT p.id, p.board, CASE WHEN p.hidden_at IS NULL THEN p.title ELSE '' END AS title,
            CASE WHEN p.hidden_at IS NULL THEN p.body ELSE '' END AS body,
            p.user_id, u.nickname AS author, u.profession, p.views, p.created_at, p.hidden_at,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.hidden_at IS NULL) AS comment_count,
            (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS like_count
       FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
    id,
  );
}

export async function listComments(postId: number) {
  return all<{
    id: number;
    body: string;
    author: string;
    profession: string;
    created_at: string;
    user_id: number;
    hidden_at: string | null;
  }>(
    `SELECT c.id, CASE WHEN c.hidden_at IS NULL THEN c.body ELSE '' END AS body, u.nickname AS author, u.profession,
            c.created_at, c.user_id, c.hidden_at
       FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? ORDER BY c.id`,
    postId,
  );
}

export async function hasLiked(postId: number, userId: number) {
  return !!(await get("SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?", postId, userId));
}

// ---------- 내 활동 ----------

/** 탈퇴 화면: 계정과 함께 지워질 것의 개수 */
export async function myContentCounts(userId: number) {
  return (await get<{ reviews: number; salaries: number; posts: number; comments: number }>(
    `SELECT (SELECT COUNT(*) FROM reviews WHERE user_id = ?) AS reviews,
            (SELECT COUNT(*) FROM salaries WHERE user_id = ?) AS salaries,
            (SELECT COUNT(*) FROM posts WHERE user_id = ?) AS posts,
            (SELECT COUNT(*) FROM comments WHERE user_id = ?) AS comments`,
    userId,
    userId,
    userId,
    userId,
  ))!;
}

export async function myActivity(userId: number) {
  const [posts, reviews, salaries] = await Promise.all([
    all<{ id: number; title: string; board: string; created_at: string; hidden_at: string | null }>(
      "SELECT id, title, board, created_at, hidden_at FROM posts WHERE user_id = ? ORDER BY id DESC LIMIT 20",
      userId,
    ),
    all<{
      id: number;
      title: string;
      hospital_id: number;
      hospital_name: string;
      created_at: string;
      hidden_at: string | null;
    }>(
      `SELECT r.id, r.title, r.hospital_id, h.name AS hospital_name, r.created_at, r.hidden_at
         FROM reviews r JOIN hospitals h ON h.id = r.hospital_id WHERE r.user_id = ? ORDER BY r.id DESC`,
      userId,
    ),
    all<{ id: number; profession: string; annual_salary: number; base_year: number; hospital_name: string | null }>(
      `SELECT s.id, s.profession, s.annual_salary, s.base_year, h.name AS hospital_name
         FROM salaries s LEFT JOIN hospitals h ON h.id = s.hospital_id WHERE s.user_id = ? ORDER BY s.id DESC`,
      userId,
    ),
  ]);
  return { posts, reviews, salaries };
}

// ---------- 면허 확인 ----------

export type LicenseCheck = {
  id: number;
  user_id: number;
  profession: string;
  file_name: string | null;
  file_type: string | null;
  status: "pending" | "approved" | "rejected" | "canceled" | "expired";
  reject_reason: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const CHECK_COLS = "c.id, c.user_id, c.profession, c.file_name, c.file_type, c.status, c.reject_reason, c.created_at, c.reviewed_at";

/** 회원의 가장 최근 확인 요청 (면허 확인 화면에 상태·반려 이유를 보여줄 때). */
export async function latestLicenseCheck(userId: number) {
  return get<LicenseCheck>(`SELECT ${CHECK_COLS} FROM license_checks c WHERE c.user_id = ? ORDER BY c.id DESC LIMIT 1`, userId);
}

export async function getLicenseCheck(id: number) {
  return get<LicenseCheck>(`SELECT ${CHECK_COLS} FROM license_checks c WHERE c.id = ?`, id);
}

/** 운영자 화면: 확인을 기다리는 요청, 먼저 들어온 순서. */
export async function pendingLicenseChecks() {
  return all<LicenseCheck & { nickname: string; career_years: number }>(
    `SELECT ${CHECK_COLS}, u.nickname, u.career_years
       FROM license_checks c JOIN users u ON u.id = c.user_id
      WHERE c.status = 'pending' ORDER BY c.id`,
  );
}

export async function pendingLicenseCount() {
  return (await get<{ n: number }>("SELECT COUNT(*) AS n FROM license_checks WHERE status = 'pending'"))?.n ?? 0;
}

/** 운영자 화면: 최근 처리한 요청. 사진은 이미 지워져 기록만 남는다. */
export async function recentLicenseDecisions(limit = 20) {
  return all<LicenseCheck & { nickname: string; reviewer: string | null }>(
    `SELECT ${CHECK_COLS}, u.nickname, r.nickname AS reviewer
       FROM license_checks c JOIN users u ON u.id = c.user_id LEFT JOIN users r ON r.id = c.reviewed_by
      WHERE c.status IN ('approved', 'rejected') ORDER BY c.reviewed_at DESC, c.id DESC LIMIT ?`,
    limit,
  );
}

// ---------- 일하기 좋은 병원 ----------

export type BestList = {
  key: "recommend" | PolicyKey;
  /** 좋은 쪽 답 (예: '자유롭게 사용'). 추천은 '추천' */
  answer: string;
  hospitals: { id: number; name: string; type: string; region: string; address: string | null; good: number; answered: number }[];
};

/**
 * 항목별로 좋은 쪽 응답이 많은 병원. 응답이 minResponses 이상이고 좋은 쪽이 minShare 이상인 곳만,
 * 비율이 높은 순으로. '모름'은 응답 수에서 뺀다. 숨긴 리뷰는 세지 않는다.
 */
export async function bestHospitals(opts: {
  region?: string;
  minResponses: number;
  minShare: number;
  limit?: number;
}): Promise<BestList[]> {
  const limit = opts.limit ?? 3;
  const where = opts.region ? "AND h.region = ?" : "";
  const params = opts.region ? [opts.region] : [];
  const run = (goodExpr: string, answeredExpr: string) =>
    all<BestList["hospitals"][number]>(
      `SELECT h.id, h.name, h.type, h.region, h.address, SUM(${goodExpr}) AS good, SUM(${answeredExpr}) AS answered
         FROM reviews r JOIN hospitals h ON h.id = r.hospital_id
        WHERE r.hidden_at IS NULL ${where}
        GROUP BY h.id
       HAVING answered >= ? AND good * 1.0 / answered >= ?
        ORDER BY good * 1.0 / answered DESC, answered DESC, h.name
        LIMIT ?`,
      ...params,
      opts.minResponses,
      opts.minShare,
      limit,
    );

  const lists: Promise<BestList>[] = [
    run("r.recommend = 1", "r.recommend IS NOT NULL").then((hospitals) => ({ key: "recommend" as const, answer: "추천", hospitals })),
  ];
  for (const f of POLICY_FIELDS) {
    // 컬럼 이름과 값은 사용자 입력이 아니라 상수(POLICY_FIELDS)에서 온다.
    const good = f.options.find((o) => o.tone === "good")!.value;
    const unknown = f.options.filter((o) => o.tone === "unknown").map((o) => `'${o.value}'`);
    const answered = `r.${f.key} IS NOT NULL${unknown.length ? ` AND r.${f.key} NOT IN (${unknown.join(", ")})` : ""}`;
    lists.push(run(`r.${f.key} = '${good}'`, answered).then((hospitals) => ({ key: f.key, answer: good, hospitals })));
  }
  return Promise.all(lists);
}

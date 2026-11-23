import "server-only";
import { all, get } from "./db";

// ---------- 병원 ----------

export type HospitalListItem = {
  id: number;
  name: string;
  type: string;
  region: string;
  review_count: number;
  salary_count: number;
  avg_rating: number | null;
};

export function searchHospitals(f: { q?: string; region?: string; type?: string }, limit = 50) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (f.q) {
    where.push("h.name LIKE ?");
    params.push(`%${f.q}%`);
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
    `SELECT h.id, h.name, h.type, h.region,
            (SELECT COUNT(*) FROM reviews r WHERE r.hospital_id = h.id) AS review_count,
            (SELECT COUNT(*) FROM salaries s WHERE s.hospital_id = h.id) AS salary_count,
            (SELECT AVG(rating_overall) FROM reviews r WHERE r.hospital_id = h.id) AS avg_rating
       FROM hospitals h
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY review_count DESC, h.name
      LIMIT ?`,
    ...params,
    limit,
  );
}

export type Hospital = { id: number; name: string; type: string; region: string; address: string | null };

export function getHospital(id: number) {
  return get<Hospital>("SELECT id, name, type, region, address FROM hospitals WHERE id = ?", id);
}

export function listHospitalOptions() {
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
};

export function getRatingSummary(hospitalId: number) {
  return get<RatingSummary>(
    `SELECT COUNT(*) AS count, AVG(rating_overall) AS overall, AVG(rating_pay) AS pay,
            AVG(rating_worklife) AS worklife, AVG(rating_culture) AS culture,
            AVG(rating_growth) AS growth, AVG(rating_management) AS management
       FROM reviews WHERE hospital_id = ?`,
    hospitalId,
  )!;
}

export type Review = {
  id: number;
  profession: string;
  status: string;
  rating_overall: number;
  title: string;
  pros: string;
  cons: string;
  advice: string | null;
  created_at: string;
};

export function listReviews(hospitalId: number) {
  return all<Review>(
    `SELECT id, profession, status, rating_overall, title, pros, cons, advice, created_at
       FROM reviews WHERE hospital_id = ? ORDER BY id DESC`,
    hospitalId,
  );
}

export function hasReviewed(hospitalId: number, userId: number) {
  return !!get("SELECT 1 FROM reviews WHERE hospital_id = ? AND user_id = ?", hospitalId, userId);
}

export function recentReviews(limit = 5) {
  return all<Review & { hospital_id: number; hospital_name: string }>(
    `SELECT r.id, r.profession, r.status, r.rating_overall, r.title, r.pros, r.cons, r.advice, r.created_at,
            h.id AS hospital_id, h.name AS hospital_name
       FROM reviews r JOIN hospitals h ON h.id = r.hospital_id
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
  benefits: string | null;
  base_year: number;
};

const SALARY_SELECT = `
  SELECT s.id, s.hospital_id, h.name AS hospital_name, s.profession, s.career_years, s.region, s.hospital_type,
         s.annual_salary, s.incentive_type, s.per_case_incentive, s.weekly_hours, s.daily_patients,
         s.benefits, s.base_year
    FROM salaries s LEFT JOIN hospitals h ON h.id = s.hospital_id`;

export function listSalaries(f: { profession?: string; region?: string; hospitalType?: string }) {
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
  return all<SalaryRow>(
    `${SALARY_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY s.id DESC`,
    ...params,
  );
}

export function listHospitalSalaries(hospitalId: number) {
  return all<SalaryRow>(`${SALARY_SELECT} WHERE s.hospital_id = ? ORDER BY s.career_years`, hospitalId);
}

export const CAREER_BANDS = [
  { label: "신입~2년", min: 0, max: 2 },
  { label: "3~5년", min: 3, max: 5 },
  { label: "6~9년", min: 6, max: 9 },
  { label: "10년 이상", min: 10, max: 99 },
] as const;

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

export function salaryByProfession() {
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
         (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
         (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS like_count
    FROM posts p JOIN users u ON u.id = p.user_id`;

export function listPosts(board: string | null, limit = 30, offset = 0) {
  return board
    ? all<PostListItem>(`${POST_LIST_SELECT} WHERE p.board = ? ORDER BY p.id DESC LIMIT ? OFFSET ?`, board, limit, offset)
    : all<PostListItem>(`${POST_LIST_SELECT} ORDER BY p.id DESC LIMIT ? OFFSET ?`, limit, offset);
}

export function countPosts(board: string) {
  return get<{ n: number }>("SELECT COUNT(*) AS n FROM posts WHERE board = ?", board)!.n;
}

/** 최근 30일 글 중 좋아요·댓글이 많은 글 */
export function hotPosts(limit = 8) {
  return all<PostListItem>(
    `SELECT * FROM (${POST_LIST_SELECT} WHERE p.created_at >= datetime('now', '-30 days'))
      ORDER BY like_count * 3 + comment_count * 2 + views / 20 DESC, id DESC LIMIT ?`,
    limit,
  );
}

export type PostDetail = PostListItem & { body: string; user_id: number };

export function getPost(id: number) {
  return get<PostDetail>(
    `SELECT p.id, p.board, p.title, p.body, p.user_id, u.nickname AS author, u.profession, p.views, p.created_at,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
            (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS like_count
       FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
    id,
  );
}

export function listComments(postId: number) {
  return all<{ id: number; body: string; author: string; profession: string; created_at: string; user_id: number }>(
    `SELECT c.id, c.body, u.nickname AS author, u.profession, c.created_at, c.user_id
       FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? ORDER BY c.id`,
    postId,
  );
}

export function hasLiked(postId: number, userId: number) {
  return !!get("SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?", postId, userId);
}

// ---------- 내 활동 ----------

export function myActivity(userId: number) {
  return {
    posts: all<{ id: number; title: string; board: string; created_at: string }>(
      "SELECT id, title, board, created_at FROM posts WHERE user_id = ? ORDER BY id DESC LIMIT 20",
      userId,
    ),
    reviews: all<{ id: number; title: string; hospital_id: number; hospital_name: string; created_at: string }>(
      `SELECT r.id, r.title, r.hospital_id, h.name AS hospital_name, r.created_at
         FROM reviews r JOIN hospitals h ON h.id = r.hospital_id WHERE r.user_id = ? ORDER BY r.id DESC`,
      userId,
    ),
    salaries: all<{ id: number; profession: string; annual_salary: number; base_year: number; hospital_name: string | null }>(
      `SELECT s.id, s.profession, s.annual_salary, s.base_year, h.name AS hospital_name
         FROM salaries s LEFT JOIN hospitals h ON h.id = s.hospital_id WHERE s.user_id = ? ORDER BY s.id DESC`,
      userId,
    ),
  };
}

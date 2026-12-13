// 데이터베이스 연결과 질의 도우미.
// 개발: data/medivoice.db 파일 (SQLite), 운영(Vercel): Turso (SQLite와 같은 방식의 인터넷 데이터베이스).
// Next 서버(src/lib/db.ts)와 scripts/*.mts(순수 Node) 양쪽에서 쓰므로 server-only를 붙이지 않는다.
import { createClient, type Client, type InStatement, type ResultSet } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { ensureSchema } from "./schema.ts";

export type Param = string | number | null;

/** 질의 도우미. 트랜잭션 안에서는 transaction()이 넘겨주는 것을 써야 한다 (밖의 것을 쓰면 잠금을 기다리다 멈춘다). */
export type Q = {
  all<T>(sql: string, ...params: Param[]): Promise<T[]>;
  get<T>(sql: string, ...params: Param[]): Promise<T | undefined>;
  run(sql: string, ...params: Param[]): Promise<{ changes: number; id: number }>;
};

type Executor = { execute(stmt: InStatement): Promise<ResultSet> };

/** 연결 설정. TURSO_DATABASE_URL이 있으면 Turso, 없으면 로컬 파일(DB_PATH 또는 data/medivoice.db). */
export function dbConfig() {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return { url, authToken: process.env.TURSO_AUTH_TOKEN };
  if (process.env.VERCEL) {
    // Vercel 서버에는 파일을 쓸 수 없어서 로컬 파일 DB를 쓸 수 없다.
    throw new Error("TURSO_DATABASE_URL이 설정되지 않았습니다. Vercel 프로젝트에 Turso 데이터베이스를 연결해 주세요.");
  }
  // 개발용 파일 위치. 배포 묶음에 프로젝트 전체가 딸려 들어가지 않도록 빌드 도구의 파일 추적에서 뺀다.
  const file = path.resolve(/*turbopackIgnore: true*/ process.env.DB_PATH ?? path.join(process.cwd(), "data", "medivoice.db"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // 개발 서버, 스크립트, 점검 도구가 같은 파일을 동시에 열 수 있어서 잠겨 있으면 잠시 기다린다.
  return { url: `file:${file.replace(/\\/g, "/")}`, timeout: 5000 };
}

export function bind(x: Executor, ready?: () => Promise<void>): Q {
  const exec = async (sql: string, args: Param[]) => {
    if (ready) await ready();
    return x.execute({ sql, args });
  };
  return {
    // 결과 행은 일반 객체로 바꿔서 돌려준다 (화면 쪽 컴포넌트로 그대로 넘길 수 있게).
    async all<T>(sql: string, ...params: Param[]) {
      return (await exec(sql, params)).rows.map((row) => ({ ...row }) as T);
    },
    async get<T>(sql: string, ...params: Param[]) {
      const row = (await exec(sql, params)).rows[0];
      return row ? ({ ...row } as T) : undefined;
    },
    async run(sql: string, ...params: Param[]) {
      const r = await exec(sql, params);
      return { changes: r.rowsAffected, id: Number(r.lastInsertRowid ?? 0) };
    },
  };
}

/** 여러 쓰기를 하나로 묶는다. fn 안에서는 넘겨받은 tx로만 질의한다. */
export async function withTransaction<T>(client: Client, fn: (tx: Q) => Promise<T>): Promise<T> {
  const t = await client.transaction("write");
  try {
    const result = await fn(bind(t));
    await t.commit();
    return result;
  } catch (e) {
    try {
      await t.rollback();
    } catch {
      // 이미 닫힌 트랜잭션
    }
    throw e;
  } finally {
    t.close();
  }
}

/** 스크립트용: 연결하고 스키마를 맞춘다. 다 쓰면 client.close(). */
export async function openDb() {
  const client = createClient(dbConfig());
  await ensureSchema(client);
  return { client, q: bind(client), transaction: <T>(fn: (tx: Q) => Promise<T>) => withTransaction(client, fn) };
}

/**
 * 회원과 그 회원의 모든 기록을 지운다 (탈퇴, 오래 둔 미완료 계정 정리).
 * 운영 DB(Turso)에서 외래 키 연쇄 삭제가 켜져 있다고 기대하지 않고 순서대로 직접 지운다.
 * 신고·숨김 기록과 운영자 기록에서는 이 회원과의 연결만 끊는다.
 */
export async function deleteUserRows(q: Q, userId: number) {
  const id = userId;
  await q.run("UPDATE hospitals SET created_by = NULL WHERE created_by = ?", id);
  await q.run("UPDATE license_checks SET reviewed_by = NULL WHERE reviewed_by = ?", id);
  await q.run("UPDATE reports SET reporter_id = NULL WHERE reporter_id = ?", id);
  await q.run("UPDATE takedowns SET author_id = NULL WHERE author_id = ?", id);
  await q.run("UPDATE takedowns SET decided_by = NULL WHERE decided_by = ?", id);
  await q.run("DELETE FROM post_likes WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)", id, id);
  await q.run("DELETE FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)", id, id);
  await q.run("DELETE FROM posts WHERE user_id = ?", id);
  await q.run("DELETE FROM reviews WHERE user_id = ?", id);
  await q.run("DELETE FROM salaries WHERE user_id = ?", id);
  await q.run("DELETE FROM license_checks WHERE user_id = ?", id);
  await q.run("DELETE FROM sessions WHERE user_id = ?", id);
  await q.run("DELETE FROM users WHERE id = ?", id);
}

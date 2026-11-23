import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { openDb } from "./schema";

// 개발 서버의 HMR에서 연결이 여러 번 열리지 않도록 전역에 보관한다.
const g = globalThis as unknown as { __medivoiceDb?: DatabaseSync };
export const db: DatabaseSync = g.__medivoiceDb ?? (g.__medivoiceDb = openDb());

type Param = string | number | null;

/** node:sqlite 결과는 null-prototype 객체이므로 일반 객체로 바꿔서 돌려준다. */
export function all<T>(sql: string, ...params: Param[]): T[] {
  return db.prepare(sql).all(...params).map((r) => ({ ...r }) as T);
}

export function get<T>(sql: string, ...params: Param[]): T | undefined {
  const row = db.prepare(sql).get(...params);
  return row ? ({ ...row } as T) : undefined;
}

export function run(sql: string, ...params: Param[]) {
  const r = db.prepare(sql).run(...params);
  return { changes: Number(r.changes), id: Number(r.lastInsertRowid) };
}

/** 여러 쓰기를 하나의 트랜잭션으로 묶는다. */
export function transaction<T>(fn: () => T): T {
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

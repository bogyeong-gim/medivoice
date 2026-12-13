import "server-only";
import { createClient, type Client } from "@libsql/client";
import { bind, dbConfig, withTransaction, type Q } from "./sql";
import { ensureSchema } from "./schema";

export type { Q } from "./sql";

// 연결은 처음 질의할 때 만든다 (빌드할 때나 설정이 없을 때 모듈을 불러오기만 해도 실패하지 않도록).
// 개발 서버의 HMR에서 연결이 여러 번 열리지 않도록 전역에 보관한다.
const g = globalThis as unknown as { __medivoiceDb?: { client: Client; ready: Promise<void> } };

function conn() {
  if (!g.__medivoiceDb) {
    const client = createClient(dbConfig());
    const ready = ensureSchema(client);
    // 스키마 적용이 실패하면 다음 요청에서 다시 시도한다.
    ready.catch(() => {
      if (g.__medivoiceDb?.client === client) g.__medivoiceDb = undefined;
    });
    g.__medivoiceDb = { client, ready };
  }
  return g.__medivoiceDb;
}

export const db: Q = bind({ execute: (stmt) => conn().client.execute(stmt) }, () => conn().ready);
export const { all, get, run } = db;

/** 여러 쓰기를 하나로 묶는다. fn 안에서는 넘겨받은 tx로만 질의한다. */
export async function transaction<T>(fn: (tx: Q) => Promise<T>): Promise<T> {
  const c = conn();
  await c.ready;
  return withTransaction(c.client, fn);
}

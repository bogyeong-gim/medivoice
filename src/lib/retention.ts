import "server-only";
import { db } from "./db";
import { licenseStore } from "./license-store";
import { runRetention, type RetentionConfig } from "./retention-core";
import {
  ADMIN_LOG_DAYS,
  LICENSE_PENDING_DAYS,
  MODERATION_RECORD_DAYS,
  RIGHTS_CONTACT_DAYS,
  UNFINISHED_ACCOUNT_DAYS,
} from "./constants";

export const RETENTION_CONFIG: RetentionConfig = {
  licensePendingDays: LICENSE_PENDING_DAYS,
  unfinishedAccountDays: UNFINISHED_ACCOUNT_DAYS,
  rightsContactDays: RIGHTS_CONTACT_DAYS,
  moderationRecordDays: MODERATION_RECORD_DAYS,
  adminLogDays: ADMIN_LOG_DAYS,
};

const HOUR = 60 * 60 * 1000;
const g = globalThis as unknown as { __medivoiceRetentionAt?: number };

/** 보관 기한 정리를 바로 실행한다 (운영자 화면을 열 때, 정기 실행 /api/cron/cleanup). */
export async function retentionNow() {
  g.__medivoiceRetentionAt = Date.now();
  try {
    return await runRetention(db, licenseStore(), RETENTION_CONFIG);
  } catch (e) {
    console.error("보관 기한 정리 실패", e);
    return null;
  }
}

/**
 * 서버를 늘 켜 두는 환경(개발, 직접 운영하는 서버)에서 페이지 요청 때 불러, 마지막 정리 뒤 한 시간이 지났을 때만 실행한다.
 * Vercel에서는 요청마다 서버가 새로 뜰 수 있어 이 방식이 맞지 않으므로 하루 한 번 정기 실행(vercel.json crons)에 맡긴다.
 */
export async function maybeRunRetention() {
  if (process.env.VERCEL) return;
  if (Date.now() - (g.__medivoiceRetentionAt ?? 0) > HOUR) await retentionNow();
}

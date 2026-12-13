import "server-only";
import { db } from "./db";
import { defaultLicenseUploadDir } from "./schema";
import { runRetention } from "./retention-core";
import {
  ADMIN_LOG_DAYS,
  LICENSE_PENDING_DAYS,
  MODERATION_RECORD_DAYS,
  RIGHTS_CONTACT_DAYS,
  UNFINISHED_ACCOUNT_DAYS,
} from "./constants";

const CONFIG = {
  uploadDir: defaultLicenseUploadDir(),
  licensePendingDays: LICENSE_PENDING_DAYS,
  unfinishedAccountDays: UNFINISHED_ACCOUNT_DAYS,
  rightsContactDays: RIGHTS_CONTACT_DAYS,
  moderationRecordDays: MODERATION_RECORD_DAYS,
  adminLogDays: ADMIN_LOG_DAYS,
};

const HOUR = 60 * 60 * 1000;
const g = globalThis as unknown as { __medivoiceRetentionAt?: number };

/** 보관 기한 정리를 바로 실행한다 (운영자 화면을 열 때). */
export function retentionNow() {
  g.__medivoiceRetentionAt = Date.now();
  try {
    return runRetention(db, CONFIG);
  } catch (e) {
    console.error("보관 기한 정리 실패", e);
    return null;
  }
}

/**
 * 페이지 요청 때 불러, 마지막 정리 뒤 한 시간이 지났을 때만 실행한다.
 * 서버를 늘 켜 두는 지금 구성에서는 이걸로 충분하고, 운영 서버에서는 npm run cleanup 을 정기 실행해도 된다.
 */
export function maybeRunRetention() {
  if (Date.now() - (g.__medivoiceRetentionAt ?? 0) > HOUR) retentionNow();
}

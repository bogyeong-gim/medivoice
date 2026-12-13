// 보관 기한 정리: npm run cleanup
// 개발 서버는 요청이 들어올 때 한 시간에 한 번, Vercel에서는 하루 한 번 정기 실행(/api/cron/cleanup)으로 같은 정리를 한다.
// 이 명령은 그 사이에 바로 정리하고 싶을 때 쓴다.
// 운영 DB(Turso)·Blob에 하려면 접속 정보를 담은 파일을 넘긴다: node --env-file=.env.turso scripts/cleanup.mts
import { openDb } from "../src/lib/sql.ts";
import { licenseStore } from "../src/lib/license-store.ts";
import { runRetention } from "../src/lib/retention-core.ts";
import {
  ADMIN_LOG_DAYS,
  LICENSE_PENDING_DAYS,
  MODERATION_RECORD_DAYS,
  RIGHTS_CONTACT_DAYS,
  UNFINISHED_ACCOUNT_DAYS,
} from "../src/lib/constants.ts";

const { client, q } = await openDb();
try {
  const r = await runRetention(q, licenseStore(), {
    licensePendingDays: LICENSE_PENDING_DAYS,
    unfinishedAccountDays: UNFINISHED_ACCOUNT_DAYS,
    rightsContactDays: RIGHTS_CONTACT_DAYS,
    moderationRecordDays: MODERATION_RECORD_DAYS,
    adminLogDays: ADMIN_LOG_DAYS,
  });
  console.log(
    `정리 완료: 기한 지난 면허 사진 ${r.expiredLicenses}건, 미완료 계정 ${r.deletedAccounts}개, ` +
      `만료 세션 ${r.deletedSessions}개, 신고자 연락처 ${r.clearedContacts}건, 오래된 처리 기록 ${r.oldRecords}건, 남은 사진 파일 ${r.orphanFiles}개`,
  );
} finally {
  client.close();
}

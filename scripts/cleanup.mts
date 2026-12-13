// 보관 기한 정리: npm run cleanup
// 사이트는 요청이 들어올 때 한 시간에 한 번 같은 정리를 하지만, 운영 서버에서는 이 명령을 하루 한 번 정도 정기 실행해도 된다.
import { defaultDbPath, defaultLicenseUploadDir, openDb } from "../src/lib/schema.ts";
import { runRetention } from "../src/lib/retention-core.ts";
import {
  ADMIN_LOG_DAYS,
  LICENSE_PENDING_DAYS,
  MODERATION_RECORD_DAYS,
  RIGHTS_CONTACT_DAYS,
  UNFINISHED_ACCOUNT_DAYS,
} from "../src/lib/constants.ts";

const r = runRetention(openDb(defaultDbPath()), {
  uploadDir: defaultLicenseUploadDir(),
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

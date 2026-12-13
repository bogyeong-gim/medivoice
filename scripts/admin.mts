// 운영자 지정: npm run admin -- <닉네임>
// 첫 운영자는 화면에서 만들 수 없으므로 서버에서 이 명령으로 정한다.
// 사이트에서 가입(계정 만들기)까지 한 뒤 실행하면, 그 계정을 운영자로 바꾸고 면허 확인도 끝난 것으로 처리한다.
// 해제: npm run admin -- <닉네임> --remove
import { defaultDbPath, openDb } from "../src/lib/schema.ts";

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const nickname = args.find((a) => !a.startsWith("--"));
if (!nickname) {
  console.log("사용법: npm run admin -- <닉네임>   (해제: --remove)");
  process.exit(1);
}

const db = openDb(defaultDbPath());
const user = db.prepare("SELECT id, is_admin FROM users WHERE nickname = ?").get(nickname) as
  | { id: number; is_admin: number }
  | undefined;
if (!user) {
  console.log(`'${nickname}' 계정이 없습니다. 사이트에서 먼저 가입(계정 만들기)해 주세요.`);
  process.exit(1);
}

if (remove) {
  db.prepare("UPDATE users SET is_admin = 0 WHERE id = ?").run(user.id);
  console.log(`'${nickname}' 계정의 운영자 권한을 해제했습니다.`);
} else {
  db.prepare(
    `UPDATE users SET is_admin = 1, verify_status = 'approved', verified_at = COALESCE(verified_at, datetime('now'))
      WHERE id = ?`,
  ).run(user.id);
  console.log(`'${nickname}' 계정을 운영자로 지정했습니다. 면허 확인 요청: /admin/verifications`);
}

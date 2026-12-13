// 운영자 지정: npm run admin -- <닉네임>
// 첫 운영자는 화면에서 만들 수 없으므로 이 명령으로 정한다.
// 사이트에서 가입(계정 만들기)까지 한 뒤 실행하면, 그 계정을 운영자로 바꾸고 면허 확인도 끝난 것으로 처리한다.
// 해제: npm run admin -- <닉네임> --remove
// 운영 DB(Turso)에 하려면 접속 정보를 담은 파일을 넘긴다: node --env-file=.env.turso scripts/admin.mts <닉네임>
import { openDb } from "../src/lib/sql.ts";

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const nickname = args.find((a) => !a.startsWith("--"));
if (!nickname) {
  console.log("사용법: npm run admin -- <닉네임>   (해제: --remove)");
  process.exit(1);
}

const { client, q } = await openDb();
try {
  const user = await q.get<{ id: number; is_admin: number }>("SELECT id, is_admin FROM users WHERE nickname = ?", nickname);
  if (!user) {
    console.log(`'${nickname}' 계정이 없습니다. 사이트에서 먼저 가입(계정 만들기)해 주세요.`);
    process.exitCode = 1;
  } else if (remove) {
    await q.run("UPDATE users SET is_admin = 0 WHERE id = ?", user.id);
    console.log(`'${nickname}' 계정의 운영자 권한을 해제했습니다.`);
  } else {
    await q.run(
      `UPDATE users SET is_admin = 1, verify_status = 'approved', verified_at = COALESCE(verified_at, datetime('now'))
        WHERE id = ?`,
      user.id,
    );
    console.log(`'${nickname}' 계정을 운영자로 지정했습니다. 면허 확인 요청: /admin/verifications`);
  }
} finally {
  client.close();
}

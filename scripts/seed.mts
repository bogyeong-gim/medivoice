// 개발용 예시 데이터 생성: npm run seed  (기존 데이터가 있으면 중단, --reset 으로 초기화 후 생성)
// 모든 병원·사용자·글은 가상의 예시이며, 병원 이름에는 실제 병원과 혼동되지 않도록 [예시]를 붙인다.
import { dbConfig, openDb, type Param, type Q } from "../src/lib/sql.ts";
import { licenseStore } from "../src/lib/license-store.ts";
import { hashPassword } from "../src/lib/password.ts";
import { overallRating } from "../src/lib/constants.ts";

// 운영 DB(Turso)에 예시 데이터를 넣거나 지우는 사고를 막는다.
const where = dbConfig().url;
if (process.env.TURSO_DATABASE_URL && !process.argv.includes("--remote")) {
  console.log("TURSO_DATABASE_URL이 설정되어 있어 멈췄습니다. 예시 데이터는 개발용 DB에만 넣습니다.");
  console.log("시험용 Turso DB에 일부러 넣으려는 것이면 --remote 를 함께 붙여 주세요.");
  process.exit(1);
}

const { client, q, transaction } = await openDb();

if (process.argv.includes("--reset")) {
  // 확인을 기다리던 면허 사진도 함께 지운다.
  const store = licenseStore();
  for (const f of await store.list()) await store.remove(f.name).catch(() => {});
  // 개발 서버가 DB 파일을 열고 있어도 되도록 파일을 지우지 않고 테이블을 비운다. 딸린 기록부터 지운다.
  await transaction(async (tx) => {
    for (const t of [
      "post_likes",
      "comments",
      "posts",
      "salaries",
      "reviews",
      "hospitals",
      "license_checks",
      "reports",
      "takedowns",
      "admin_log",
      "sessions",
      "users",
    ]) {
      await tx.run(`DELETE FROM ${t}`);
    }
  });
  console.log("기존 데이터를 비웠습니다.");
}

const existing = await q.get<{ n: number }>("SELECT COUNT(*) AS n FROM users");
if ((existing?.n ?? 0) > 0) {
  console.log(`이미 데이터가 있습니다 (${where}). 초기화하려면: npm run seed -- --reset`);
  client.close();
  process.exit(0);
}

/** 미리 준비한 문장 대신: 같은 SQL을 여러 번 실행하는 도우미 */
const stmt = (tx: Q, sql: string) => async (...params: Param[]) => (await tx.run(sql, ...params)).id;

await transaction(async (tx) => {
  // 예시 회원은 면허 확인을 마친(가입 완료) 상태로 만든다.
  const insertUser = stmt(
    tx,
    `INSERT INTO users (nickname, password_hash, profession, career_years, region, verify_status, verified_at)
     VALUES (?, ?, ?, ?, ?, 'approved', datetime('now'))`,
  );
  const pw = hashPassword("demo1234");
  const users = [
    ["demo", "물리치료사", 3, "서울"],
    ["허리펴자", "물리치료사", 5, "서울"],
    ["손끝장인", "도수치료사", 7, "경기"],
    ["엑스레이맨", "방사선사", 2, "부산"],
    ["재활러", "작업치료사", 4, "대구"],
    ["밤샘간호", "간호사", 6, "서울"],
    ["새내기PT", "물리치료사", 0, "인천"],
  ] as const;
  const userIds: number[] = [];
  for (const [nick, prof, years, region] of users) userIds.push(await insertUser(nick, pw, prof, years, region));

  // 면허 확인 요청을 처리하는 예시 운영자 계정 (리뷰·글은 쓰지 않는다)
  const adminId = await insertUser("운영자", pw, "기타 의료직", 0, "서울");
  await tx.run("UPDATE users SET is_admin = 1 WHERE id = ?", adminId);

  const insertHospital = stmt(tx, "INSERT INTO hospitals (name, type, region, address) VALUES (?, ?, ?, ?)");
  const hospitals = [
    ["[예시] 바른자세정형외과의원", "정형외과의원", "서울", "서울 강남구"],
    ["[예시] 한빛재활병원", "재활병원", "경기", "경기 성남시"],
    ["[예시] 푸른바다종합병원", "종합병원", "부산", "부산 해운대구"],
    ["[예시] 늘봄요양병원", "요양병원", "대구", "대구 수성구"],
    ["[예시] 척척통증의학과의원", "통증의학과의원", "서울", "서울 마포구"],
    ["[예시] 바른몸운동재활센터", "운동재활·필라테스 센터", "서울", "서울 송파구"],
  ] as const;
  const hospitalIds: number[] = [];
  for (const h of hospitals) hospitalIds.push(await insertHospital(...h));

  const insertReview = stmt(
    tx,
    `INSERT INTO reviews (hospital_id, user_id, profession, status, rating_overall, rating_pay, rating_worklife,
                          rating_culture, rating_growth, rating_management, title, pros, cons, advice,
                          recommend, team_climate, leave_usage, parental_leave, overtime, show_profession)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  // [추천(1/0), 동료 분위기, 연차·휴가 사용, 육아휴직·출산휴가, 퇴근 시간, 직종 공개(1/0)]
  // 값은 src/lib/constants.ts의 POLICY_FIELDS와 같아야 한다.
  type Extra = [number, string, string, string, string, number];
  const reviewExtras: Extra[] = [
    [1, "서로 돕는 분위기", "눈치 보며 사용", "모름", "대부분 정시 퇴근", 1],
    [0, "각자 일만 하는 편", "눈치 보며 사용", "제도만 있고 쓴 사람 없음", "연장 잦음 (수당 없음)", 1],
    [1, "서로 돕는 분위기", "자유롭게 사용", "쓴 사람 있음", "대부분 정시 퇴근", 1],
    [1, "서로 돕는 분위기", "자유롭게 사용", "쓴 사람 있음", "연장 잦음 (수당 지급)", 1],
    [1, "각자 일만 하는 편", "자유롭게 사용", "쓴 사람 있음", "연장 잦음 (수당 지급)", 1],
    [0, "텃세·갈등이 심함", "눈치 보며 사용", "모름", "연장 잦음 (수당 없음)", 0],
    [0, "서로 돕는 분위기", "눈치 보며 사용", "모름", "대부분 정시 퇴근", 1],
  ];
  const reviews: [number, number, string, number[], string, string, string, string | null][] = [
    [0, 1, "재직 중", [4, 4, 3, 4, 4, 3], "도수 인센티브는 확실한데 토요일 근무가 힘들어요",
      "도수치료 건당 인센티브가 명확하게 정산되고, 선배들이 테크닉 교육을 잘 해줍니다. 장비도 최신이에요.",
      "토요일 근무가 격주가 아니라 매주라서 체력적으로 힘듭니다. 점심시간이 환자 상황에 따라 줄어들 때가 많아요.",
      "토요일 격주 근무를 도입해 주시면 이직률이 확 줄 것 같습니다."],
    [0, 6, "퇴사", [3, 3, 2, 3, 4, 2], "배우기엔 좋지만 오래 다니긴 어려운 곳",
      "환자 케이스가 다양해서 신입 때 배우기에는 정말 좋습니다. 세미나비 일부 지원해 줍니다.",
      "신입 기본급이 낮고 인센티브 기준이 자주 바뀌어서 예측이 어렵습니다. 야근 수당이 따로 없습니다.", null],
    [1, 4, "재직 중", [5, 4, 5, 5, 5, 4], "칼퇴 보장, 교육 체계 최고",
      "정시 퇴근이 보장되고 신규 입사자 교육 프로그램이 체계적입니다. 치료사 간 분위기가 좋고 서로 도와줍니다.",
      "급여 인상 폭이 크지 않고, 병원 위치가 대중교통으로 가기엔 조금 불편합니다.", null],
    [1, 2, "재직 중", [4, 3, 4, 4, 5, 4], "재활 쪽 커리어 쌓기 좋은 병원",
      "뇌졸중, 척수손상 환자 등 중추신경계 케이스를 많이 볼 수 있어서 전문성을 쌓기 좋습니다.",
      "도수 인센티브가 없어서 정형 쪽 의원 대비 연봉은 낮은 편입니다. 환자 수가 많은 날은 바쁩니다.",
      "연차별 호봉표를 공개해 주시면 좋겠습니다."],
    [2, 3, "재직 중", [4, 4, 3, 4, 4, 4], "종합병원답게 안정적",
      "급여가 밀린 적이 없고 4대보험, 퇴직금 등 기본이 확실합니다. 방사선사 인원이 충분합니다.",
      "당직과 야간 근무가 있고, 부서 이동이 본인 의사와 상관없이 정해질 때가 있습니다.", null],
    [4, 2, "퇴사", [2, 3, 2, 1, 2, 1], "인센티브는 높지만 분위기가 너무 경직됨",
      "도수 건당 수당이 업계 평균보다 높은 편이라 열심히 하면 연봉은 괜찮게 받을 수 있습니다.",
      "실장급과 직원 간의 소통이 거의 없고, 퇴사율이 높아서 인수인계가 제대로 안 됩니다. 연차 사용이 눈치 보입니다.",
      "직원 의견을 들을 수 있는 정기적인 자리를 만들어 주세요."],
    [5, 1, "퇴사", [3, 2, 3, 4, 2, 3], "치료사끼리 분위기는 좋은데 처우가 아쉬워요",
      "회원 운동 프로그램을 직접 짜 볼 수 있고, 치료사들끼리 케이스 공유를 자주 해서 서로 많이 도와줍니다.",
      "프리랜서 계약이라 4대보험과 퇴직금이 없고, 근무 시간에 비하면 시급으로 따졌을 때 높은 편이 아닙니다.",
      "4대보험 가입이 되는 계약 형태를 검토해 주셨으면 합니다."],
  ];
  for (const [i, [h, u, status, r, title, pros, cons, advice]] of reviews.entries()) {
    // r = [총점 자리, 항목 5개]. 총점은 실제 작성과 같이 항목 평균으로 다시 계산한다.
    const items = r.slice(1);
    await insertReview(hospitalIds[h], userIds[u], users[u][1], status, overallRating(items), ...items, title, pros, cons, advice, ...reviewExtras[i]);
  }

  const insertSalary = stmt(
    tx,
    `INSERT INTO salaries (hospital_id, user_id, profession, career_years, region, hospital_type, annual_salary,
                           incentive_type, per_case_incentive, weekly_hours, daily_patients, benefits, benefit_items,
                           base_year)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const year = new Date().getFullYear();
  // 처우·복지 체크 값은 src/lib/constants.ts의 BENEFIT_ITEMS와 같아야 한다.
  const INS = "4대보험 가입", SEV = "퇴직금 (연봉과 별도)", MEAL = "식대 지원", EDU = "교육·세미나비 지원";
  const BONUS = "상여금·명절 보너스", FAMILY = "경조사 지원";
  type SalarySeed = [number | null, number, string, number, string, string, number, string, number | null, number | null, number | null, string | null, string[]];
  const salaries: SalarySeed[] = [
    [0, 0, "물리치료사", 3, "서울", "정형외과의원", 4100, "도수 건당", 10000, 44, 22, "세미나비 50% 지원", [INS, SEV, MEAL, EDU]],
    [0, 1, "물리치료사", 5, "서울", "정형외과의원", 4800, "도수 건당", 12000, 44, 25, null, [INS, SEV, MEAL]],
    [1, 4, "작업치료사", 4, "경기", "재활병원", 3600, "없음", null, 40, 14, "기숙사", [INS, SEV, EDU]],
    [1, 1, "물리치료사", 5, "경기", "재활병원", 3900, "없음", null, 40, 16, null, [INS, SEV, BONUS]],
    [2, 3, "방사선사", 2, "부산", "종합병원", 3700, "없음", null, 40, null, "당직 수당, 건강검진", [INS, SEV, MEAL, BONUS, FAMILY]],
    [4, 2, "도수치료사", 7, "서울", "통증의학과의원", 6200, "도수 건당", 15000, 46, 18, "퇴직금 포함 연봉", [INS]],
    [null, 6, "물리치료사", 0, "인천", "병원", 3000, "없음", null, 40, 20, null, [INS, SEV]],
    [null, 5, "간호사", 6, "서울", "상급종합병원", 5600, "기타", null, 40, null, "3교대 수당, 복지포인트", [INS, SEV, MEAL, EDU, BONUS, FAMILY]],
    [3, 4, "작업치료사", 2, "대구", "요양병원", 3100, "없음", null, 40, 15, null, [INS, SEV]],
    [5, 1, "물리치료사", 5, "서울", "운동재활·필라테스 센터", 3000, "기타", null, 44, 12, "회원 수업 건당 수당", []],
  ];
  for (const [h, u, profession, career, region, type, annual, incentive, perCase, hours, patients, other, items] of salaries) {
    await insertSalary(
      h === null ? null : hospitalIds[h], userIds[u], profession, career, region, type, annual, incentive, perCase,
      hours, patients, other, JSON.stringify(items), year,
    );
  }

  const insertPost = stmt(tx, "INSERT INTO posts (board, user_id, title, body, views, created_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?))");
  const insertComment = stmt(tx, "INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)");
  const insertLike = stmt(tx, "INSERT OR IGNORE INTO post_likes (post_id, user_id) VALUES (?, ?)");
  const posts: [string, number, string, string, number, string, [number, string][], number[]][] = [
    ["manual", 2, "도수 건당 인센티브 보통 얼마 받으세요?",
      "경기 지역 7년차입니다. 건당 1.5만 받고 있는데 다른 분들은 어느 정도인지 궁금합니다.\n지역마다 차이가 크다고 들어서요.",
      120, "-2 days", [[1, "서울 5년차 1.2만이요. 대신 기본급이 조금 높은 편입니다."], [0, "저는 1만원이에요ㅠ 3년차입니다."]], [0, 1, 3, 4]],
    ["career", 6, "신입 물리치료사 첫 직장, 의원 vs 재활병원?",
      "국가고시 합격하고 첫 직장 고민 중입니다. 의원은 연봉이 높고 재활병원은 배울 게 많다고 하는데 어떤 선택이 나을까요?",
      85, "-1 days", [[4, "처음엔 재활병원에서 기본기 다지는 걸 추천해요."], [2, "도수 쪽으로 갈 거면 의원도 괜찮습니다. 결국 본인 방향성!"]], [1, 2]],
    ["free", 5, "3교대 하시는 분들 수면 관리 어떻게 하세요",
      "나이트 끝나고 낮에 잠이 안 와서 너무 힘드네요. 암막커튼 말고 효과 본 방법 있으면 공유 부탁드려요.",
      40, "-5 hours", [[3, "저는 퇴근길에 선글라스 끼고 가요. 빛 차단이 생각보다 효과 있어요."]], [3]],
    ["pt", 1, "요즘 세미나 추천해 주세요 (척추 쪽)",
      "척추 쪽 도수 테크닉 세미나 들어보신 것 중 괜찮았던 거 있으면 추천 부탁드립니다.",
      33, "-3 hours", [], []],
    ["radiology", 3, "방사선사 당직 수당 다들 어느 정도인가요",
      "종합병원 2년차입니다. 당직 수당이 너무 적은 것 같아서 다른 병원은 어떤지 궁금해요.",
      21, "-1 hours", [[5, "병원마다 진짜 천차만별이더라고요."]], [5]],
  ];
  for (const [board, u, title, body, views, ago, comments, likes] of posts) {
    const postId = await insertPost(board, userIds[u], title, body, views, ago);
    for (const [cu, cbody] of comments) await insertComment(postId, userIds[cu], cbody);
    for (const lu of likes) await insertLike(postId, userIds[lu]);
  }
});
client.close();

console.log(`예시 데이터 생성 완료: ${where}`);
console.log("데모 계정 → 닉네임: demo / 비밀번호: demo1234 (연봉 1건 등록되어 전체 열람 가능)");
console.log("운영자 계정 → 닉네임: 운영자 / 비밀번호: demo1234 (면허 확인 요청: /admin/verifications)");

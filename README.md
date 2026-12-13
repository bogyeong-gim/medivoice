# 메디보이스 (MediVoice)

물리치료사·도수치료사·방사선사·간호사 등 병원에서 일하는 의료인을 위한 **병원 리뷰 · 연봉/처우 · 익명 커뮤니티** MVP.
기획·로드맵은 [PLAN.md](./PLAN.md) 참고.

## 실행

```bash
npm install
npm run seed          # 예시 데이터 생성 (초기화: npm run seed -- --reset)
npm run dev           # http://localhost:3000
npm run admin -- <닉네임>   # 운영자 지정 (해제: --remove)
npm run cleanup       # 보관 기한 지난 개인정보 정리 (서버도 한 시간에 한 번 자동 실행)
```

예시 데이터 계정 (예시 데이터 전용, 비밀번호는 `scripts/seed.mts`에 있음)
- `demo`: 면허 확인을 마친 일반 회원
- `운영자`: 면허 확인 요청과 신고를 처리하는 운영자 (`/admin/verifications`, `/admin/reports`, `/admin/log`)

## 구조

```
src/
  app/
    actions/        Server Actions (auth, verify, hospitals, salaries, community, reports)
    hospitals/      병원 검색·등록·상세·리뷰 작성
    salaries/       연봉 통계·등록
    community/      게시판·글·댓글
    signup, login, me, guide
    verify/         면허 확인 (가입 2·3단계)
    me/delete/, goodbye/  회원 탈퇴
    report/         권리침해 신고 (회원이 아니어도 가능)
    privacy/, terms/      개인정보처리방침, 이용약관 (출시 전 초안)
    admin/verifications/  운영자: 면허 확인 요청 승인·반려, 사진 보기
    admin/reports/  운영자: 신고 처리, 숨긴 글 결정
    admin/log/      운영자: 운영자 작업 기록
  components/       ActionForm(폼 상태/오류·경고 처리), Header, Moderation(신고·숨김 안내), LegalDoc, PostList, ui
  lib/
    schema.ts       SQLite 스키마 (node:sqlite)
    db.ts           DB 연결·쿼리 헬퍼
    auth.ts         세션 쿠키 인증, 회원(면허 확인)·운영자 확인, 기여 여부 확인
    license.ts      면허 사진 임시 보관·삭제
    reports.ts      신고·숨김 조회
    admin-log.ts    운영자 작업 기록
    retention-core.ts, retention.ts  보관 기한 정리 (기한은 constants.ts)
    moderation.ts   욕설·개인정보 검사
    queries.ts      조회 쿼리
    form.ts         입력 검증
scripts/seed.mts    예시 데이터
scripts/admin.mts   운영자 지정
scripts/cleanup.mts 보관 기한 정리
data/               SQLite DB 파일, 면허 사진 임시 보관함 license-uploads/ (git 제외)
```

## 주요 정책

- 가입은 면허 확인을 거쳐야 끝남: 계정 만들기 → 면허증(자격증) 사진 제출 → 운영자 승인.
  확인이 끝나기 전에는 로그인은 되지만 리뷰·연봉·글·댓글·좋아요는 할 수 없음
- 면허 사진은 운영자만 보고, 승인·반려·취소 즉시 삭제. 이름·면허번호는 저장하지 않고 확인 상태와 직종만 남김
- 기여 후 열람: 리뷰 또는 연봉을 1건 이상 등록해야 전체 리뷰·연봉 상세를 볼 수 있음
- 리뷰 작성자는 직종·재직상태·작성 월만 공개(직종 숨기기 가능), 게시글은 직종·닉네임만 공개
- 리뷰에 근무 환경 체크(동료 분위기·연차·육아휴직·퇴근)와 추천 여부를 받아 병원별 분포·추천율로 보여줌
- 연봉은 주 근무시간이 있으면 환산 시급과 최저시급 대비 배수를 함께 보여줌. 매년 8월 다음 해 최저시급이 고시되면
  `src/lib/wage.ts`의 `MINIMUM_WAGE`에 추가
- 연봉 등록 때 처우·복지(4대보험, 퇴직금 별도 등)를 체크로 받아 항목별 비율로 보여줌
- 리뷰의 욕설·비하 표현은 등록 차단 (`src/lib/moderation.ts`)
- 글을 올리기 전 개인정보 검사: 주민등록번호는 차단, 전화번호·이메일·'김OO 실장' 같은 이름은 경고 후 확인
- 신고만으로 숨기지 않음: 운영자가 확인 후 숨김(최대 30일) → 숨긴 자리에 안내, 작성자 이의 제기 → 다시 보이기 또는 삭제
- 회원 탈퇴(`/me/delete`) 시 계정·글·면허 기록 즉시 삭제
- 보관 기한(`src/lib/constants.ts`): 확인 못 한 면허 사진 7일, 면허 확인을 마치지 않은 계정 30일, 권리침해 신고자
  이메일 처리 후 30일, 처리 끝난 신고·숨김 기록 1년, 운영자 작업 기록 2년. 바꾸면 `/privacy`도 함께 고침
- 병원 목록의 '일하기 좋은 곳'은 5명 이상 답한 곳 중 좋은 쪽 응답 60% 이상만, 나쁜 쪽 순위는 만들지 않음
- 연봉은 경력 구간으로만 표시
- 병원당 1인 1리뷰
- 스키마에 컬럼을 추가하면 `src/lib/schema.ts`의 `ADDED_COLUMNS`에도 넣어 기존 DB에 반영

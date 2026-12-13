# 메디보이스 (MediVoice)

물리치료사·도수치료사·방사선사·간호사 등 병원에서 일하는 의료인을 위한 **병원 리뷰 · 연봉/처우 · 익명 커뮤니티** MVP.
기획·로드맵은 [PLAN.md](./PLAN.md) 참고.

## 실행

```bash
npm install
npm run seed          # 예시 데이터 생성 (초기화: npm run seed -- --reset)
npm run dev           # http://localhost:3000
```

데모 계정: 닉네임 `demo` / 비밀번호 `demo1234` (예시 데이터 전용)

## 구조

```
src/
  app/
    actions/        Server Actions (auth, hospitals, salaries, community)
    hospitals/      병원 검색·등록·상세·리뷰 작성
    salaries/       연봉 통계·등록
    community/      게시판·글·댓글
    signup, login, me, guide
  components/       ActionForm(폼 상태/오류 처리), Header, PostList, ui
  lib/
    schema.ts       SQLite 스키마 (node:sqlite)
    db.ts           DB 연결·쿼리 헬퍼
    auth.ts         세션 쿠키 인증, 기여 여부 확인
    queries.ts      조회 쿼리
    form.ts         입력 검증
scripts/seed.mts    예시 데이터
data/               SQLite DB 파일 (git 제외)
```

## 주요 정책

- 기여 후 열람: 리뷰 또는 연봉을 1건 이상 등록해야 전체 리뷰·연봉 상세를 볼 수 있음
- 리뷰 작성자는 직종·재직상태·작성 월만 공개(직종 숨기기 가능), 게시글은 직종·닉네임만 공개
- 리뷰에 근무 환경 체크(동료 분위기·연차·육아휴직·퇴근)와 추천 여부를 받아 병원별 분포·추천율로 보여줌
- 연봉은 주 근무시간이 있으면 환산 시급과 최저시급 대비 배수를 함께 보여줌. 매년 8월 다음 해 최저시급이 고시되면
  `src/lib/wage.ts`의 `MINIMUM_WAGE`에 추가
- 연봉 등록 때 처우·복지(4대보험, 퇴직금 별도 등)를 체크로 받아 항목별 비율로 보여줌
- 리뷰의 욕설·비하 표현은 등록 차단 (`src/lib/moderation.ts`)
- 연봉은 경력 구간으로만 표시
- 병원당 1인 1리뷰
- 스키마에 컬럼을 추가하면 `src/lib/schema.ts`의 `ADDED_COLUMNS`에도 넣어 기존 DB에 반영

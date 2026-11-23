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
- 리뷰 작성자는 직종·재직상태만 공개, 게시글은 직종·닉네임만 공개
- 병원당 1인 1리뷰

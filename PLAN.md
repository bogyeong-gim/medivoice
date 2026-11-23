# 메디보이스(MediVoice) 개발 계획서

병원에서 일하는 의료기사·의료인(물리치료사, 도수치료사, 작업치료사, 방사선사, 임상병리사, 간호사 등)을 위한
**병원 리뷰 · 연봉/처우 정보 · 익명 커뮤니티** 서비스.

## 1. 배경과 문제

- 일반 기업은 블라인드·잡플래닛 등에서 후기·연봉 정보를 얻을 수 있지만, 병원(특히 의원·재활/정형외과 등 중소 병원)은
  정보가 거의 없다.
- 의료기사 직군은 **도수치료 건당 인센티브, 주말/야간 근무, 환자 수, 교육 지원** 등 일반 기업과 다른 처우 항목이 중요하다.
- 병원은 회사 이메일이 없는 경우가 많아 블라인드식 이메일 인증이 맞지 않는다 → **면허 기반 인증**이 필요하다.

## 2. 핵심 가치 / 차별점

| 항목 | 내용 |
|---|---|
| 의료 특화 처우 항목 | 기본급, 인센티브 방식(건당/비율), 도수 건당 수당, 주 근무시간, 일 평균 환자 수, 복지 |
| 직종별 데이터 | 직종 × 연차 × 지역 × 병원유형 별 연봉 통계 |
| 기여 후 열람(Give-to-get) | 리뷰 또는 연봉을 1건 이상 등록해야 전체 리뷰·연봉 상세 열람 → 데이터 선순환 |
| 익명성 | 작성자는 "직종 · 닉네임"만 노출, 리뷰는 작성자 완전 비공개, IP 미저장 |

## 3. 단계별 로드맵

### 1단계 — MVP (이번 작업)
1. **회원**: 닉네임/비밀번호 가입, 직종·경력·지역 선택, 세션 로그인 (면허 인증은 2단계)
2. **병원 리뷰**: 병원 검색(이름/지역/유형), 병원 등록, 6개 항목 별점 + 장점/단점/경영진에게 한마디
3. **연봉·처우**: 연봉 등록, 직종·연차별 통계(평균/중앙값/최소/최대), 병원별 연봉, 기여 후 열람
4. **익명 커뮤니티**: 직종별·주제별 게시판, 글/댓글/좋아요, 인기글
5. 홈: 인기글, 최신 리뷰, 직종별 평균 연봉 요약

### 2단계 — 신뢰/운영
- 면허증 사진 업로드 → 관리자 승인 (보건의료인 면허번호 확인), 인증 배지
- 신고·블라인드 처리, 관리자 페이지, 금칙어 필터, 작성 빈도 제한(rate limit)
- 병원 정보 공공데이터(건강보험심사평가원 병원정보 API) 연동으로 병원 DB 자동 구축

### 3단계 — 성장
- 채용공고(병원 → 구직자), 면접 후기, 연봉 비교 리포트
- 모바일 앱(PWA → React Native), 알림
- 학생(물리치료학과 등) 대상 실습지·첫 직장 정보

## 4. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js 16 (App Router, Server Actions) + TypeScript | 프론트·백엔드 일체형, 배포 용이 |
| 스타일 | Tailwind CSS v4 | 빠른 UI 개발 |
| DB | SQLite (Node 내장 `node:sqlite`) | 설치/네이티브 빌드 불필요. 운영 시 PostgreSQL로 이전 |
| 인증 | 자체 세션 (scrypt 비밀번호 해시 + DB 세션 토큰, httpOnly 쿠키) | 외부 의존성 없음 |

> 참고: Next 16 기본값인 `cacheComponents`는 MVP에서 끄고(요청 시 렌더링) 운영 단계에서 캐싱 전략과 함께 도입한다.

## 5. 데이터 모델

- `users` (id, nickname, password_hash, profession, career_years, region, is_admin, created_at)
- `sessions` (token_hash, user_id, expires_at)
- `hospitals` (id, name, type, region, address, created_by, created_at)
- `reviews` (hospital_id, user_id, profession, status 재직/퇴사, 별점 6종, title, pros, cons, advice)
- `salaries` (hospital_id?, user_id, profession, career_years, region, hospital_type, annual_salary(만원),
  incentive_type, per_case_incentive(원), weekly_hours, daily_patients, benefits, base_year)
- `posts` (board, user_id, title, body, views) / `comments` / `post_likes`

## 6. 화면 구성

| 경로 | 화면 |
|---|---|
| `/` | 홈 |
| `/hospitals`, `/hospitals/new`, `/hospitals/[id]`, `/hospitals/[id]/review` | 병원 검색·등록·상세·리뷰 작성 |
| `/salaries`, `/salaries/new` | 연봉 통계·등록 |
| `/community`, `/community/[board]`, `/community/post/[id]`, `/community/write` | 커뮤니티 |
| `/signup`, `/login`, `/me` | 회원 |

## 7. 운영·법적 고려사항

- 리뷰는 사실 기반 작성 가이드 제공, 특정 개인(원장·동료) 실명 거론 금지 → 명예훼손 리스크 관리
- 개인정보: 최소 수집, 면허 인증 이미지는 승인 후 즉시 파기(2단계)
- 의료광고·환자 정보(개인정보·의료정보) 게시 금지 규정

## 8. 실행 방법

```bash
npm install
npm run seed   # (선택) 예시 데이터 생성 — 가상의 병원/글
npm run dev    # http://localhost:3000
```

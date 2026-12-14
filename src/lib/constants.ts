export const PROFESSIONS = [
  "물리치료사",
  "도수치료사",
  "작업치료사",
  "방사선사",
  "임상병리사",
  "치과위생사",
  "간호사",
  "간호조무사",
  "언어재활사",
  "기타 의료직",
] as const;

export const HOSPITAL_TYPES = [
  "상급종합병원",
  "종합병원",
  "병원",
  "재활병원",
  "요양병원",
  "한방병원",
  "정형외과의원",
  "통증의학과의원",
  "기타 의원",
  // 병원 밖에서 일하는 치료사도 많다 (인터뷰: 운동재활센터·필라테스 센터 근무).
  "운동재활·필라테스 센터",
  "아동발달센터",
  "기타 기관",
] as const;

export const REGIONS = [
  "서울",
  "경기",
  "인천",
  "부산",
  "대구",
  "광주",
  "대전",
  "울산",
  "세종",
  "강원",
  "충북",
  "충남",
  "전북",
  "전남",
  "경북",
  "경남",
  "제주",
] as const;

export const INCENTIVE_TYPES = ["없음", "도수 건당", "매출 비율", "기타"] as const;

export const RATING_FIELDS = [
  { key: "rating_pay", label: "급여·보상" },
  { key: "rating_worklife", label: "워라밸" },
  { key: "rating_culture", label: "조직문화" },
  { key: "rating_growth", label: "교육·성장" },
  { key: "rating_management", label: "원장·경영진" },
] as const;

/**
 * 리뷰 총점 = 항목별 점수(RATING_FIELDS)의 평균, 소수 첫째 자리까지.
 * 작성자가 따로 고르지 않고 자동으로 정해진다. 작성 화면의 미리보기와 서버 저장이 같은 계산을 쓴다.
 */
export function overallRating(scores: readonly number[]): number {
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(avg * 10) / 10;
}

/** good: 긍정, warn: 주의, bad: 부정, unknown: 모름 */
export type PolicyTone = "good" | "warn" | "bad" | "unknown";

/**
 * 근무 환경 체크. 면접에서 묻기 어려워 입사 전에 알기 힘든 것들을 리뷰 작성자가 객관식으로 답한다.
 * key는 reviews 테이블의 컬럼 이름이고, 값(value)은 DB에 그대로 저장되므로 바꿀 때는 기존 데이터도 함께 옮겨야 한다.
 */
export const POLICY_FIELDS = [
  {
    key: "team_climate",
    label: "동료 분위기",
    short: "동료",
    question: "함께 일하는 사람들 분위기는 어땠나요?",
    options: [
      { value: "서로 돕는 분위기", tone: "good" },
      { value: "각자 일만 하는 편", tone: "warn" },
      { value: "텃세·갈등이 심함", tone: "bad" },
    ],
  },
  {
    key: "leave_usage",
    label: "연차·휴가 사용",
    short: "연차",
    question: "연차·휴가를 원할 때 쓸 수 있었나요?",
    options: [
      { value: "자유롭게 사용", tone: "good" },
      { value: "눈치 보며 사용", tone: "warn" },
      { value: "사실상 못 씀", tone: "bad" },
    ],
  },
  {
    key: "parental_leave",
    label: "육아휴직·출산휴가",
    short: "육아휴직",
    question: "육아휴직·출산휴가를 실제로 쓴 사람이 있었나요?",
    options: [
      { value: "쓴 사람 있음", tone: "good" },
      { value: "제도만 있고 쓴 사람 없음", tone: "warn" },
      { value: "쓰면 불이익·퇴사 압박", tone: "bad" },
      { value: "모름", tone: "unknown" },
    ],
  },
  {
    key: "overtime",
    label: "퇴근 시간",
    short: "퇴근",
    question: "정해진 시간에 퇴근할 수 있었나요?",
    options: [
      { value: "대부분 정시 퇴근", tone: "good" },
      { value: "연장 잦음 (수당 지급)", tone: "warn" },
      { value: "연장 잦음 (수당 없음)", tone: "bad" },
    ],
  },
] as const satisfies readonly {
  key: string;
  label: string;
  /** 리뷰 카드처럼 좁은 곳에 쓰는 짧은 이름 */
  short: string;
  question: string;
  options: readonly { value: string; tone: PolicyTone }[];
}[];

export type PolicyKey = (typeof POLICY_FIELDS)[number]["key"];

/**
 * 연봉 등록 때 체크하는 처우·복지. 값은 salaries.benefit_items에 JSON 배열로 저장된다.
 * 4대보험·퇴직금은 법적 의무지만, 프리랜서 계약이 많은 센터나 '퇴직금 포함 연봉' 계약에서는 빠지기도 해서 함께 묻는다.
 */
export const BENEFIT_ITEMS = [
  "4대보험 가입",
  "퇴직금 (연봉과 별도)",
  "식대 지원",
  "교육·세미나비 지원",
  "상여금·명절 보너스",
  "경조사 지원",
] as const;

export type BenefitItem = (typeof BENEFIT_ITEMS)[number];

/** 연봉은 정확한 연차 대신 구간으로만 보여준다 (작성자 특정 방지). */
export const CAREER_BANDS = [
  { label: "신입~2년", min: 0, max: 2 },
  { label: "3~5년", min: 3, max: 5 },
  { label: "6~9년", min: 6, max: 9 },
  { label: "10년 이상", min: 10, max: 99 },
] as const;

export function careerBand(years: number) {
  return CAREER_BANDS.find((b) => years >= b.min && years <= b.max)?.label ?? `${years}년`;
}

export const BOARDS = [
  { slug: "free", name: "자유", desc: "직종 상관없이 자유롭게" },
  { slug: "pt", name: "물리치료", desc: "물리치료사 라운지" },
  { slug: "manual", name: "도수치료", desc: "도수·운동치료 노하우와 인센티브 이야기" },
  { slug: "ot", name: "작업치료", desc: "작업치료사 라운지" },
  { slug: "radiology", name: "방사선", desc: "방사선사 라운지" },
  { slug: "lab", name: "임상병리", desc: "임상병리사 라운지" },
  { slug: "nursing", name: "간호", desc: "간호사·간호조무사 라운지" },
  { slug: "career", name: "이직·면접", desc: "이직, 면접 후기, 연봉 협상" },
  { slug: "study", name: "공부·자격증", desc: "세미나, 학회, 자격증 정보" },
] as const;

export type Profession = (typeof PROFESSIONS)[number];

export function boardBySlug(slug: string) {
  return BOARDS.find((b) => b.slug === slug);
}

/**
 * 면허 확인에 받는 서류. 직종을 고르면 이 이름을 보여 준다.
 * 도수치료는 물리치료사 면허로 하고, 간호조무사·언어재활사는 면허가 아니라 자격증이다.
 */
export const LICENSE_DOCS: Record<Profession, string> = {
  물리치료사: "물리치료사 면허증",
  도수치료사: "물리치료사 면허증",
  작업치료사: "작업치료사 면허증",
  방사선사: "방사선사 면허증",
  임상병리사: "임상병리사 면허증",
  치과위생사: "치과위생사 면허증",
  간호사: "간호사 면허증",
  간호조무사: "간호조무사 자격증",
  언어재활사: "언어재활사 자격증",
  "기타 의료직": "일하는 직종의 면허증 또는 자격증",
};

/**
 * 면허 사진 한 장의 최대 크기. Vercel은 요청 하나에 약 4.5MB까지만 받으므로 그보다 작게 둔다.
 * next.config.ts의 serverActions.bodySizeLimit은 이보다 조금 크게 둔다.
 * 사진은 브라우저에서 줄여서 보내므로(LicenseFileInput) 보통 1MB 안팎이고, 이 제한은 주로 PDF에 걸린다.
 */
export const LICENSE_MAX_BYTES = 4 * 1024 * 1024;
export const LICENSE_MAX_LABEL = "4MB";
/** 브라우저에서 사진을 줄일 때 긴 쪽 최대 픽셀과 JPG 품질. 면허증 글자가 읽힐 만큼은 남긴다. */
export const LICENSE_IMAGE_MAX_SIDE = 2400;
export const LICENSE_IMAGE_QUALITY = 0.85;

/** 휴대폰 사진(JPG), 캡처(PNG·WebP), 발급 확인서(PDF). 아이폰 HEIC는 브라우저가 JPG로 바꿔 올린다. */
export const LICENSE_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

/** 운영자가 반려할 때 고르는 이유. 회원에게 그대로 보여 준다. */
export const LICENSE_REJECT_REASONS = [
  "사진이 흐리거나 잘려서 면허 내용을 읽을 수 없어요.",
  "고른 직종과 서류의 면허(자격) 종류가 달라요. 직종을 고치거나 맞는 서류를 올려 주세요.",
  "면허(자격)를 확인할 수 있는 서류가 아니에요.",
  "이름이나 면허번호가 가려져 있어요. 주민등록번호만 가리고 다시 올려 주세요.",
] as const;

// ---------- 신고·임시조치 ----------

export type ReportTarget = "review" | "post" | "comment";
export const REPORT_TARGET_LABEL: Record<ReportTarget, string> = { review: "리뷰", post: "글", comment: "댓글" };

/** 회원 신고 이유. 운영자가 숨길 때도 이 중에서 골라 작성자에게 보여 준다. */
export const REPORT_REASONS = [
  "환자 정보나 개인정보가 드러나요",
  "특정인을 비방하거나 욕설이 있어요",
  "사실과 다른 내용으로 보여요",
  "광고·홍보예요",
  "주제와 맞지 않아요",
] as const;

/** 회원이 아닌 사람(병원·기관 등)의 권리침해 신고 이유 */
export const RIGHTS_REASONS = [
  "사실과 다른 내용으로 명예가 훼손됐어요",
  "사생활이나 개인정보가 드러났어요",
  "그 밖의 권리침해",
] as const;

/** 숨긴 글을 다시 보이거나 지울지 정하는 기한 (임시조치 최대 기간) */
export const TAKEDOWN_DAYS = 30;

// ---------- 보관 기한 (src/lib/retention.ts, 개인정보처리방침과 같아야 한다) ----------

/** 운영자가 이 기간 안에 확인하지 못한 면허 사진은 지우고 다시 올려 달라고 안내한다. */
export const LICENSE_PENDING_DAYS = 7;
/** 면허 확인을 마치지 않은 계정(제출 전·반려)은 마지막 활동 뒤 이 기간이 지나면 지운다. */
export const UNFINISHED_ACCOUNT_DAYS = 30;
/** 권리침해 신고자의 연락처는 처리 뒤 이 기간이 지나면 지운다. */
export const RIGHTS_CONTACT_DAYS = 30;
/** 처리가 끝난 신고와 숨김 처리 기록은 이 기간이 지나면 지운다. */
export const MODERATION_RECORD_DAYS = 365;
/** 운영자 작업 기록 보관 기간 (법정 최소 1년, 경우에 따라 2년이라 2년으로 둔다) */
export const ADMIN_LOG_DAYS = 730;

// ---------- 일하기 좋은 병원 목록 ----------

/** 이 수 이상 답한 병원만 목록에 넣는다 (근무 제도 분포를 비율로 보여주는 기준과 같다). */
export const BEST_MIN_RESPONSES = 5;
/** 좋은 쪽 응답이 이 비율 이상인 병원만. 나쁜 쪽 순위는 만들지 않는다. */
export const BEST_MIN_SHARE = 0.6;
/** 목록 제목. recommend는 '동료에게 추천', 나머지는 POLICY_FIELDS의 좋은 쪽 답 */
export const BEST_TITLES: Record<"recommend" | PolicyKey, string> = {
  recommend: "동료에게 추천하는 곳",
  team_climate: "동료끼리 서로 돕는 곳",
  leave_usage: "연차를 자유롭게 쓰는 곳",
  parental_leave: "육아휴직을 실제로 쓰는 곳",
  overtime: "대부분 정시에 퇴근하는 곳",
};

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
  { key: "rating_management", label: "경영진" },
] as const;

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

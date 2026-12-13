/**
 * 연봉을 최저임금과 견줄 수 있는 시급으로 환산한다.
 * 인터뷰: "전문직인데 업무강도에 비해 연봉이 최저시급과 크게 차이 나지 않는다" → 연봉 숫자만으로는 이게 안 보인다.
 */

/** 연도별 최저시급(원), 고용노동부 고시. 매년 8월 초 다음 해 금액이 고시되면 추가한다. */
export const MINIMUM_WAGE: Readonly<Record<number, number>> = {
  2021: 8720,
  2022: 9160,
  2023: 9620,
  2024: 9860,
  2025: 10030,
  2026: 10320,
  2027: 10700,
};

const WEEKS_PER_MONTH = 365 / 7 / 12; // ≈ 4.345

/**
 * 주 근무시간 → 한 주에 임금이 계산되는 시간.
 * 주 40시간까지는 그대로, 넘는 시간은 연장근로 가산(1.5배), 주 15시간 이상이면 주휴시간(40시간 기준 8시간)을 더한다.
 * 최저임금 월 환산액(주 40시간 → 월 209시간)과 같은 방식이다.
 */
export function paidWeeklyHours(weeklyHours: number) {
  const regular = Math.min(weeklyHours, 40);
  const overtime = Math.max(weeklyHours - 40, 0) * 1.5;
  const weeklyHoliday = weeklyHours >= 15 ? (regular / 40) * 8 : 0;
  return regular + overtime + weeklyHoliday;
}

export type WageCompare = {
  /** 환산 시급(원) */
  hourly: number;
  /** 그 해 최저시급(원) */
  minimum: number;
  /** 환산 시급 ÷ 최저시급 */
  ratio: number;
};

/**
 * 연봉(만원, 세전)·주 근무시간·기준 연도로 환산 시급과 최저시급 대비 배수를 구한다.
 * 근무시간을 모르거나 그 해 최저시급이 표에 없으면 null.
 * 연봉에 인센티브·퇴직금이 섞여 있을 수 있어 참고용 추정치이며, 최저임금 위반 여부 판단이 아니다.
 */
export function compareToMinimumWage(
  annualManwon: number,
  weeklyHours: number | null,
  baseYear: number,
): WageCompare | null {
  const minimum = MINIMUM_WAGE[baseYear];
  if (!minimum || !weeklyHours || weeklyHours <= 0) return null;
  const monthlyPay = (annualManwon * 10000) / 12;
  const hourly = Math.round(monthlyPay / (paidWeeklyHours(weeklyHours) * WEEKS_PER_MONTH));
  return { hourly, minimum, ratio: hourly / minimum };
}

/** 최저시급 대비 배수를 "1.4배"처럼. 1.1배 미만이면 최저임금 수준으로 본다. */
export function ratioLabel(ratio: number) {
  return `${ratio.toFixed(1)}배`;
}

export const NEAR_MINIMUM = 1.1;

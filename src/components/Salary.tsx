import type { BenefitSummary, SalaryRow } from "@/lib/queries";
import { won } from "@/lib/format";
import { compareToMinimumWage, MINIMUM_WAGE, NEAR_MINIMUM, ratioLabel } from "@/lib/wage";

/** 표 한 칸: 환산 시급과 그 해 최저시급 대비 배수. 주 근무시간이 없으면 계산하지 않는다. */
export function WageRatio({ row }: { row: Pick<SalaryRow, "annual_salary" | "weekly_hours" | "base_year"> }) {
  const c = compareToMinimumWage(row.annual_salary, row.weekly_hours, row.base_year);
  if (!c) return <span className="text-slate-400" title="주 근무시간이 없어 계산할 수 없어요">-</span>;
  return (
    <span className="whitespace-nowrap">
      {won(c.hourly)}
      <span className="block text-xs text-slate-500">최저시급의 {ratioLabel(c.ratio)}</span>
      {c.ratio < NEAR_MINIMUM && <span className="block text-xs font-medium text-amber-700">최저임금 수준</span>}
    </span>
  );
}

/** 여러 연봉의 최저시급 대비 배수 평균. 연도마다 최저시급이 달라 건별 배수를 평균한다. */
export function averageWageRatio(rows: SalaryRow[]) {
  const list = rows.flatMap((r) => {
    const c = compareToMinimumWage(r.annual_salary, r.weekly_hours, r.base_year);
    return c ? [c] : [];
  });
  if (!list.length) return null;
  return {
    count: list.length,
    ratio: list.reduce((sum, c) => sum + c.ratio, 0) / list.length,
    hourly: Math.round(list.reduce((sum, c) => sum + c.hourly, 0) / list.length),
    nearMinimum: list.filter((c) => c.ratio < NEAR_MINIMUM).length,
  };
}

/** 환산 방식 안내. 숫자를 단정적으로 읽지 않도록 표 아래에 붙인다. */
export function WageNote() {
  const years = Object.keys(MINIMUM_WAGE).map(Number);
  const latest = Math.max(...years.filter((y) => y <= new Date().getFullYear()));
  return (
    <p className="text-xs text-slate-500">
      시급 환산: 세전 연봉 ÷ 12 ÷ 월 유급시간(주 근무시간에 주휴시간과 주 40시간 초과분 1.5배를 반영). 비교 기준은 등록한
      기준 연도의 최저시급이에요({latest}년 {won(MINIMUM_WAGE[latest])}). 연봉에 인센티브·퇴직금이 섞여 있을 수 있어
      참고용 추정치이며, 최저임금 위반 여부를 판단한 것은 아니에요.
    </p>
  );
}

/** 처우·복지 항목별 체크 비율 */
export function BenefitSummaryList({ summary }: { summary: BenefitSummary }) {
  if (summary.total === 0) return <p className="text-sm text-slate-400">아직 응답이 없어요.</p>;
  return (
    <ul className="space-y-2">
      {summary.items.map(({ item, count }) => (
        <li key={item} className="grid grid-cols-[9.5rem_1fr_3.5rem] items-center gap-3 text-sm">
          <span className="text-slate-600">{item}</span>
          <span className="h-2 overflow-hidden rounded-full bg-slate-100">
            <span className="block h-full rounded-full bg-teal-500" style={{ width: `${(count / summary.total) * 100}%` }} />
          </span>
          <span className="text-right text-xs text-slate-500">
            <b className="text-sm text-slate-800">{count}</b>/{summary.total}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * 표 한 칸: 체크한 처우·복지와 자유 입력 복지.
 * 빈 배열은 '체크한 항목이 없다'(예: 4대보험 없음)는 응답이라 응답이 없던 예전 연봉(null, "-")과 구분해 보여준다.
 */
export function BenefitCell({ row }: { row: Pick<SalaryRow, "benefit_items" | "benefits"> }) {
  const items = row.benefit_items;
  if (!items?.length && !row.benefits) {
    return <span className="text-xs text-slate-500">{items ? "체크 항목 없음" : "-"}</span>;
  }
  return (
    <span className="flex flex-wrap gap-1">
      {items?.map((b) => (
        <span key={b} className="whitespace-nowrap rounded bg-teal-50 px-1.5 py-0.5 text-xs text-teal-800">
          {b}
        </span>
      ))}
      {items?.length === 0 && (
        <span className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">체크 항목 없음</span>
      )}
      {row.benefits && <span className="text-xs text-slate-600">{row.benefits}</span>}
    </span>
  );
}

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { choice, FormError, integer, text, toFormState, type FormState } from "@/lib/form";
import { BENEFIT_ITEMS, HOSPITAL_TYPES, INCENTIVE_TYPES, PROFESSIONS, REGIONS } from "@/lib/constants";

export async function createSalary(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/salaries/new");
  let hospitalId: number | null;
  try {
    hospitalId = integer(fd, "hospital_id", "병원", { min: 1, optional: true });
    let region: string;
    let hospitalType: string;
    if (hospitalId) {
      const h = await get<{ region: string; type: string }>("SELECT region, type FROM hospitals WHERE id = ?", hospitalId);
      if (!h) throw new FormError("선택한 병원을 찾을 수 없습니다.");
      region = h.region;
      hospitalType = h.type;
    } else {
      region = choice(fd, "region", "지역", REGIONS);
      hospitalType = choice(fd, "hospital_type", "병원 유형", HOSPITAL_TYPES);
    }
    const profession = choice(fd, "profession", "직종", PROFESSIONS);
    const career = integer(fd, "career_years", "경력", { min: 0, max: 50 })!;
    const annual = integer(fd, "annual_salary", "연봉", { min: 1000, max: 30000 })!;
    const incentiveType = choice(fd, "incentive_type", "인센티브 방식", INCENTIVE_TYPES);
    const perCase = integer(fd, "per_case_incentive", "건당 수당", { min: 0, max: 200000, optional: true });
    const weeklyHours = integer(fd, "weekly_hours", "주 근무시간", { min: 1, max: 100, optional: true });
    const dailyPatients = integer(fd, "daily_patients", "일 평균 환자 수", { min: 0, max: 300, optional: true });
    // 체크한 항목만 목록 순서대로 저장한다. 아무것도 체크하지 않았으면 빈 배열(= 해당 없음)로 남긴다.
    const checked = fd.getAll("benefit_items").map(String);
    const benefitItems = JSON.stringify(BENEFIT_ITEMS.filter((b) => checked.includes(b)));
    const benefits = text(fd, "benefits", "그 밖의 복지", { max: 500, optional: true });
    const thisYear = new Date().getFullYear();
    const baseYear = integer(fd, "base_year", "기준 연도", { min: thisYear - 5, max: thisYear })!;

    await run(
      `INSERT INTO salaries (hospital_id, user_id, profession, career_years, region, hospital_type, annual_salary,
                             incentive_type, per_case_incentive, weekly_hours, daily_patients, benefits,
                             benefit_items, base_year)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      hospitalId,
      user.id,
      profession,
      career,
      region,
      hospitalType,
      annual,
      incentiveType,
      incentiveType === "도수 건당" ? perCase : null,
      weeklyHours,
      dailyPatients,
      benefits || null,
      benefitItems,
      baseYear,
    );
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/salaries");
  if (hospitalId) revalidatePath(`/hospitals/${hospitalId}`);
  redirect(hospitalId ? `/hospitals/${hospitalId}#salaries` : "/salaries");
}

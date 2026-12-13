import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, CheckboxGroup, Field, Select } from "@/components/ui";
import { createSalary } from "@/app/actions/salaries";
import { requireUser } from "@/lib/auth";
import { listHospitalOptions } from "@/lib/queries";
import { BENEFIT_ITEMS, HOSPITAL_TYPES, INCENTIVE_TYPES, PROFESSIONS, REGIONS } from "@/lib/constants";

export const metadata: Metadata = { title: "연봉 등록" };

export default async function NewSalaryPage({ searchParams }: { searchParams: Promise<{ hospital?: string }> }) {
  const user = await requireUser("/salaries/new");
  const hospitals = await listHospitalOptions();
  const preselect = (await searchParams).hospital ?? "";
  const thisYear = new Date().getFullYear();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-2xl font-bold">연봉·처우 등록</h1>
      <p className="mb-5 text-sm text-ink-500">
        익명으로 저장되며, 등록하면 모든 연봉·리뷰 정보를 열람할 수 있어요.
      </p>
      <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
        <p className="font-semibold">이렇게 공개돼요</p>
        <p className="mt-1 text-brand-800">
          직종 · 경력 구간(예: 3~5년) · 연봉 · 근무 조건만 보여요. 닉네임과 정확한 연차는 공개되지 않아요.
        </p>
        <p className="mt-2 font-semibold">병원이 알게 될까 걱정된다면</p>
        <p className="mt-1 text-brand-800">
          근로계약서에 급여 비공개 조항이 있거나 이 병원에 같은 직종이 혼자라면, 병원을 선택하지 말고 지역·유형만
          입력하세요. 병원과 연결되지 않고 지역·직종별 통계에만 반영돼요.
        </p>
      </div>
      <Card>
        <ActionForm action={createSalary} submitLabel="등록하기">
          <Field
            label="병원·센터 (선택)"
            hint="목록에 없거나 근무지를 밝히고 싶지 않으면 비워두고 아래에 지역/유형을 선택하세요."
          >
            <select name="hospital_id" defaultValue={preselect} className="input">
              <option value="">선택 안 함</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.region})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="지역" hint="병원을 선택하면 자동 적용">
              <Select name="region" options={REGIONS} placeholder="선택" defaultValue={user.region} />
            </Field>
            <Field label="근무지 유형" hint="병원을 선택하면 자동 적용">
              <Select name="hospital_type" options={HOSPITAL_TYPES} placeholder="선택" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="직종">
              <Select name="profession" options={PROFESSIONS} defaultValue={user.profession} required />
            </Field>
            <Field label="경력(년)">
              <input name="career_years" type="number" min={0} max={50} defaultValue={user.career_years} required className="input" />
            </Field>
            <Field label="기준 연도">
              <input name="base_year" type="number" min={thisYear - 5} max={thisYear} defaultValue={thisYear} required className="input" />
            </Field>
          </div>
          <Field label="연봉 (세전, 만원)" hint="인센티브 포함 연간 총액. 예) 3800">
            <input name="annual_salary" type="number" min={1000} max={30000} required className="input" placeholder="3800" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="인센티브 방식">
              <Select name="incentive_type" options={INCENTIVE_TYPES} required defaultValue="없음" />
            </Field>
            <Field label="도수 건당 수당 (원)" hint="'도수 건당'인 경우만">
              <input name="per_case_incentive" type="number" min={0} max={200000} className="input" placeholder="예) 10000" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="주 근무시간 (선택)" hint="입력하면 최저시급과 비교한 시급으로도 보여줘요.">
              <input name="weekly_hours" type="number" min={1} max={100} className="input" placeholder="예) 44" />
            </Field>
            <Field label="일 평균 담당 환자 (선택)">
              <input name="daily_patients" type="number" min={0} max={300} className="input" placeholder="예) 20" />
            </Field>
          </div>
          <CheckboxGroup
            name="benefit_items"
            label="받고 있는 처우·복지"
            hint="해당하는 것을 모두 체크하세요. 프리랜서(3.3%) 계약이라 4대보험이 없다면 비워두면 돼요."
            options={BENEFIT_ITEMS}
          />
          <Field label="그 밖의 복지 (선택)" hint="토요일 격주 근무, 기숙사, 건강검진 등">
            <textarea name="benefits" maxLength={500} className="input min-h-20" />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}

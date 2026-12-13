import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, Field, Select } from "@/components/ui";
import { createHospital } from "@/app/actions/hospitals";
import { requireUser } from "@/lib/auth";
import { HOSPITAL_TYPES, REGIONS } from "@/lib/constants";

export const metadata: Metadata = { title: "병원·센터 등록" };

export default async function NewHospitalPage() {
  await requireUser("/hospitals/new");
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-2xl font-bold">병원·센터 등록</h1>
      <p className="mb-5 text-sm text-slate-500">
        찾는 곳이 없다면 등록해 주세요. 병원뿐 아니라 운동재활·필라테스 센터, 아동발달센터도 등록할 수 있고, 등록 후
        바로 리뷰를 쓸 수 있어요.
      </p>
      <Card>
        <ActionForm action={createHospital} submitLabel="등록하기">
          <Field label="병원·센터 이름" hint="간판에 적힌 정식 명칭으로 입력해 주세요.">
            <input name="name" required minLength={2} maxLength={60} className="input" placeholder="예) 튼튼정형외과의원" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="지역">
              <Select name="region" options={REGIONS} placeholder="선택" required />
            </Field>
            <Field label="유형">
              <Select name="type" options={HOSPITAL_TYPES} placeholder="선택" required />
            </Field>
          </div>
          <Field label="주소 (선택)" hint="시/구/동까지만 적어도 돼요. 목록에 함께 보여서 출퇴근 거리를 가늠하는 데 쓰여요.">
            <input name="address" maxLength={120} className="input" placeholder="예) 서울 강남구 역삼동" />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}

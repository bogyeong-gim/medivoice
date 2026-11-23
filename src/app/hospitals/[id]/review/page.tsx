import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, Field, StarInput } from "@/components/ui";
import { createReview } from "@/app/actions/hospitals";
import { requireUser } from "@/lib/auth";
import { getHospital, hasReviewed } from "@/lib/queries";
import { RATING_FIELDS } from "@/lib/constants";

export const metadata: Metadata = { title: "리뷰 쓰기" };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const hospital = Number.isInteger(id) && id > 0 ? getHospital(id) : undefined;
  if (!hospital) notFound();
  const user = await requireUser(`/hospitals/${hospital.id}/review`);

  if (hasReviewed(hospital.id, user.id)) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <p className="font-semibold">이 병원에는 이미 리뷰를 작성했어요.</p>
        <Link href={`/hospitals/${hospital.id}`} className="btn-secondary mt-4">
          병원으로 돌아가기
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm text-slate-500">
        {hospital.region} · {hospital.type}
      </p>
      <h1 className="mb-1 text-2xl font-bold">{hospital.name} 리뷰 쓰기</h1>
      <p className="mb-5 text-sm text-slate-500">
        작성자 정보는 공개되지 않으며 <b>직종({user.profession})과 재직 상태</b>만 표시됩니다.
      </p>
      <Card>
        <ActionForm action={createReview.bind(null, hospital.id)} submitLabel="리뷰 등록">
          <Field label="재직 상태">
            <div className="flex gap-4 text-sm">
              {["재직 중", "퇴사"].map((s) => (
                <label key={s} className="flex items-center gap-1.5">
                  <input type="radio" name="status" value={s} required /> {s}
                </label>
              ))}
            </div>
          </Field>

          <div className="space-y-3 rounded-xl bg-slate-50 p-4">
            <StarInput name="rating_overall" label="총점" />
            {RATING_FIELDS.map((f) => (
              <StarInput key={f.key} name={f.key} label={f.label} />
            ))}
          </div>

          <Field label="한줄 평">
            <input name="title" required minLength={5} maxLength={80} className="input" placeholder="예) 배울 건 많지만 인센티브 구조가 아쉬워요" />
          </Field>
          <Field label="장점" hint="20자 이상. 교육, 장비, 분위기, 근무 시간 등">
            <textarea name="pros" required minLength={20} maxLength={2000} className="input" />
          </Field>
          <Field label="단점" hint="20자 이상. 특정인의 실명이나 신상은 쓰지 마세요.">
            <textarea name="cons" required minLength={20} maxLength={2000} className="input" />
          </Field>
          <Field label="경영진에게 한마디 (선택)">
            <textarea name="advice" maxLength={1000} className="input min-h-20" />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, Field, Select } from "@/components/ui";
import { signup } from "@/app/actions/auth";
import { PROFESSIONS, REGIONS } from "@/lib/constants";
import { safeNext } from "@/lib/form";

export const metadata: Metadata = { title: "회원가입" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-1 text-2xl font-bold">회원가입</h1>
      <p className="mb-5 text-sm text-slate-500">
        닉네임과 직종만 공개됩니다. 실명·연락처·IP는 수집하지 않아요.
      </p>
      <Card>
        <ActionForm action={signup} submitLabel="가입하기">
          <input type="hidden" name="next" value={next} />
          <Field label="닉네임" hint="2~16자, 한글·영문·숫자·_ (실명이나 병원을 짐작할 수 있는 닉네임은 피해주세요)">
            <input name="nickname" required minLength={2} maxLength={16} className="input" autoComplete="username" />
          </Field>
          <Field label="비밀번호" hint="8자 이상">
            <input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" />
          </Field>
          <Field label="비밀번호 확인">
            <input name="password2" type="password" required minLength={8} className="input" autoComplete="new-password" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="직종">
              <Select name="profession" options={PROFESSIONS} placeholder="선택" required />
            </Field>
            <Field label="경력(년)">
              <input name="career_years" type="number" min={0} max={50} required className="input" placeholder="0 = 신입" />
            </Field>
          </div>
          <Field label="근무 지역">
            <Select name="region" options={REGIONS} placeholder="선택" required />
          </Field>
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" name="agree" className="mt-1" required />
            <span>
              <Link href="/guide" className="text-teal-700 underline" target="_blank">
                이용 규칙
              </Link>
              (환자 정보 게시 금지, 특정인 비방 금지)에 동의합니다.
            </span>
          </label>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            면허 인증(면허증 확인 후 인증 배지 부여)은 곧 제공될 예정입니다.
          </p>
        </ActionForm>
      </Card>
      <p className="mt-4 text-center text-sm text-slate-500">
        이미 계정이 있나요?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-teal-700 hover:underline">
          로그인
        </Link>
      </p>
    </div>
  );
}

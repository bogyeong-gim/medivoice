import Link from "next/link";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { SignupSteps } from "@/components/SignupSteps";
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
      <p className="mb-5 text-[15px] text-ink-600">
        메디보이스는 <b className="text-ink-900">면허(자격)를 확인한 의료인만</b> 가입할 수 있어요. 계정을 만든 다음
        면허증 사진을 올리면 운영자가 확인하고, 확인이 끝나면 가입이 완료돼요.
      </p>
      <SignupSteps current={1} />
      <Card>
        <ActionForm action={signup} submitLabel="다음: 면허 확인">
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
          <label className="flex items-start gap-2 text-sm text-ink-600">
            <input type="checkbox" name="agree" className="mt-1" required />
            <span>
              <Link href="/terms" className="text-brand-700 underline" target="_blank">
                이용약관
              </Link>
              과{" "}
              <Link href="/guide" className="text-brand-700 underline" target="_blank">
                이용 규칙
              </Link>
              (환자 정보 게시 금지, 특정인 비방 금지)에 동의하고,{" "}
              <Link href="/privacy" className="text-brand-700 underline" target="_blank">
                개인정보처리방침
              </Link>
              을 읽었어요.
            </span>
          </label>
          <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-900">
            <p className="font-semibold">다음 단계에서 필요한 것</p>
            <p className="mt-0.5 text-brand-800">
              면허증 사진 한 장 (간호조무사·언어재활사는 자격증). 사진은 확인이 끝나면 바로 지우고, 다른 회원에게는
              닉네임과 직종만 보여요.{" "}
              <Link href="/guide#license" className="underline" target="_blank">
                면허 확인 안내
              </Link>
            </p>
          </div>
        </ActionForm>
      </Card>
      <p className="mt-4 text-center text-sm text-ink-500">
        이미 계정이 있나요?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-brand-700 hover:underline">
          로그인
        </Link>
      </p>
    </div>
  );
}

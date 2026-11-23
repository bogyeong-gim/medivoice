import Link from "next/link";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, Field } from "@/components/ui";
import { login } from "@/app/actions/auth";
import { safeNext } from "@/lib/form";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-5 text-2xl font-bold">로그인</h1>
      <Card>
        <ActionForm action={login} submitLabel="로그인">
          <input type="hidden" name="next" value={next} />
          <Field label="닉네임">
            <input name="nickname" required className="input" autoComplete="username" />
          </Field>
          <Field label="비밀번호">
            <input name="password" type="password" required className="input" autoComplete="current-password" />
          </Field>
        </ActionForm>
      </Card>
      <p className="mt-4 text-center text-sm text-slate-500">
        처음이신가요?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-teal-700 hover:underline">
          회원가입
        </Link>
      </p>
    </div>
  );
}

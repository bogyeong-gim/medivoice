"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { FormState } from "@/lib/form";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  children: ReactNode;
  submitLabel: string;
  className?: string;
  /** 성공 시 입력값을 비운다 (댓글 등). 실패 시에는 입력값을 유지한다. */
  resetOnSuccess?: boolean;
  submitClassName?: string;
};

export default function ActionForm({ action, children, submitLabel, className, resetOnSuccess, submitClassName }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      className={className ?? "space-y-5"}
      onSubmit={(e) => {
        // <form action>을 쓰면 React가 실패 시에도 폼을 초기화하므로 직접 제출한다.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {children}
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.warnings && state.warnings.length > 0 && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
          <p className="font-semibold">올리기 전에 한 번 더 확인해 주세요</p>
          <ul className="mt-1 space-y-0.5">
            {state.warnings.map((w) => (
              <li key={w}>· {w}</li>
            ))}
          </ul>
          <p className="mt-1.5 text-[13px] text-amber-800">
            익명이어도 이런 내용이 있으면 작성자나 다른 사람이 누구인지 드러날 수 있어요. 고쳐서 다시 올리거나, 괜찮다면
            아래를 체크하고 다시 눌러 주세요.
          </p>
          <label className="mt-2 flex items-start gap-2 font-medium">
            <input type="checkbox" name="risk_ok" className="mt-1" />
            <span>확인했어요. 이대로 올릴게요.</span>
          </label>
        </div>
      )}
      {state?.ok && state.message && (
        <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={submitClassName ?? "btn-primary w-full sm:w-auto"}>
        {pending ? "처리 중…" : submitLabel}
      </button>
    </form>
  );
}

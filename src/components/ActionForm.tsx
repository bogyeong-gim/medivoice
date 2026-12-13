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
      <button type="submit" disabled={pending} className={submitClassName ?? "btn-primary w-full sm:w-auto"}>
        {pending ? "처리 중…" : submitLabel}
      </button>
    </form>
  );
}

const STEPS = ["계정 만들기", "면허 확인 서류 제출", "운영자 확인"] as const;

/** 가입 진행 단계. current는 지금 하고 있는 단계(1부터), 그 앞 단계는 끝난 것으로 보여 준다. */
export function SignupSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="가입 단계">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const now = n === current;
        return (
          <li
            key={label}
            aria-current={now ? "step" : undefined}
            className={`flex flex-col gap-1.5 border-t-[3px] pt-2.5 text-[13px] leading-snug sm:text-sm ${
              done || now ? "border-brand-600" : "border-ink-200"
            }`}
          >
            <span className={`font-semibold ${now ? "text-brand-700" : done ? "text-ink-500" : "text-ink-400"}`}>
              {done ? "완료" : `${n}단계`}
            </span>
            <span className={now ? "font-semibold text-ink-900" : "text-ink-500"}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

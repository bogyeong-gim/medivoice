import Link from "next/link";
import type { ReactNode } from "react";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Select({
  name,
  options,
  placeholder,
  defaultValue,
  required,
}: {
  name: string;
  options: readonly string[];
  placeholder?: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <select name={name} defaultValue={defaultValue ?? ""} required={required} className="input">
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export function Stars({ value, size = "sm" }: { value: number | null; size?: "sm" | "lg" }) {
  const v = value ?? 0;
  const pct = Math.max(0, Math.min(100, (v / 5) * 100));
  const cls = size === "lg" ? "text-2xl" : "text-sm";
  return (
    <span className={`relative inline-block leading-none ${cls}`} aria-label={`5점 만점에 ${v.toFixed(1)}점`}>
      <span className="text-slate-200">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden text-amber-400" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

/** JS 없이 동작하는 1~5점 선택 */
export function StarInput({ name, label }: { name: string; label: string }) {
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-2">
      <legend className="sr-only">{label}</legend>
      <span className="text-sm font-medium text-slate-700" aria-hidden>
        {label}
      </span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-sm text-slate-600 hover:border-teal-400 has-checked:border-teal-600 has-checked:bg-teal-600 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-teal-300"
          >
            <input type="radio" name={name} value={n} required className="sr-only" />
            {n}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** JS 없이 동작하는 단일 선택 (버튼 모양 라디오) */
export function ChoiceInput({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: readonly { value: string; label?: string }[];
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label
            key={o.value}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 hover:border-teal-400 has-checked:border-teal-600 has-checked:bg-teal-600 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-teal-300"
          >
            <input type="radio" name={name} value={o.value} required className="sr-only" />
            {o.label ?? o.value}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** JS 없이 동작하는 다중 선택 (버튼 모양 체크박스). 같은 name으로 여러 값이 전송된다. */
export function CheckboxGroup({
  name,
  label,
  hint,
  options,
}: {
  name: string;
  label: string;
  hint?: string;
  options: readonly string[];
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label
            key={o}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 hover:border-teal-400 has-checked:border-teal-600 has-checked:bg-teal-50 has-checked:text-teal-800 has-focus-visible:ring-2 has-focus-visible:ring-teal-300"
          >
            <input type="checkbox" name={name} value={o} className="accent-teal-600" />
            {o}
          </label>
        ))}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </fieldset>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}>{children}</section>;
}

export function SectionTitle({ title, href, more = "더보기" }: { title: string; href?: string; more?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {href && (
        <Link href={href} className="text-sm text-teal-700 hover:underline">
          {more}
        </Link>
      )}
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "teal" | "amber" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    teal: "bg-teal-50 text-teal-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">{children}</p>;
}

/** 기여 후 열람 안내 */
export function LockedNotice({ loggedIn, next }: { loggedIn: boolean; next: string }) {
  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5 text-center">
      <p className="font-semibold text-teal-900">🔒 리뷰 또는 연봉을 1건 등록하면 모든 정보를 볼 수 있어요</p>
      <p className="mt-1 text-sm text-teal-800">
        메디보이스는 서로의 경험을 나누는 만큼 함께 볼 수 있는 커뮤니티입니다.{" "}
        <Link href="/guide#privacy" className="underline">
          익명은 어떻게 지켜지나요?
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {loggedIn ? (
          <>
            <Link href="/salaries/new" className="btn-primary">
              연봉 등록하기
            </Link>
            <Link href="/hospitals" className="btn-secondary">
              병원 리뷰 쓰기
            </Link>
          </>
        ) : (
          <>
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className="btn-primary">
              회원가입
            </Link>
            <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-secondary">
              로그인
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

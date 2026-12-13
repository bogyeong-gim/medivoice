/**
 * error: 등록 실패 이유. ok + message: 성공 안내(같은 화면에 머무를 때).
 * warnings: 개인정보로 보이는 내용 등 확인이 필요한 점. 작성자가 확인 칸(risk_ok)을 체크하고 다시 보내면 등록된다.
 */
export type FormState = { error?: string; ok?: boolean; message?: string; warnings?: string[] } | undefined;

export class FormError extends Error {}

/**
 * 개인정보로 보이는 내용 검사 결과를 폼 응답으로 바꾼다. 막아야 하면 FormError를 던지고,
 * 확인이 필요한데 작성자가 아직 확인하지 않았으면 경고 응답을 돌려준다. 문제없으면 null.
 */
export function personalInfoGate(fd: FormData, risk: { block: string | null; warnings: string[] }): FormState | null {
  if (risk.block) throw new FormError(risk.block);
  if (risk.warnings.length && fd.get("risk_ok") !== "on") return { warnings: risk.warnings };
  return null;
}

export function text(
  fd: FormData,
  key: string,
  label: string,
  opts: { min?: number; max?: number; optional?: boolean } = {},
): string {
  const v = String(fd.get(key) ?? "").trim();
  if (!v) {
    if (opts.optional) return "";
    throw new FormError(`${label}을(를) 입력해 주세요.`);
  }
  if (opts.min && v.length < opts.min) throw new FormError(`${label}은(는) ${opts.min}자 이상이어야 합니다.`);
  if (opts.max && v.length > opts.max) throw new FormError(`${label}은(는) ${opts.max}자 이하여야 합니다.`);
  return v;
}

export function integer(
  fd: FormData,
  key: string,
  label: string,
  opts: { min?: number; max?: number; optional?: boolean } = {},
): number | null {
  const raw = String(fd.get(key) ?? "").trim().replace(/,/g, "");
  if (!raw) {
    if (opts.optional) return null;
    throw new FormError(`${label}을(를) 입력해 주세요.`);
  }
  const n = Number(raw);
  if (!Number.isInteger(n)) throw new FormError(`${label}은(는) 숫자로 입력해 주세요.`);
  if (opts.min !== undefined && n < opts.min) throw new FormError(`${label}은(는) ${opts.min} 이상이어야 합니다.`);
  if (opts.max !== undefined && n > opts.max) throw new FormError(`${label}은(는) ${opts.max} 이하여야 합니다.`);
  return n;
}

export function choice<T extends readonly string[]>(fd: FormData, key: string, label: string, options: T): T[number] {
  const v = String(fd.get(key) ?? "");
  if (!options.includes(v)) throw new FormError(`${label}을(를) 선택해 주세요.`);
  return v as T[number];
}

/** FormError만 사용자 메시지로 바꾸고, 그 외 오류(redirect 포함)는 그대로 던진다. */
export function toFormState(e: unknown): FormState {
  if (e instanceof FormError) return { error: e.message };
  throw e;
}

/** 외부 사이트로의 오픈 리다이렉트를 막는다. */
export function safeNext(v: FormDataEntryValue | string | null | undefined, fallback = "/") {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}

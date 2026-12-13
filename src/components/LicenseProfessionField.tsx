"use client";

import { useState } from "react";
import { LICENSE_DOCS, PROFESSIONS, type Profession } from "@/lib/constants";

/** 직종 고르기 + 그 직종에서 올릴 서류 이름. 직종을 바꾸면 서류 이름도 바로 바뀐다. */
export default function LicenseProfessionField({ defaultValue }: { defaultValue: string }) {
  const initial = (PROFESSIONS as readonly string[]).includes(defaultValue) ? (defaultValue as Profession) : "";
  const [profession, setProfession] = useState<Profession | "">(initial);

  return (
    <div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink-700">직종</span>
        <select
          name="profession"
          required
          className="input"
          value={profession}
          onChange={(e) => setProfession(e.currentTarget.value as Profession | "")}
        >
          <option value="">선택</option>
          {PROFESSIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-2 rounded-lg bg-brand-50 px-3.5 py-2.5 text-sm text-brand-900" aria-live="polite">
        올릴 서류: <b>{profession ? LICENSE_DOCS[profession] : "직종을 먼저 골라 주세요"}</b>
      </p>
    </div>
  );
}

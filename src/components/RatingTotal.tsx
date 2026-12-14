"use client";

import { useState, type ReactNode } from "react";
import { overallRating, RATING_FIELDS } from "@/lib/constants";

/**
 * 항목별 점수 입력(children)을 감싸고, 고른 점수의 평균을 총점으로 맨 아래에 보여 준다.
 * 입력은 그대로 폼 라디오라서 JS가 없어도 제출되고, 총점은 서버에서 같은 방식으로 다시 계산한다.
 */
export default function RatingTotal({ children }: { children: ReactNode }) {
  const [scores, setScores] = useState<Record<string, number>>({});
  const picked = RATING_FIELDS.map((f) => scores[f.key]).filter((n): n is number => n !== undefined);
  const done = picked.length === RATING_FIELDS.length;
  const total = done ? overallRating(picked) : null;

  return (
    <div
      className="space-y-3 rounded-xl bg-ink-50 p-4"
      onChange={(e) => {
        const input = e.target as HTMLInputElement;
        if (input.type === "radio" && RATING_FIELDS.some((f) => f.key === input.name)) {
          setScores((s) => ({ ...s, [input.name]: Number(input.value) }));
        }
      }}
    >
      {children}
      <div className="flex items-center justify-between border-t border-ink-200 pt-3" aria-live="polite">
        <span className="text-sm font-semibold text-ink-800">총점</span>
        {total !== null ? (
          <span className="text-lg font-bold tabular-nums text-brand-600">
            {total.toFixed(1)}
            <span className="text-sm font-medium text-ink-500"> / 5</span>
          </span>
        ) : (
          <span className="text-sm text-ink-500">
            항목을 모두 고르면 자동으로 계산돼요 ({picked.length}/{RATING_FIELDS.length})
          </span>
        )}
      </div>
    </div>
  );
}

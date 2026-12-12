// 리뷰 작성자가 법적 분쟁에 휘말리지 않도록 돕는 작성 요령. 리뷰 작성 화면과 이용 규칙에서 함께 쓴다.

const TIPS: { title: string; desc: string; bad?: string; good?: string }[] = [
  {
    title: "감정 대신 겪은 일을 쓰세요",
    desc: "평가는 읽는 사람이 합니다. 무슨 일이 있었는지가 다음 사람에게 더 큰 도움이 돼요.",
    bad: "원장 인성이 최악이다",
    good: "연차를 신청하면 다른 날로 바꾸라는 요구를 여러 번 받았다",
  },
  {
    title: "욕설·비하 표현은 쓰지 마세요",
    desc: "익명이어도 모욕적인 표현은 법적 분쟁의 빌미가 됩니다. 욕설이 있으면 등록되지 않아요.",
  },
  {
    title: "원장·동료를 특정하지 마세요",
    desc: "실명, 성씨, 직급과 성별처럼 누구인지 짐작할 수 있는 정보는 빼 주세요.",
  },
  {
    title: "나를 알아볼 단서는 빼 주세요",
    desc: "입·퇴사 날짜, 혼자 맡았던 업무, 특정 사건처럼 병원이 작성자를 짐작할 수 있는 내용은 피하세요.",
  },
];

export function SafeWritingTips({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "rounded-xl border border-amber-200 bg-amber-50 p-4" : ""}>
      {compact && <p className="mb-2 text-sm font-semibold text-amber-900">작성자를 지키는 리뷰 작성법</p>}
      <ul className={compact ? "space-y-2 text-sm text-amber-900" : "space-y-4"}>
        {TIPS.map((t) => (
          <li key={t.title}>
            <p className={compact ? "font-medium" : "font-semibold"}>{t.title}</p>
            <p className={compact ? "text-xs text-amber-800" : "text-sm text-slate-600"}>{t.desc}</p>
            {t.bad && t.good && (
              <p className={`mt-1 text-xs ${compact ? "text-amber-800" : "text-slate-600"}`}>
                <span className="text-red-600">✕</span> “{t.bad}” → <span className="text-teal-700">○</span> “{t.good}”
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className={`mt-3 text-xs ${compact ? "text-amber-700" : "text-slate-400"}`}>
        일반적인 안내이며 법률 자문을 대신하지 않습니다.
      </p>
    </div>
  );
}

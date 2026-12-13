// 면허 사진을 다루는 방식. 면허 확인 화면과 이용 규칙(/guide#license)에 함께 보여 준다.
// 실제 동작(src/app/actions/verify.ts, src/lib/license.ts)과 다르면 안 된다. 동작을 바꾸면 여기도 고친다.
const ITEMS = [
  ["운영자만 봐요", "다른 회원이나 병원에는 어떤 경우에도 보이지 않아요. 사진은 웹에서 바로 열 수 없는 비공개 보관함에 따로 둬요."],
  ["찍은 곳은 함께 보내지 않아요", "사진을 올리기 전에 이 화면에서 크기를 줄이면서, 사진에 붙어 있는 촬영 위치·기기 정보를 지워요."],
  ["확인이 끝나면 바로 지워요", "승인이든 반려든 확인이 끝나는 즉시 사진 파일을 지워요. 확인 전에 제출을 취소해도 바로 지워요."],
  ["이름·면허번호는 옮겨 적지 않아요", "회원 정보에 남는 건 ‘면허 확인 완료’와 직종뿐이에요. 리뷰와 글에는 지금처럼 닉네임과 직종만 보여요."],
  ["주민등록번호는 가리고 올려 주세요", "확인에 필요하지 않아요. 종이로 가리고 찍거나, 사진 편집으로 가린 뒤 올려 주세요."],
] as const;

export function LicenseHandling() {
  return (
    <ul className="space-y-3">
      {ITEMS.map(([title, desc]) => (
        <li key={title} className="flex gap-3">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className="mt-0.5 shrink-0 text-brand-600"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <div>
            <p className="font-semibold text-ink-900">{title}</p>
            <p className="text-sm text-ink-600">{desc}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

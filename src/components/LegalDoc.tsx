// 개인정보처리방침(/privacy)과 이용약관(/terms)이 함께 쓰는 틀.

export function DraftNotice() {
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">정식 출시 전 초안이에요</p>
      <p className="mt-0.5">
        지금 사이트가 실제로 동작하는 방식대로 적었어요. 정식으로 서비스를 열기 전에 법률 검토를 거쳐 확정하고, 그때
        시행일과 연락처를 채워요.
      </p>
    </div>
  );
}

export function DocSection({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="mb-2 text-lg font-bold text-ink-900">{title}</h2>
      <div className="space-y-2 text-[15px] leading-relaxed text-ink-700">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-ink-400">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** 두 칸짜리 표. 좁은 화면에서는 칸이 위아래로 쌓인다. */
export function DocTable({ head, rows }: { head: [string, string]; rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink-200">
      <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-ink-200 bg-ink-50 px-4 py-2.5 text-sm font-medium text-ink-600 sm:grid">
        <span>{head[0]}</span>
        <span>{head[1]}</span>
      </div>
      <dl className="divide-y divide-ink-100">
        {rows.map(([k, v], i) => (
          <div key={i} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
            <dt className="font-medium text-ink-900">{k}</dt>
            <dd className="text-ink-700">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 문서 첫머리의 목차 */
export function DocToc({ items }: { items: [id: string, title: string][] }) {
  return (
    <nav aria-label="목차" className="rounded-xl bg-ink-50 px-4 py-3 text-sm">
      <ol className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {items.map(([id, title], i) => (
          <li key={id}>
            <a href={`#${id}`} className="text-ink-700 hover:text-brand-700 hover:underline">
              {i + 1}. {title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

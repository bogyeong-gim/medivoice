"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/hospitals", label: "병원 리뷰" },
  { href: "/salaries", label: "연봉·처우" },
  { href: "/community", label: "커뮤니티" },
];

/** 지금 보고 있는 메뉴에 밑줄을 긋는다. 하위 경로(/hospitals/3 등)도 같은 메뉴로 본다. */
export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="주요 메뉴" className="order-3 flex w-full gap-7 text-[15px] font-medium text-ink-700 sm:order-none sm:w-auto">
      {NAV.map((n) => {
        const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`py-1 hover:text-ink-900 ${active ? "text-ink-900 shadow-[inset_0_-2px_0_var(--color-brand-600)]" : ""}`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

const NAV = [
  { href: "/hospitals", label: "병원 리뷰" },
  { href: "/salaries", label: "연봉·처우" },
  { href: "/community", label: "커뮤니티" },
];

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold text-teal-700">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-sm text-white">M</span>
          메디보이스
        </Link>
        <nav className="order-3 flex w-full gap-5 text-sm font-medium text-slate-600 sm:order-none sm:w-auto">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-teal-700">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 text-sm">
          {user ? (
            <Link href="/me" className="rounded-lg px-3 py-1.5 text-slate-700 hover:bg-slate-100">
              <span className="text-slate-500">{user.profession}</span> · {user.nickname}
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-1.5 text-slate-700 hover:bg-slate-100">
                로그인
              </Link>
              <Link href="/signup" className="btn-primary py-1.5">
                가입하기
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

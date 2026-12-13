import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoMark } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-10 border-b border-ink-200 bg-white/95 backdrop-blur">
      <div className="container-x flex flex-wrap items-center gap-x-8 gap-y-2 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-[19px] font-bold tracking-tight text-ink-900">
          <LogoMark />
          메디보이스
        </Link>
        <NavLinks />
        <div className="ml-auto flex items-center gap-1.5 text-[15px]">
          {user ? (
            <Link href="/me" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink-700 hover:bg-ink-50">
              <span className="rounded-md bg-ink-100 px-2 py-1 text-[13px] text-ink-700">{user.profession}</span>
              {user.nickname}
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3.5 py-2.5 text-ink-700 hover:bg-ink-50">
                로그인
              </Link>
              <Link href="/signup" className="btn-primary min-h-10 px-4">
                가입하기
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

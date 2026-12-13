import Link from "next/link";
import { after } from "next/server";
import { getCurrentUser, isMember } from "@/lib/auth";
import { pendingLicenseCount } from "@/lib/queries";
import { openReportCount } from "@/lib/reports";
import { maybeRunRetention } from "@/lib/retention";
import { LogoMark } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";

const SIGNUP_STATE = {
  unverified: "면허 확인 필요",
  rejected: "면허 다시 제출",
  pending: "면허 확인 중",
} as const;

export default async function Header() {
  // 모든 페이지에 있는 머리글에서, 한 시간에 한 번 보관 기한 정리를 한다 (화면을 보낸 뒤에).
  // Vercel에서는 매일 정해진 시각의 예약 작업(/api/cron/cleanup)이 대신한다.
  after(() => maybeRunRetention());
  const user = await getCurrentUser();
  const adminLinks = user?.is_admin
    ? await Promise.all([pendingLicenseCount(), openReportCount()]).then(([licenses, reports]) => [
        { href: "/admin/verifications", label: "면허 확인", count: licenses },
        { href: "/admin/reports", label: "신고", count: reports },
      ])
    : [];
  return (
    <header className="sticky top-0 z-10 border-b border-ink-200 bg-white/95 backdrop-blur">
      <div className="container-x flex flex-wrap items-center gap-x-8 gap-y-2 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-[19px] font-bold tracking-tight text-ink-900">
          <LogoMark />
          메디보이스
        </Link>
        <NavLinks />
        <div className="ml-auto flex items-center gap-1.5 text-[15px]">
          {adminLinks.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-ink-700 hover:bg-ink-50"
            >
              {a.label}
              <span
                className={`min-w-6 rounded-full px-1.5 text-center text-[13px] font-semibold ${a.count ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-500"}`}
              >
                {a.count}
              </span>
            </Link>
          ))}
          {user && isMember(user) ? (
            <Link href="/me" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink-700 hover:bg-ink-50">
              <span className="rounded-md bg-ink-100 px-2 py-1 text-[13px] text-ink-700">{user.profession}</span>
              {user.nickname}
            </Link>
          ) : user ? (
            // 계정은 만들었지만 면허 확인이 끝나지 않은 사람: 가입을 마저 하도록 면허 확인 화면으로
            <Link href="/verify" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink-700 hover:bg-ink-50">
              <span className="rounded-md bg-amber-50 px-2 py-1 text-[13px] font-medium text-amber-900">
                {SIGNUP_STATE[user.verify_status as keyof typeof SIGNUP_STATE] ?? "면허 확인 필요"}
              </span>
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

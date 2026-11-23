import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "메디보이스 | 의료인 병원 리뷰·연봉·커뮤니티", template: "%s | 메디보이스" },
  description: "물리치료사, 도수치료사, 방사선사, 간호사 등 병원에서 일하는 의료인을 위한 병원 리뷰, 연봉·처우 정보, 익명 커뮤니티",
};

// 모든 페이지가 로그인 상태와 최신 DB 데이터를 사용하므로 요청 시마다 렌더링한다.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap gap-x-4 gap-y-1 px-4 py-6 text-xs text-slate-500">
            <span>© 메디보이스 — 의료인을 위한 익명 커뮤니티 (MVP)</span>
            <Link href="/guide" className="hover:underline">
              이용 규칙
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}

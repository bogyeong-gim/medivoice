import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { LogoMark } from "@/components/Logo";
// 한글 본문용 글꼴. 글자 범위별로 나뉜 파일이라 화면에 쓰인 글자가 든 조각만 내려받는다.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "메디보이스 | 의료인 병원 리뷰·연봉·커뮤니티", template: "%s | 메디보이스" },
  description: "물리치료사, 도수치료사, 방사선사, 간호사 등 병원에서 일하는 의료인을 위한 병원 리뷰, 연봉·처우 정보, 익명 커뮤니티",
};

// 모든 페이지가 로그인 상태와 최신 DB 데이터를 사용하므로 요청 시마다 렌더링한다.
export const dynamic = "force-dynamic";

const FOOTER_LINKS = [
  {
    title: "서비스",
    links: [
      { href: "/hospitals", label: "병원 리뷰" },
      { href: "/salaries", label: "연봉·처우" },
      { href: "/community", label: "커뮤니티" },
    ],
  },
  {
    title: "안내",
    links: [
      { href: "/guide", label: "이용 규칙" },
      { href: "/guide#privacy", label: "작성자 보호" },
      { href: "/guide#safe-writing", label: "안전하게 리뷰 쓰는 법" },
    ],
  },
  {
    title: "약관·신고",
    links: [
      { href: "/terms", label: "이용약관" },
      { href: "/privacy", label: "개인정보처리방침" },
      { href: "/report", label: "권리침해 신고" },
    ],
  },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="site-main flex-1">{children}</main>
        <footer className="bg-ink-900 text-ink-200">
          <div className="container-x pt-12 pb-8">
            <div className="flex flex-wrap gap-x-14 gap-y-8">
              <div className="min-w-0 flex-[1_1_280px]">
                <p className="flex items-center gap-2.5 text-lg font-bold text-white">
                  <LogoMark size={26} inverted />
                  메디보이스
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink-300">
                  병원에서 일하는 의료인을 위한 익명 병원 리뷰·연봉 서비스
                </p>
              </div>
              <div className="grid min-w-0 flex-[2_1_320px] grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-6 text-sm">
                {FOOTER_LINKS.map((g) => (
                  <div key={g.title} className="flex flex-col gap-2.5">
                    <span className="font-semibold text-white">{g.title}</span>
                    {g.links.map((l) => (
                      <Link key={l.href} href={l.href} className="text-ink-300 hover:text-white hover:underline">
                        {l.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-10 border-t border-ink-700 pt-5 text-[13px] text-ink-300">
              © {new Date().getFullYear()} 메디보이스 — 의료인을 위한 익명 커뮤니티 (MVP)
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

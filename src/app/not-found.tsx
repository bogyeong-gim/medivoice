import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-5xl font-extrabold text-brand-600">404</p>
      <p className="mt-3 text-ink-600">페이지를 찾을 수 없어요.</p>
      <Link href="/" className="btn-primary mt-6">
        홈으로
      </Link>
    </div>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "탈퇴 완료", robots: { index: false } };

export default function GoodbyePage() {
  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="text-xl font-bold">탈퇴가 끝났어요</h1>
        <p className="mt-2 text-[15px] text-ink-600">
          계정과 함께 쓴 리뷰·연봉·글·댓글을 모두 지웠어요. 그동안 경험을 나눠 주셔서 고마워요.
        </p>
        <Link href="/" className="btn-primary mt-5">
          처음 화면으로
        </Link>
      </Card>
    </div>
  );
}

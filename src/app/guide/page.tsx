import type { Metadata } from "next";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "이용 규칙" };

const RULES = [
  ["환자 정보 금지", "환자의 이름, 사진, 차트, 진단 내용 등 개인을 알아볼 수 있는 의료정보는 절대 올리지 마세요."],
  ["특정인 비방 금지", "원장·동료의 실명이나 특정 가능한 정보를 쓰지 마세요. 병원 리뷰는 제도와 환경에 대해 사실에 근거해 작성해 주세요."],
  ["허위 정보 금지", "직접 경험하지 않은 병원의 리뷰, 사실과 다른 연봉 정보는 삭제될 수 있습니다."],
  ["광고·홍보 금지", "병원 홍보, 의료광고, 세미나·제품 판매 글은 허용되지 않습니다."],
  ["익명성 존중", "다른 사용자의 신원을 추측하거나 공개하려는 시도를 하지 마세요."],
];

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-5 text-2xl font-bold">이용 규칙</h1>
      <Card>
        <ol className="space-y-4">
          {RULES.map(([title, desc], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-slate-600">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

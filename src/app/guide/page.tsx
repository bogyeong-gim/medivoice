import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { SafeWritingTips } from "@/components/SafeWriting";

export const metadata: Metadata = { title: "이용 규칙" };

const RULES = [
  ["환자 정보 금지", "환자의 이름, 사진, 차트, 진단 내용 등 개인을 알아볼 수 있는 의료정보는 절대 올리지 마세요."],
  ["특정인 비방 금지", "원장·동료의 실명이나 특정 가능한 정보를 쓰지 마세요. 병원 리뷰는 제도와 환경에 대해 사실에 근거해 작성해 주세요."],
  ["허위 정보 금지", "직접 경험하지 않은 병원의 리뷰, 사실과 다른 연봉 정보는 삭제될 수 있습니다."],
  ["광고·홍보 금지", "병원 홍보, 의료광고, 세미나·제품 판매 글은 허용되지 않습니다."],
  ["익명성 존중", "다른 사용자의 신원을 추측하거나 공개하려는 시도를 하지 마세요."],
];

// 화면에 실제로 구현된 동작만 적는다. 기능이 바뀌면 이 목록도 함께 고친다.
const PRIVACY = [
  ["리뷰에 닉네임이 나오지 않아요", "직종과 재직 상태만 보이고, 같은 직종이 적은 병원이라면 직종도 숨길 수 있어요."],
  ["작성 날짜는 월 단위로만 보여요", "퇴사 직후에 쓴 리뷰라도 날짜로 작성자를 짐작하기 어렵게 했어요."],
  ["연봉은 경력 구간으로만 보여요", "정확한 연차 대신 ‘3~5년’처럼 구간으로 표시하고, 병원을 지정하지 않고 지역·직종 통계로만 등록할 수도 있어요."],
  ["실명·연락처를 받지 않아요", "가입할 때 닉네임, 직종, 경력, 지역만 받고 회원 정보에 IP를 저장하지 않아요."],
];

function NumberedList({ items }: { items: string[][] }) {
  return (
    <ol className="space-y-4">
      {items.map(([title, desc], i) => (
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
  );
}

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <section>
        <h1 className="mb-5 text-2xl font-bold">이용 규칙</h1>
        <Card>
          <NumberedList items={RULES} />
        </Card>
      </section>

      <section id="privacy" className="scroll-mt-20">
        <h2 className="mb-1 text-xl font-bold">작성자 보호</h2>
        <p className="mb-4 text-sm text-slate-500">병원이 작성자를 알아내지 못하도록 이렇게 설계했어요.</p>
        <Card>
          <NumberedList items={PRIVACY} />
        </Card>
      </section>

      <section id="safe-writing" className="scroll-mt-20">
        <h2 className="mb-4 text-xl font-bold">안전하게 리뷰 쓰는 법</h2>
        <Card>
          <SafeWritingTips />
        </Card>
      </section>
    </div>
  );
}

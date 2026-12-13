import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { SafeWritingTips } from "@/components/SafeWriting";
import { LicenseHandling } from "@/components/LicenseHandling";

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
  ["리뷰와 커뮤니티 글이 서로 이어지지 않아요", "리뷰에는 닉네임이 없어서 같은 사람이 쓴 커뮤니티 글과 이어 볼 수 없어요. 다만 커뮤니티 글은 닉네임이 보여서, 같은 닉네임의 글을 모아 보면 누구인지 짐작될 수 있으니 구체적인 일은 리뷰에만 써 주세요."],
  ["올리기 전에 개인정보를 확인해요", "전화번호, 이메일, ‘김OO 실장’ 같은 이름이 보이면 올리기 전에 알려 드리고, 주민등록번호는 등록을 막아요."],
  ["신고만으로는 글이 숨겨지지 않아요", "운영자가 직접 확인한 뒤에 숨기고, 숨긴 자리에는 안내를 남겨요. 작성자는 이의를 제기할 수 있어요. 여럿이 몰려 신고해 비판 글을 숨기는 일을 막기 위해서예요."],
  ["회원 정보에 실명·연락처를 남기지 않아요", "회원 정보에는 닉네임, 직종, 경력, 지역만 저장하고 IP도 저장하지 않아요. 면허 확인 때 올린 사진은 확인이 끝나면 바로 지워요."],
];

const LICENSE_STEPS = [
  ["계정 만들기", "닉네임, 비밀번호, 직종, 경력, 근무 지역을 정해요."],
  ["면허증 사진 올리기", "고른 직종의 면허증(간호조무사·언어재활사는 자격증) 사진을 올려요. 주민등록번호는 가려 주세요."],
  ["운영자 확인", "운영자가 서류를 보고 승인하면 가입이 끝나요. 반려되면 이유를 보고 다시 올릴 수 있어요."],
];

function NumberedList({ items }: { items: string[][] }) {
  return (
    <ol className="space-y-4">
      {items.map(([title, desc], i) => (
        <li key={title} className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
            {i + 1}
          </span>
          <div>
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-ink-600">{desc}</p>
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

      <section id="license" className="scroll-mt-20">
        <h2 className="mb-1 text-xl font-bold">면허 확인</h2>
        <p className="mb-4 text-sm text-ink-500">
          면허(자격)를 확인한 의료인만 가입할 수 있어요. 그래서 리뷰·연봉·글은 확인을 거친 회원만 남길 수 있어요.
        </p>
        <Card>
          <NumberedList items={LICENSE_STEPS} />
          <div className="mt-6 border-t border-ink-100 pt-5">
            <p className="mb-3 font-semibold">면허 사진은 이렇게 다뤄요</p>
            <LicenseHandling />
          </div>
        </Card>
      </section>

      <section id="privacy" className="scroll-mt-20">
        <h2 className="mb-1 text-xl font-bold">작성자 보호</h2>
        <p className="mb-4 text-sm text-ink-500">병원이 작성자를 알아내지 못하도록 이렇게 설계했어요.</p>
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

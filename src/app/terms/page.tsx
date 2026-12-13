import Link from "next/link";
import type { Metadata } from "next";
import { Bullets, DocSection, DocToc, DraftNotice } from "@/components/LegalDoc";
import { TAKEDOWN_DAYS } from "@/lib/constants";

export const metadata: Metadata = { title: "이용약관" };

// 실제 동작과 같아야 한다. 신고·숨김은 src/app/actions/reports.ts, 면허 확인은 src/app/actions/verify.ts,
// 탈퇴는 src/app/actions/auth.ts 를 따른다. 그쪽을 바꾸면 여기도 고친다.

const TOC: [string, string][] = [
  ["about", "메디보이스는"],
  ["join", "가입과 면허 확인"],
  ["rules", "지켜야 할 것"],
  ["posts", "쓴 글의 권리와 책임"],
  ["moderation", "신고와 숨김 처리"],
  ["limits", "이용 제한"],
  ["leave", "탈퇴"],
  ["service", "서비스의 변경과 책임"],
  ["changes", "약관이 바뀔 때"],
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold">이용약관</h1>
        <p className="text-[15px] text-ink-600">
          메디보이스를 쓰는 회원과 운영자가 서로 지킬 약속이에요. 개인정보를 어떻게 다루는지는{" "}
          <Link href="/privacy" className="text-brand-700 underline">
            개인정보처리방침
          </Link>
          에 따로 적었어요.
        </p>
        <DraftNotice />
      </header>

      <DocToc items={TOC} />

      <DocSection id="about" title="1. 메디보이스는">
        <p>
          병원·센터에서 일하는 의료인이 일터에 대한 리뷰, 연봉·처우 정보, 일상 이야기를 익명으로 나누는 곳이에요. 리뷰와 글은
          회원 각자의 경험과 의견이고, 메디보이스가 그 내용이 사실이라고 보증하지는 않아요.
        </p>
      </DocSection>

      <DocSection id="join" title="2. 가입과 면허 확인">
        <Bullets
          items={[
            "의료 관련 면허나 자격이 있는 사람만 가입할 수 있어요. 계정을 만든 뒤 면허증(간호조무사·언어재활사는 자격증) 사진을 올리고, 운영자가 확인하면 가입이 끝나요.",
            "확인을 마치기 전에는 글을 보거나 쓰는 기능 일부를 쓸 수 없어요.",
            "다른 사람의 면허증을 올리거나 고친 사진을 올리면 안 돼요. 확인된 뒤에 알게 되면 계정을 지울 수 있어요.",
            "한 사람이 계정 하나만 쓰는 것을 원칙으로 해요. 계정을 다른 사람에게 빌려주거나 팔 수 없어요.",
            <>
              면허 사진은 확인이 끝나면 바로 지워요. 자세한 내용은{" "}
              <Link href="/guide#license" className="text-brand-700 underline">
                면허 확인 안내
              </Link>
              를 봐 주세요.
            </>,
          ]}
        />
      </DocSection>

      <DocSection id="rules" title="3. 지켜야 할 것">
        <p>
          <Link href="/guide" className="text-brand-700 underline">
            이용 규칙
          </Link>
          이 이 약관의 일부예요. 특히 아래는 꼭 지켜 주세요.
        </p>
        <Bullets
          items={[
            "환자를 알아볼 수 있는 정보(이름, 사진, 차트, 진단 내용 등)를 올리지 않아요.",
            "원장·동료 등 특정한 사람의 실명이나 누구인지 알 수 있는 정보를 쓰지 않아요. 리뷰는 제도와 환경에 대해 직접 겪은 사실로 써요.",
            "다른 회원이 누구인지 추측하거나 알아내려고 하지 않아요.",
            "직접 일하지 않은 곳의 리뷰, 사실과 다른 연봉 정보를 올리지 않아요.",
            "병원 홍보, 의료광고, 제품·세미나 판매 글을 올리지 않아요.",
            "욕설, 혐오 표현, 법을 어기는 내용을 올리지 않아요.",
          ]}
        />
      </DocSection>

      <DocSection id="posts" title="4. 쓴 글의 권리와 책임">
        <Bullets
          items={[
            "회원이 쓴 리뷰와 글의 권리는 쓴 사람에게 있어요. 메디보이스는 그 글을 사이트 안에서 보여 주고, 통계(평균 연봉, 근무 제도 비율 등)를 내는 데만 써요.",
            "글 내용에 대한 책임은 쓴 사람에게 있어요. 다른 사람의 명예를 훼손하거나 권리를 침해하면 법적 책임을 질 수 있어요.",
            "탈퇴하면 쓴 글은 모두 지워져요.",
          ]}
        />
      </DocSection>

      <DocSection id="moderation" title="5. 신고와 숨김 처리">
        <Bullets
          items={[
            "회원은 리뷰·글·댓글 옆의 ‘신고’로, 회원이 아닌 사람은 권리침해 신고 페이지로 신고할 수 있어요.",
            "신고만으로는 글이 숨겨지지 않아요. 여럿이 몰려 신고해 비판 글을 숨기는 일을 막기 위해 운영자가 직접 확인해요.",
            `운영자가 문제가 있다고 보거나 권리침해가 의심되면 글을 숨겨요(임시조치). 숨긴 자리에는 신고로 숨겼다는 안내가 보이고, 최대 ${TAKEDOWN_DAYS}일 안에 다시 보이게 할지 지울지 정해요.`,
            "글을 쓴 회원은 숨겨진 글에서 숨긴 이유를 보고 이의를 제기할 수 있어요. 운영자는 이의 내용을 보고 결정해요.",
            "환자 정보나 주민등록번호처럼 그대로 두면 바로 피해가 생기는 내용은 기간을 기다리지 않고 지울 수 있어요.",
          ]}
        />
        <p className="text-sm text-ink-500">
          메디보이스는 작성자의 실명·연락처를 갖고 있지 않아서, 신고한 사람에게 작성자가 누구인지 알려 줄 수 없어요.
        </p>
        <p>
          <Link href="/report" className="text-brand-700 underline">
            권리침해 신고하기
          </Link>
        </p>
      </DocSection>

      <DocSection id="limits" title="6. 이용 제한">
        <p>
          규칙을 어긴 글은 숨기거나 지울 수 있어요. 같은 일을 되풀이하거나 다른 사람의 면허로 가입한 것이 드러나면 계정을
          지울 수 있어요.
        </p>
      </DocSection>

      <DocSection id="leave" title="7. 탈퇴">
        <p>
          언제든{" "}
          <Link href="/me/delete" className="text-brand-700 underline">
            회원 탈퇴
          </Link>
          에서 바로 탈퇴할 수 있어요. 계정과 쓴 글, 면허 확인 기록이 모두 지워지고 되돌릴 수 없어요. 면허 확인을 마치지 않은
          계정도 탈퇴할 수 있어요.
        </p>
      </DocSection>

      <DocSection id="service" title="8. 서비스의 변경과 책임">
        <Bullets
          items={[
            "메디보이스는 아직 시험 운영(MVP) 중이라 기능이 바뀌거나 잠시 멈출 수 있어요. 큰 변경은 미리 알려요.",
            "회원끼리 또는 회원과 병원 사이에 생긴 다툼은 당사자끼리 풀어야 해요. 다만 메디보이스는 신고를 받으면 이 약관대로 처리해요.",
            "메디보이스는 무료이고, 리뷰나 통계를 믿고 한 결정의 결과까지 책임지지는 않아요. 운영자의 고의나 큰 잘못으로 생긴 피해는 예외예요.",
          ]}
        />
      </DocSection>

      <DocSection id="changes" title="9. 약관이 바뀔 때">
        <p>약관을 바꾸면 시행 7일 전에 사이트에 알려요. 회원에게 불리한 변경은 30일 전에 알려요.</p>
        <p className="text-sm text-ink-500">시행일: 정식 출시 때 정해요.</p>
      </DocSection>
    </div>
  );
}

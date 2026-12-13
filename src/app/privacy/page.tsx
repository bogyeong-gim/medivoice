import Link from "next/link";
import type { Metadata } from "next";
import { Bullets, DocSection, DocTable, DocToc, DraftNotice } from "@/components/LegalDoc";
import {
  ADMIN_LOG_DAYS,
  LICENSE_PENDING_DAYS,
  MODERATION_RECORD_DAYS,
  RIGHTS_CONTACT_DAYS,
  UNFINISHED_ACCOUNT_DAYS,
} from "@/lib/constants";

export const metadata: Metadata = { title: "개인정보처리방침" };

// 실제 동작과 같아야 한다. 보관 기한은 src/lib/constants.ts, 정리 규칙은 src/lib/retention-core.ts,
// 탈퇴는 src/app/actions/auth.ts(deleteAccount), 면허 사진은 src/lib/license.ts 를 따른다. 그쪽을 바꾸면 여기도 고친다.

const SESSION_DAYS = 30; // src/lib/auth.ts
const years = (days: number) => Math.round(days / 365);

const TOC: [string, string][] = [
  ["items", "모으는 정보"],
  ["not-collected", "모으지 않는 정보"],
  ["purpose", "쓰는 곳"],
  ["retention", "보관 기간과 지우는 방법"],
  ["sharing", "다른 곳에 주는지"],
  ["rights", "회원이 할 수 있는 것"],
  ["safety", "안전하게 지키는 방법"],
  ["cookies", "쿠키"],
  ["contact", "문의와 도움받을 곳"],
  ["changes", "바뀔 때"],
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold">개인정보처리방침</h1>
        <p className="text-[15px] text-ink-600">
          메디보이스는 병원에서 일하는 의료인이 익명으로 병원 리뷰와 처우 정보를 나누는 서비스예요. 그래서 처음부터{" "}
          <b className="text-ink-900">누구인지 알 수 있는 정보를 되도록 모으지 않도록</b> 만들었어요. 무엇을 모으고, 언제
          지우는지 아래에 그대로 적었어요.
        </p>
        <DraftNotice />
      </header>

      <DocToc items={TOC} />

      <DocSection id="items" title="1. 모으는 정보">
        <DocTable
          head={["언제", "무엇을"]}
          rows={[
            ["회원가입", "닉네임, 비밀번호(되돌릴 수 없게 암호화해 저장), 직종, 경력(년), 근무 지역"],
            [
              "면허 확인",
              <>
                면허증 사진(간호조무사·언어재활사는 자격증 사진)과 확인 결과(승인·반려, 반려 이유, 확인한 날).{" "}
                <b className="text-ink-900">사진은 확인이 끝나면 바로 지워요.</b> 사진 속 이름이나 면허번호는 따로 옮겨 적지
                않아요.
              </>,
            ],
            ["서비스를 쓰는 동안", "직접 쓴 병원 리뷰, 연봉·처우, 커뮤니티 글과 댓글, 좋아요, 신고한 내용"],
            ["로그인", "로그인 상태를 유지하는 무작위 값(쿠키). 서버에는 이 값을 다시 계산할 수 없게 바꿔서 저장해요."],
            [
              "권리침해 신고 (회원이 아니어도 가능)",
              "신고할 글, 신고 이유와 내용, 결과를 받을 이메일, 신고하는 사람이 누구인지(본인·대리인·병원 등)",
            ],
          ]}
        />
        <p className="text-sm text-ink-500">
          운영자로 일하는 사람의 작업 기록(면허 사진을 연 시각, 승인·반려, 글 숨김·삭제)은 법에 따라 따로 남겨요. 회원의
          활동 기록이 아니라 운영자의 기록이에요.
        </p>
      </DocSection>

      <DocSection id="not-collected" title="2. 모으지 않는 정보">
        <Bullets
          items={[
            "실명, 전화번호, 이메일 (권리침해 신고 때 받는 이메일만 예외예요)",
            "면허번호, 주민등록번호. 면허증을 올릴 때도 주민등록번호는 가려 달라고 안내해요.",
            "접속한 IP 주소. 메디보이스 프로그램은 회원의 IP를 저장하지 않아요. 다만 정식 출시 때 쓰는 서버 업체가 따로 접속 기록을 남길 수 있어서, 업체를 정하면 여기에 적어요.",
            "방문 분석, 광고용 추적 도구. 쓰지 않아요.",
          ]}
        />
      </DocSection>

      <DocSection id="purpose" title="3. 쓰는 곳">
        <Bullets
          items={[
            "회원 확인과 로그인: 닉네임, 비밀번호, 로그인 쿠키",
            "의료인만 가입하도록 면허 확인: 면허증 사진(확인하는 동안만), 직종",
            "리뷰와 통계를 보여 주기: 직종, 경력, 지역은 리뷰 옆에 ‘물리치료사 · 3~5년’처럼 구간으로만 보이고, 연봉 통계를 낼 때 써요.",
            "신고 처리와 규칙 위반 대응: 신고 내용, 숨김 처리 기록, 권리침해 신고자의 이메일(결과를 알리는 데만)",
          ]}
        />
      </DocSection>

      <DocSection id="retention" title="4. 보관 기간과 지우는 방법">
        <DocTable
          head={["정보", "지우는 때"]}
          rows={[
            [
              "계정 정보, 쓴 리뷰·연봉·글·댓글·좋아요, 면허 확인 결과",
              <>
                탈퇴하면 바로 모두 지워요 (
                <Link href="/me/delete" className="text-brand-700 underline">
                  회원 탈퇴
                </Link>
                ).
              </>,
            ],
            [
              "면허 확인을 마치지 않은 계정",
              `가입하거나 마지막으로 면허 사진을 올린 뒤 ${UNFINISHED_ACCOUNT_DAYS}일 동안 확인을 마치지 않으면 지워요. 쓴 글이 있는 계정은 지우지 않아요.`,
            ],
            [
              "면허증·자격증 사진",
              `운영자가 승인하거나 반려하면 바로, 제출을 취소하면 바로 지워요. ${LICENSE_PENDING_DAYS}일 안에 확인하지 못하면 그때 지우고 다시 올려 달라고 안내해요.`,
            ],
            ["로그인 쿠키", `로그아웃하면 바로, 아니면 ${SESSION_DAYS}일 뒤에 만료돼요.`],
            ["권리침해 신고자의 이메일", `처리가 끝나고 ${RIGHTS_CONTACT_DAYS}일 뒤에 지워요.`],
            [
              "신고 내용, 숨김 처리 기록",
              `처리가 끝나고 ${years(MODERATION_RECORD_DAYS)}년 뒤에 지워요. 숨긴 글을 지운 뒤에는 글 내용은 남지 않고 처리 기록만 남아요.`,
            ],
            ["운영자 작업 기록", `${years(ADMIN_LOG_DAYS)}년 뒤에 지워요.`],
          ]}
        />
        <p>
          기한이 지난 정보는 서버가 자동으로 정리해요(하루 한 번). 파일은 다시 열 수 없게 지우고, 데이터베이스의 기록은
          삭제해요.
        </p>
        <p className="text-sm text-ink-500">
          회원이 등록한 병원 정보(병원 이름, 지역, 주소)는 누구나 보는 공용 정보라 탈퇴 뒤에도 남지만, 누가 등록했는지는
          지워요. 운영자 백업이 있다면 백업에서도 같은 기한 안에 지워지도록 출시 전에 정해요.
        </p>
      </DocSection>

      <DocSection id="sharing" title="5. 다른 곳에 주는지">
        <Bullets
          items={[
            "회원 정보를 병원이나 다른 회사에 주거나 팔지 않아요.",
            "법에 정해진 절차(영장 등)에 따른 요청에는 응해야 할 수 있어요. 다만 실명·연락처·IP를 갖고 있지 않아서 줄 수 있는 정보가 거의 없어요.",
          ]}
        />
        <p>
          사이트를 운영하는 데 필요한 서버와 저장 공간은 아래 업체에 맡길 예정이에요(위탁). 두 곳 모두 외국 회사라, 출시 전에
          계약 내용과 정보가 저장되는 나라를 확인하고 국외 이전에 필요한 내용(옮기는 정보, 나라, 시기와 방법, 받는 곳, 보관
          기간, 거부하는 방법)을 법률 검토를 거쳐 여기에 적어요.
        </p>
        <DocTable
          head={["업체 (예정)", "맡기는 일"]}
          rows={[
            ["Vercel (미국 회사)", "웹사이트 서버 운영, 확인을 기다리는 면허 사진의 임시 보관. 서버는 서울 지역을 쓸 예정이에요."],
            ["Turso (미국 회사)", "회원 정보와 글을 담은 데이터베이스 보관. 저장되는 지역은 출시 때 정해서 적어요."],
          ]}
        />
      </DocSection>

      <DocSection id="rights" title="6. 회원이 할 수 있는 것">
        <Bullets
          items={[
            <>
              내 정보와 내가 쓴 글 보기:{" "}
              <Link href="/me" className="text-brand-700 underline">
                내 정보
              </Link>
            </>,
            <>
              모두 지우기:{" "}
              <Link href="/me/delete" className="text-brand-700 underline">
                회원 탈퇴
              </Link>
              에서 비밀번호만 확인하면 바로 지워져요.
            </>,
            "글 하나만 고치거나 지우기, 정보 처리를 멈춰 달라는 요청: 아래 문의처로 알려 주세요. 본인 확인은 계정 로그인으로 해요.",
            <>
              내 글이 신고로 숨겨졌을 때: 그 글 자리에서 이의를 제기할 수 있어요 (
              <Link href="/terms#moderation" className="text-brand-700 underline">
                이용약관
              </Link>
              ).
            </>,
          ]}
        />
      </DocSection>

      <DocSection id="safety" title="7. 안전하게 지키는 방법">
        <Bullets
          items={[
            "비밀번호는 원래 값으로 되돌릴 수 없는 방식(scrypt)으로 저장해요.",
            "면허 사진은 올리기 전에 브라우저에서 크기를 줄이면서 촬영 위치·기기 정보를 지워요. 받은 사진은 웹 주소로 바로 열 수 없는 비공개 보관함에 두고, 운영자만 열 수 있어요. 누가 언제 열었는지 기록해요.",
            "로그인 쿠키는 웹페이지의 스크립트가 읽을 수 없게(HttpOnly) 설정해요.",
            "리뷰에는 닉네임 대신 직종과 경력 구간만, 작성 날짜는 월 단위로만 보여요.",
            "주민등록번호가 들어간 글은 올릴 수 없고, 전화번호·이메일·이름이 보이면 올리기 전에 알려 드려요.",
          ]}
        />
      </DocSection>

      <DocSection id="cookies" title="8. 쿠키">
        <p>
          로그인 상태를 유지하는 쿠키 하나만 써요. 브라우저에서 쿠키를 막을 수 있지만, 그러면 로그인이 필요한 기능을 쓸 수
          없어요. 방문 분석이나 광고용 쿠키는 쓰지 않아요.
        </p>
      </DocSection>

      <DocSection id="contact" title="9. 문의와 도움받을 곳">
        <DocTable
          head={["항목", "내용"]}
          rows={[
            ["개인정보 보호책임자", "정식 출시 전에 정해서 이름(또는 직책)과 연락처를 적어요."],
            [
              "글 때문에 권리를 침해받았을 때",
              <Link key="r" href="/report" className="text-brand-700 underline">
                권리침해 신고
              </Link>,
            ],
          ]}
        />
        <p>개인정보 침해로 도움이 필요하면 아래 기관에도 물어볼 수 있어요.</p>
        <Bullets
          items={[
            "개인정보침해신고센터: 국번 없이 118 (privacy.kisa.or.kr)",
            "개인정보분쟁조정위원회: 1833-6972 (kopico.go.kr)",
            "대검찰청: 국번 없이 1301 (spo.go.kr)",
            "경찰청: 국번 없이 182 (ecrm.police.go.kr)",
          ]}
        />
      </DocSection>

      <DocSection id="changes" title="10. 바뀔 때">
        <p>
          이 방침을 바꾸면 시행 7일 전에 사이트에 알려요. 모으는 정보가 늘어나는 등 회원에게 중요한 변경은 30일 전에 알려요.
        </p>
        <p className="text-sm text-ink-500">시행일: 정식 출시 때 정해요.</p>
      </DocSection>
    </div>
  );
}

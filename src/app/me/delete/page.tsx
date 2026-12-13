import Link from "next/link";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card } from "@/components/ui";
import { deleteAccount } from "@/app/actions/auth";
import { isMember, requireLogin } from "@/lib/auth";
import { myContentCounts } from "@/lib/queries";

export const metadata: Metadata = { title: "회원 탈퇴" };

export default async function DeleteAccountPage() {
  // 면허 확인을 마치지 않은 사람도 탈퇴할 수 있어야 하므로 로그인만 확인한다.
  const user = await requireLogin("/me/delete");
  const c = await myContentCounts(user.id);
  const items = [
    ["계정", `닉네임(${user.nickname}), 직종, 경력, 근무 지역`],
    ["리뷰", `${c.reviews}건`],
    ["연봉", `${c.salaries}건`],
    ["커뮤니티 글", `${c.posts}건 (다른 사람이 단 댓글도 함께 지워져요)`],
    ["댓글", `${c.comments}건`],
    ["그 밖에", "좋아요, 면허 확인 기록 (확인을 기다리던 면허 사진도 함께 지워요)"],
  ];

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-2xl font-bold">회원 탈퇴</h1>
      <p className="mb-5 text-[15px] text-ink-600">
        탈퇴하면 아래 내용이 바로 모두 지워지고 <b className="text-ink-900">되돌릴 수 없어요.</b> 같은 닉네임으로 다시 가입할
        수는 있지만, 면허 확인을 처음부터 다시 해야 해요.
      </p>
      <Card className="mb-5">
        <h2 className="mb-3 font-bold">지워지는 것</h2>
        <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2 text-sm">
          {items.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ink-500">{k}</dt>
              <dd className="text-ink-800">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-ink-100 pt-3 text-[13px] text-ink-500">
          운영자가 처리한 신고 기록에는 글 번호와 처리 결과만 남고, 글 내용과 계정 정보는 남지 않아요.
        </p>
      </Card>
      <Card>
        <ActionForm
          action={deleteAccount}
          submitLabel="탈퇴하고 모두 지우기"
          submitClassName="w-full rounded-lg bg-red-700 px-4 py-3 text-[15px] font-semibold text-white hover:bg-red-800 disabled:opacity-60"
        >
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-700">비밀번호 확인</span>
            <input name="password" type="password" required className="input" autoComplete="current-password" />
          </label>
          <label className="flex items-start gap-2 text-sm text-ink-700">
            <input type="checkbox" name="confirm" required className="mt-1" />
            <span>위 내용이 모두 지워지고 되돌릴 수 없다는 것을 확인했어요.</span>
          </label>
        </ActionForm>
      </Card>
      <p className="mt-4 text-center text-sm">
        <Link href={isMember(user) ? "/me" : "/verify"} className="text-brand-700 hover:underline">
          탈퇴하지 않고 돌아가기
        </Link>
      </p>
    </div>
  );
}

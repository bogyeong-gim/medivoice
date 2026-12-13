import Link from "next/link";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card } from "@/components/ui";
import { submitRightsReport } from "@/app/actions/reports";
import { getTarget, isReportTarget } from "@/lib/reports";
import { REPORT_TARGET_LABEL, RIGHTS_CONTACT_DAYS, RIGHTS_REASONS, TAKEDOWN_DAYS } from "@/lib/constants";

export const metadata: Metadata = { title: "권리침해 신고" };

type Props = { searchParams: Promise<{ target?: string }> };

export default async function ReportPage({ searchParams }: Props) {
  const raw = (await searchParams).target ?? "";
  const [type, n] = raw.split("-");
  const target = isReportTarget(type) && Number(n) > 0 ? await getTarget(type, Number(n)) : null;

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-2xl font-bold">권리침해 신고</h1>
      <p className="mb-5 text-[15px] text-ink-600">
        메디보이스의 리뷰·글·댓글 때문에 명예나 사생활 등 권리를 침해받았다면 알려 주세요. 회원이 아니어도 신고할 수
        있어요. 회원이라면 각 글 옆의 ‘신고’를 쓰면 더 빨라요.
      </p>

      <Card className="mb-5">
        <h2 className="mb-2 font-bold">이렇게 처리해요</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink-700">
          <li>운영자가 신고된 글과 내용을 확인해요.</li>
          <li>
            권리침해가 의심되면 글을 숨겨요(최대 {TAKEDOWN_DAYS}일). 그 자리에는 신고로 숨겼다는 안내가 보이고, 작성자는
            이의를 제기할 수 있어요.
          </li>
          <li>{TAKEDOWN_DAYS}일 안에 글을 다시 보일지, 지울지 정하고 적어 주신 이메일로 결과를 알려 드려요.</li>
        </ol>
        <p className="mt-3 text-[13px] text-ink-500">
          메디보이스는 작성자의 실명·연락처를 갖고 있지 않아서, 작성자가 누구인지는 알려 드릴 수 없어요.
        </p>
      </Card>

      <Card>
        <ActionForm action={submitRightsReport} submitLabel="신고 접수하기">
          {target ? (
            <div>
              <input type="hidden" name="target" value={raw} />
              <p className="mb-1 text-sm font-medium text-ink-700">신고할 {REPORT_TARGET_LABEL[target.type]}</p>
              <p className="rounded-lg bg-ink-50 px-3.5 py-2.5 text-sm text-ink-800">
                <Link href={target.url} className="hover:underline" target="_blank">
                  {target.hidden_at ? "(이미 숨긴 글)" : target.title}
                </Link>
              </p>
            </div>
          ) : (
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink-700">신고할 글의 주소</span>
              <input name="url" required className="input" placeholder="예: https://…/community/post/12" />
              <span className="mt-1 block text-xs text-ink-500">
                리뷰·글·댓글 옆의 ‘신고’를 눌러 들어오면 자동으로 채워져요.
              </span>
            </label>
          )}

          <fieldset className="space-y-1.5 text-sm">
            <legend className="mb-1.5 font-medium text-ink-700">신고하는 분</legend>
            {(["병원·기관", "글에 나온 본인", "대리인"] as const).map((w) => (
              <label key={w} className="mr-4 inline-flex items-center gap-1.5">
                <input type="radio" name="who" value={w} required />
                {w}
              </label>
            ))}
          </fieldset>

          <fieldset className="space-y-1.5 text-sm">
            <legend className="mb-1.5 font-medium text-ink-700">어떤 권리를 침해받았나요?</legend>
            {RIGHTS_REASONS.map((r) => (
              <label key={r} className="flex items-start gap-2">
                <input type="radio" name="reason" value={r} required className="mt-1" />
                <span>{r}</span>
              </label>
            ))}
          </fieldset>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-700">침해 내용</span>
            <textarea
              name="detail"
              required
              minLength={20}
              maxLength={2000}
              className="input min-h-32"
              placeholder="글의 어느 부분이 사실과 다르거나 권리를 침해하는지, 그 근거를 적어 주세요."
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-700">결과를 받을 이메일</span>
            <input name="contact" type="email" required maxLength={120} className="input" autoComplete="email" />
          </label>

          <label className="flex items-start gap-2 text-sm text-ink-700">
            <input type="checkbox" name="consent" required className="mt-1" />
            <span>
              처리 결과를 알리기 위해 이메일을 받는 데 동의해요. 이메일은 처리가 끝나고 {RIGHTS_CONTACT_DAYS}일 뒤 지워요.{" "}
              <Link href="/privacy" className="text-brand-700 underline" target="_blank">
                개인정보처리방침
              </Link>
            </span>
          </label>
        </ActionForm>
      </Card>
    </div>
  );
}

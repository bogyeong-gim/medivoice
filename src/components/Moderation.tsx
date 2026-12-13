import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import { objectTakedown, reportContent } from "@/app/actions/reports";
import { activeTakedown } from "@/lib/reports";
import { REPORT_REASONS, REPORT_TARGET_LABEL, type ReportTarget } from "@/lib/constants";
import { formatDate } from "@/lib/format";

/**
 * 리뷰·글·댓글 옆의 신고. 회원은 이유를 골라 바로 신고하고, 회원이 아닌 사람(병원 등)은 권리침해 신고 화면으로 간다.
 * 내가 쓴 글에는 보이지 않는다.
 */
export function ReportMenu({
  type,
  id,
  viewer,
}: {
  type: ReportTarget;
  id: number;
  viewer: "member" | "guest" | "author";
}) {
  if (viewer === "author") return null;
  if (viewer === "guest") {
    return (
      <Link href={`/report?target=${type}-${id}`} className="text-[13px] text-ink-400 hover:text-ink-700 hover:underline">
        신고
      </Link>
    );
  }
  return (
    <details className="group text-[13px]">
      <summary className="cursor-pointer list-none text-ink-400 hover:text-ink-700 group-open:text-ink-700">신고</summary>
      <div className="mt-2 rounded-xl border border-ink-200 bg-white p-4 text-sm">
        <ActionForm
          action={reportContent.bind(null, type, id)}
          submitLabel={`이 ${REPORT_TARGET_LABEL[type]} 신고하기`}
          submitClassName="btn-secondary w-full sm:w-auto"
          className="space-y-3"
        >
          <fieldset className="space-y-1.5">
            <legend className="mb-1.5 font-semibold text-ink-800">어떤 문제가 있나요?</legend>
            {REPORT_REASONS.map((r) => (
              <label key={r} className="flex items-start gap-2 text-ink-700">
                <input type="radio" name="reason" value={r} required className="mt-1" />
                <span>{r}</span>
              </label>
            ))}
          </fieldset>
          <textarea name="detail" maxLength={500} className="input min-h-16" placeholder="자세한 내용 (선택)" />
          <p className="text-[13px] text-ink-500">
            신고하면 운영자가 확인한 뒤 숨기거나 지워요. 신고한 사람은 작성자에게 알려지지 않아요.
          </p>
        </ActionForm>
      </div>
    </details>
  );
}

/** '리뷰예요' / '글이에요': 받침이 있으면 '이에요' */
function ieyo(word: string) {
  const last = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (last >= 0 && last % 28 !== 0 ? "이에요" : "예요");
}

/**
 * 신고를 받아 숨긴 리뷰·글·댓글 자리에 보이는 안내 (블라인드처럼 조치 사실을 그 자리에 알린다).
 * 작성자 본인에게는 숨긴 이유와 이의 제기 폼을 보여준다.
 */
export async function HiddenNotice({
  type,
  id,
  hiddenAt,
  isAuthor,
}: {
  type: ReportTarget;
  id: number;
  hiddenAt: string;
  isAuthor: boolean;
}) {
  const label = REPORT_TARGET_LABEL[type];
  const td = isAuthor ? await activeTakedown(type, id) : null;
  return (
    <div className="rounded-xl border border-dashed border-ink-300 bg-ink-50 px-4 py-3.5 text-sm text-ink-600">
      <p>
        신고가 접수되어 운영자가 {formatDate(hiddenAt)}부터 숨긴 {ieyo(label)}. 운영자가 확인한 뒤 다시 보이거나 지워져요.
      </p>
      {isAuthor && td && (
        <div className="mt-3 border-t border-ink-200 pt-3">
          <p className="font-semibold text-ink-800">내가 쓴 {ieyo(label)}</p>
          <p className="mt-0.5">숨긴 이유: {td.reason}</p>
          <p className="mt-0.5 text-[13px] text-ink-500">{formatDate(td.review_by)}까지 다시 보이기나 삭제가 결정돼요.</p>
          {td.objection ? (
            <p className="mt-2 rounded-lg bg-white px-3 py-2 text-[13px]">이의 제기를 보냈어요. 운영자가 다시 확인하고 있어요.</p>
          ) : (
            <details className="mt-2">
              <summary className="cursor-pointer font-medium text-brand-700">이의 제기하기</summary>
              <div className="mt-2">
                <ActionForm
                  action={objectTakedown.bind(null, td.id)}
                  submitLabel="이의 제기 보내기"
                  submitClassName="btn-secondary"
                  className="space-y-2"
                >
                  <textarea
                    name="objection"
                    required
                    minLength={10}
                    maxLength={1000}
                    className="input min-h-20"
                    placeholder="사실에 근거한 내용이라면 그 이유를 적어 주세요. 운영자만 봐요."
                  />
                </ActionForm>
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

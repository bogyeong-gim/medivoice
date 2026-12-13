import Link from "next/link";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, Empty } from "@/components/ui";
import { deleteContent, dismissReports, hideContent, restoreContent } from "@/app/actions/reports";
import { requireAdmin } from "@/lib/auth";
import { retentionNow } from "@/lib/retention";
import {
  closeOrphanReports,
  hiddenTakedowns,
  openReportGroups,
  recentTakedownDecisions,
  type TargetInfo,
} from "@/lib/reports";
import { REPORT_REASONS, REPORT_TARGET_LABEL, TAKEDOWN_DAYS } from "@/lib/constants";
import { formatDate, parseDbDate, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "신고 처리", robots: { index: false } };

function excerpt(s: string, n = 280) {
  return s.length > n ? s.slice(0, n) + "…" : s;
}

function TargetPreview({ target }: { target: TargetInfo }) {
  return (
    <div className="rounded-xl bg-ink-50 px-4 py-3">
      <p className="text-[13px] text-ink-500">
        {REPORT_TARGET_LABEL[target.type]} · {formatDate(target.created_at)} 작성
      </p>
      <Link href={target.url} target="_blank" className="mt-0.5 block font-semibold text-ink-900 hover:underline">
        {target.title}
      </Link>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink-700">{excerpt(target.body)}</p>
    </div>
  );
}

function daysLeft(until: string) {
  return Math.ceil((parseDbDate(until).getTime() - Date.now()) / 86_400_000);
}

export default async function AdminReportsPage() {
  await requireAdmin();
  await retentionNow();
  await closeOrphanReports();
  const [allGroups, hidden, recent] = await Promise.all([openReportGroups(), hiddenTakedowns(), recentTakedownDecisions()]);
  const groups = allGroups.filter((g) => g.target);

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header>
        <p className="text-sm font-semibold text-brand-700">운영자</p>
        <h1 className="mt-1 text-2xl font-bold">신고 처리</h1>
        <p className="mt-1 text-[15px] text-ink-600">
          신고만으로는 글이 숨겨지지 않아요. 운영자가 확인하고 숨기면 그 자리에 안내가 보이고, {TAKEDOWN_DAYS}일 안에 다시
          보이기나 삭제를 정해요. 작성자는 그동안 이의를 제기할 수 있어요.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/admin/log" className="text-brand-700 hover:underline">
            운영자 작업 기록 보기
          </Link>
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">새 신고 {groups.length}건</h2>
        {groups.length === 0 ? (
          <Empty>새로 들어온 신고가 없어요.</Empty>
        ) : (
          groups.map(({ type, id, target, reports }) => {
            const rights = reports.filter((r) => r.kind === "rights");
            return (
              <Card key={`${type}-${id}`}>
                <div className="flex flex-wrap gap-6">
                  <div className="min-w-0 flex-[1_1_360px] space-y-4">
                    <TargetPreview target={target!} />
                    <ul className="space-y-2 text-sm">
                      {reports.map((r) => (
                        <li key={r.id} className="rounded-lg border border-ink-200 px-3.5 py-2.5">
                          <p className="flex flex-wrap gap-x-2">
                            <b className={r.kind === "rights" ? "text-amber-800" : "text-ink-800"}>
                              {r.kind === "rights" ? "권리침해 신고" : "회원 신고"}
                            </b>
                            <span className="text-ink-700">{r.reason}</span>
                            <span className="ml-auto text-[13px] text-ink-400">{timeAgo(r.created_at)}</span>
                          </p>
                          {r.detail && <p className="mt-1 whitespace-pre-wrap break-words text-ink-600">{r.detail}</p>}
                          {r.contact && (
                            <p className="mt-1 text-[13px] text-ink-500">
                              결과 알릴 이메일: <span className="font-medium text-ink-700">{r.contact}</span>
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="min-w-0 flex-[1_1_260px] space-y-3">
                    <ActionForm
                      action={hideContent}
                      submitLabel={`숨기기 (최대 ${TAKEDOWN_DAYS}일)`}
                      submitClassName="btn-primary w-full"
                      className="space-y-3"
                    >
                      <input type="hidden" name="type" value={type} />
                      <input type="hidden" name="id" value={id} />
                      <fieldset className="space-y-1.5 text-sm">
                        <legend className="mb-1 font-semibold text-ink-800">작성자에게 보일 숨긴 이유</legend>
                        {rights.length > 0 && (
                          <label className="flex items-start gap-2">
                            <input type="radio" name="reason" value="rights" required className="mt-1" />
                            <span>권리침해 신고 확인 중</span>
                          </label>
                        )}
                        {REPORT_REASONS.map((r) => (
                          <label key={r} className="flex items-start gap-2">
                            <input type="radio" name="reason" value={r} required className="mt-1" />
                            <span>{r}</span>
                          </label>
                        ))}
                        <label className="flex items-start gap-2">
                          <input type="radio" name="reason" value="other" className="mt-1" />
                          <span>직접 쓰기</span>
                        </label>
                        <input name="reason_text" maxLength={200} className="input" placeholder="직접 쓰기를 골랐다면" />
                      </fieldset>
                    </ActionForm>
                    <form action={dismissReports}>
                      <input type="hidden" name="type" value={type} />
                      <input type="hidden" name="id" value={id} />
                      <button className="btn-secondary w-full">문제없음 · 신고 닫기</button>
                    </form>
                    {rights.length > 0 && (
                      <p className="text-[13px] text-ink-500">처리한 뒤 권리침해 신고자에게 이메일로 결과를 알려 주세요.</p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">숨겨 둔 글 {hidden.length}건</h2>
        {hidden.length === 0 ? (
          <Empty>숨겨 둔 글이 없어요.</Empty>
        ) : (
          hidden.map((t) => {
            const left = daysLeft(t.review_by);
            return (
              <Card key={t.id}>
                <div className="flex flex-wrap gap-6">
                  <div className="min-w-0 flex-[1_1_360px] space-y-3">
                    {t.target ? <TargetPreview target={t.target} /> : <Empty>글이 이미 지워졌어요.</Empty>}
                    <p className="text-sm text-ink-700">
                      숨긴 이유: {t.reason} · {formatDate(t.hidden_at)} 숨김
                    </p>
                    {t.objection && (
                      <div className="rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm">
                        <p className="font-semibold text-brand-900">작성자 이의 제기 · {timeAgo(t.objection_at!)}</p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-brand-900">{t.objection}</p>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-[1_1_260px] space-y-3">
                    <p className={`text-sm font-semibold ${left <= 3 ? "text-red-700" : "text-ink-700"}`}>
                      {left > 0 ? `결정 기한까지 ${left}일 (${formatDate(t.review_by)})` : `결정 기한이 지났어요 (${formatDate(t.review_by)})`}
                    </p>
                    <form action={restoreContent}>
                      <input type="hidden" name="takedown" value={t.id} />
                      <button className="btn-secondary w-full">다시 보이기</button>
                    </form>
                    <form action={deleteContent} className="space-y-2 rounded-xl border border-ink-200 p-3">
                      <input type="hidden" name="takedown" value={t.id} />
                      <label className="flex items-start gap-2 text-[13px] text-ink-600">
                        <input type="checkbox" required className="mt-0.5" />
                        <span>지운 글은 되돌릴 수 없어요.</span>
                      </label>
                      <button className="w-full rounded-lg bg-red-700 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-red-800">
                        지우기
                      </button>
                    </form>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">최근 결정</h2>
        {recent.length === 0 ? (
          <Empty>아직 결정한 기록이 없어요.</Empty>
        ) : (
          <Card className="overflow-x-auto p-0!">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-ink-200 bg-ink-50 text-ink-600">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">대상</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">결과</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">숨긴 이유</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">결정한 날</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">결정한 사람</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {recent.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5">
                      {REPORT_TARGET_LABEL[t.target_type]} #{t.target_id}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{t.status === "restored" ? "다시 보임" : "지움"}</td>
                    <td className="px-4 py-2.5 text-ink-600">{t.reason}</td>
                    <td className="px-4 py-2.5">{t.decided_at ? formatDate(t.decided_at) : "-"}</td>
                    <td className="px-4 py-2.5">{t.decider ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>
    </div>
  );
}

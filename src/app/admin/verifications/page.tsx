import Link from "next/link";
import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, Empty } from "@/components/ui";
import { approveLicense, rejectLicense } from "@/app/actions/verify";
import { requireAdmin } from "@/lib/auth";
import { retentionNow } from "@/lib/retention";
import { pendingLicenseChecks, recentLicenseDecisions } from "@/lib/queries";
import { LICENSE_DOCS, LICENSE_PENDING_DAYS, LICENSE_REJECT_REASONS, type Profession } from "@/lib/constants";
import { careerLabel, formatDate, parseDbDate, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "면허 확인 요청", robots: { index: false } };

type Pending = Awaited<ReturnType<typeof pendingLicenseChecks>>[number];

function RequestCard({ check }: { check: Pending }) {
  const fileUrl = `/admin/verifications/${check.id}/file`;
  const doc = LICENSE_DOCS[check.profession as Profession] ?? "면허증 또는 자격증";
  const left = Math.ceil(
    (parseDbDate(check.created_at).getTime() + LICENSE_PENDING_DAYS * 86_400_000 - Date.now()) / 86_400_000,
  );
  return (
    <Card>
      <div className="flex flex-wrap gap-6">
        <div className="min-w-0 flex-[1_1_320px]">
          {!check.file_name ? (
            <p className="rounded-xl bg-ink-50 px-4 py-16 text-center text-sm text-ink-500">
              사진 파일이 없어요. 반려하고 다시 올려 달라고 안내해 주세요.
            </p>
          ) : check.file_type === "application/pdf" ? (
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center rounded-xl border border-ink-200 bg-ink-50 px-4 py-16 text-sm font-semibold text-brand-700 hover:bg-ink-100"
            >
              PDF 서류 새 창에서 열기
            </a>
          ) : (
            <a href={fileUrl} target="_blank" rel="noreferrer" className="block rounded-xl border border-ink-200 bg-ink-50 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- 운영자만 보는 임시 파일이라 이미지 최적화를 거치지 않는다 */}
              <img src={fileUrl} alt={`${check.nickname}님이 올린 서류`} className="mx-auto max-h-[420px] rounded-lg object-contain" />
              <span className="mt-2 block text-center text-[13px] text-ink-500">눌러서 원래 크기로 보기</span>
            </a>
          )}
        </div>

        <div className="min-w-0 flex-[1_1_300px] space-y-5">
          <div>
            <p className="text-lg font-bold">{check.nickname}</p>
            <p className="text-sm text-ink-600">
              {check.profession} · {careerLabel(check.career_years)} · {formatDate(check.created_at)} 제출 ({timeAgo(check.created_at)})
            </p>
            <p className={`mt-1 text-sm font-semibold ${left <= 2 ? "text-red-700" : "text-ink-700"}`}>
              {left > 0 ? `확인 기한까지 ${left}일` : "오늘 안에 확인하지 않으면 사진이 지워져요"}
            </p>
          </div>

          <div className="rounded-xl bg-ink-50 px-4 py-3 text-sm">
            <p className="mb-1.5 font-semibold text-ink-800">확인할 것</p>
            <ul className="space-y-1 text-ink-700">
              <li>· 서류가 <b>{doc}</b>인가요?</li>
              <li>· 이름·면허번호·면허 종류가 또렷하게 읽히나요?</li>
              <li>· 다른 사진을 합치거나 글자를 고친 흔적은 없나요?</li>
            </ul>
            <p className="mt-2 text-[13px] text-ink-500">사진 속 이름·면허번호는 어디에도 옮겨 적지 마세요.</p>
          </div>

          <form action={approveLicense}>
            <input type="hidden" name="id" value={check.id} />
            <button className="btn-primary w-full">승인하기 · 가입 완료</button>
          </form>

          <details className="rounded-xl border border-ink-200">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-ink-700">반려하기</summary>
            <div className="border-t border-ink-100 px-4 py-4">
              <ActionForm action={rejectLicense} submitLabel="반려하기" submitClassName="btn-secondary w-full" className="space-y-3">
                <input type="hidden" name="id" value={check.id} />
                <fieldset className="space-y-2 text-sm">
                  <legend className="mb-1 text-ink-600">회원에게 이 이유가 그대로 보여요.</legend>
                  {LICENSE_REJECT_REASONS.map((r) => (
                    <label key={r} className="flex items-start gap-2">
                      <input type="radio" name="reason" value={r} required className="mt-1" />
                      <span>{r}</span>
                    </label>
                  ))}
                  <label className="flex items-start gap-2">
                    <input type="radio" name="reason" value="other" className="mt-1" />
                    <span>직접 쓰기</span>
                  </label>
                  <textarea name="reason_text" maxLength={200} className="input min-h-16" placeholder="직접 쓰기를 골랐다면 이유를 적어 주세요" />
                </fieldset>
              </ActionForm>
            </div>
          </details>
        </div>
      </div>
    </Card>
  );
}

export default async function AdminVerificationsPage() {
  await requireAdmin();
  // 기한이 지났거나 확인이 끝났는데 남아 있는 사진이 있으면 이때 함께 지운다.
  await retentionNow();
  const [pending, recent] = await Promise.all([pendingLicenseChecks(), recentLicenseDecisions()]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="text-sm font-semibold text-brand-700">운영자</p>
        <h1 className="mt-1 text-2xl font-bold">면허 확인 요청 {pending.length}건</h1>
        <p className="mt-1 text-[15px] text-ink-600">
          먼저 들어온 요청부터 보여요. 승인하거나 반려하면 사진은 바로 지워지고, 처리한 기록만 남아요.
          {LICENSE_PENDING_DAYS}일 안에 확인하지 못한 사진은 자동으로 지워지고 회원에게 다시 올려 달라고 안내돼요.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/admin/log" className="text-brand-700 hover:underline">
            운영자 작업 기록 보기
          </Link>
        </p>
      </header>

      {pending.length === 0 ? (
        <Empty>확인할 요청이 없어요.</Empty>
      ) : (
        <div className="space-y-5">
          {pending.map((c) => (
            <RequestCard key={c.id} check={c} />
          ))}
        </div>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">최근 처리한 요청</h2>
        {recent.length === 0 ? (
          <Empty>아직 처리한 요청이 없어요.</Empty>
        ) : (
          <Card className="overflow-x-auto p-0!">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-ink-200 bg-ink-50 text-ink-600">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">닉네임</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">직종</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">결과</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">처리한 날</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">처리한 사람</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {recent.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-medium">{c.nickname}</td>
                    <td className="px-4 py-2.5">{c.profession}</td>
                    <td className="px-4 py-2.5">
                      {c.status === "approved" ? (
                        <span className="font-semibold text-brand-700">승인</span>
                      ) : (
                        <span>
                          <span className="font-semibold text-amber-800">반려</span>
                          <span className="block text-[13px] text-ink-500">{c.reject_reason}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">{c.reviewed_at ? formatDate(c.reviewed_at) : "-"}</td>
                    <td className="px-4 py-2.5">{c.reviewer ?? "-"}</td>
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

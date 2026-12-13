import Link from "next/link";
import type { Metadata } from "next";
import { Card, Empty } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_ACTIONS, recentAdminLog } from "@/lib/admin-log";
import { ADMIN_LOG_DAYS, REPORT_TARGET_LABEL, type ReportTarget } from "@/lib/constants";
import { parseDbDate } from "@/lib/format";

export const metadata: Metadata = { title: "운영자 작업 기록", robots: { index: false } };

const TIME = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function targetLabel(type: string | null, id: number | null) {
  if (!type || id == null) return "-";
  if (type === "license_check") return `면허 확인 요청 #${id}`;
  return `${REPORT_TARGET_LABEL[type as ReportTarget] ?? type} #${id}`;
}

export default async function AdminLogPage() {
  await requireAdmin();
  const log = await recentAdminLog();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand-700">운영자</p>
        <h1 className="mt-1 text-2xl font-bold">운영자 작업 기록</h1>
        <p className="mt-1 text-[15px] text-ink-600">
          면허 사진 열람, 면허 승인·반려, 글 숨김·삭제처럼 회원 정보를 다루는 운영자 작업을 남겨요. 법에서 정한 접속기록
          점검용이며 {Math.round(ADMIN_LOG_DAYS / 365)}년이 지나면 지워요. 운영자 계정이 아닌 회원의 활동은 남기지
          않아요.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/admin/verifications" className="text-brand-700 hover:underline">
            면허 확인
          </Link>
          <span className="mx-2 text-ink-300">·</span>
          <Link href="/admin/reports" className="text-brand-700 hover:underline">
            신고 처리
          </Link>
        </p>
      </header>

      {log.length === 0 ? (
        <Empty>아직 기록이 없어요.</Empty>
      ) : (
        <Card className="overflow-x-auto p-0!">
          <table className="w-full min-w-[520px] text-left text-sm">
            <caption className="sr-only">최근 운영자 작업 {log.length}건</caption>
            <thead className="border-b border-ink-200 bg-ink-50 text-ink-600">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">시각</th>
                <th scope="col" className="px-4 py-2.5 font-medium">운영자</th>
                <th scope="col" className="px-4 py-2.5 font-medium">작업</th>
                <th scope="col" className="px-4 py-2.5 font-medium">대상</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {log.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-ink-600">
                    {TIME.format(parseDbDate(e.created_at))}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{e.admin_name}</td>
                  <td className="px-4 py-2.5">{ADMIN_ACTIONS[e.action] ?? e.action}</td>
                  <td className="px-4 py-2.5 text-ink-600">{targetLabel(e.target_type, e.target_id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <p className="text-[13px] text-ink-500">최근 200건까지 보여요.</p>
    </div>
  );
}

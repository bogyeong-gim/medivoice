import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import LicenseFileInput from "@/components/LicenseFileInput";
import LicenseProfessionField from "@/components/LicenseProfessionField";
import { LicenseHandling } from "@/components/LicenseHandling";
import { SignupSteps } from "@/components/SignupSteps";
import { Card } from "@/components/ui";
import { logout } from "@/app/actions/auth";
import { cancelLicense, submitLicense } from "@/app/actions/verify";
import { isMember, requireLogin } from "@/lib/auth";
import { latestLicenseCheck } from "@/lib/queries";
import { formatDate, parseDbDate } from "@/lib/format";
import { LICENSE_PENDING_DAYS, LICENSE_MAX_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "면허 확인" };

/** 면허 사진 제출 폼. 처음 제출, 반려 후 재제출, 확인 중 사진 바꾸기에 함께 쓴다. */
function SubmitForm({ profession, submitLabel }: { profession: string; submitLabel: string }) {
  return (
    <ActionForm action={submitLicense} submitLabel={submitLabel}>
      <LicenseProfessionField defaultValue={profession} />

      <div>
        <p className="mb-2 text-sm font-medium text-ink-700">면허증 사진</p>
        <ul className="mb-3 space-y-1 rounded-lg bg-ink-50 px-3.5 py-2.5 text-[13px] text-ink-700">
          <li>· 면허증 전체가 나오게, 빛 반사 없이 찍어 주세요.</li>
          <li>· 이름, 면허번호, 면허 종류가 읽혀야 확인할 수 있어요.</li>
          <li>
            · <b>주민등록번호는 가려 주세요.</b> 확인에 필요하지 않아요.
          </li>
          <li>· JPG·PNG·WebP 사진이나 PDF (PDF는 {LICENSE_MAX_LABEL} 이하)</li>
        </ul>
        <LicenseFileInput />
      </div>

      <fieldset className="rounded-xl border border-ink-200 p-4">
        <legend className="px-1 text-sm font-semibold text-ink-800">면허 확인을 위한 개인정보 수집·이용 동의 (필수)</legend>
        <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5 text-[13px]">
          <dt className="text-ink-500">받는 것</dt>
          <dd className="text-ink-800">면허증(자격증) 사진과 그 안에 적힌 정보 (이름, 면허번호 등)</dd>
          <dt className="text-ink-500">쓰는 곳</dt>
          <dd className="text-ink-800">의료인인지, 고른 직종이 맞는지 확인하는 데에만 써요</dd>
          <dt className="text-ink-500">보관 기간</dt>
          <dd className="text-ink-800">확인이 끝나면(승인·반려) 또는 제출을 취소하면 바로 삭제</dd>
        </dl>
        <p className="mt-2 text-[13px] text-ink-500">동의하지 않을 수 있지만, 그러면 가입을 마칠 수 없어요.</p>
        <label className="mt-3 flex items-start gap-2 text-sm text-ink-800">
          <input type="checkbox" name="consent" className="mt-1" required />
          <span>위 내용을 확인했고 동의합니다.</span>
        </label>
      </fieldset>
    </ActionForm>
  );
}

export default async function VerifyPage() {
  const user = await requireLogin("/verify");
  if (isMember(user)) redirect("/me");
  const last = await latestLicenseCheck(user.id);
  const pending = user.verify_status === "pending" && last?.status === "pending" ? last : null;
  const rejected = user.verify_status === "rejected" && last?.status === "rejected" ? last : null;
  const expired = user.verify_status === "unverified" && last?.status === "expired" ? last : null;
  const deadline = pending
    ? formatDate(new Date(parseDbDate(pending.created_at).getTime() + LICENSE_PENDING_DAYS * 86_400_000).toISOString())
    : null;

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-2xl font-bold">면허 확인</h1>
      <p className="mb-5 text-[15px] text-ink-600">
        {user.nickname}님, 면허 확인이 끝나면 가입이 완료돼요. 그때부터 리뷰·연봉 등록과 커뮤니티 글쓰기를 할 수 있어요.
      </p>
      <SignupSteps current={pending ? 3 : 2} />

      {pending ? (
        <div className="space-y-5">
          <Card>
            <h2 className="text-lg font-bold">운영자가 면허를 확인하고 있어요</h2>
            <p className="mt-1 text-sm text-ink-600">
              확인 결과는 로그인하면 이 화면에서 볼 수 있어요. 승인되면 바로 모든 기능을 쓸 수 있어요.
            </p>
            <dl className="mt-4 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2 border-t border-ink-100 pt-4 text-sm">
              <dt className="text-ink-500">직종</dt>
              <dd className="font-medium">{pending.profession}</dd>
              <dt className="text-ink-500">제출한 날</dt>
              <dd className="font-medium">{formatDate(pending.created_at)}</dd>
              <dt className="text-ink-500">올린 사진</dt>
              <dd className="font-medium">운영자만 볼 수 있고, 확인이 끝나면 바로 지워져요</dd>
              <dt className="text-ink-500">확인 기한</dt>
              <dd className="font-medium">
                {deadline}까지
                <span className="block text-[13px] font-normal text-ink-500">
                  그때까지 확인하지 못하면 사진을 지우고, 다시 올려 달라고 이 화면에서 알려 드려요.
                </span>
              </dd>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-ink-100 pt-4">
              <form action={cancelLicense}>
                <button className="btn-secondary">제출 취소하고 사진 지우기</button>
              </form>
            </div>
          </Card>
          <details className="group rounded-[14px] border border-ink-200 bg-white">
            <summary className="cursor-pointer list-none px-5 py-4 text-[15px] font-semibold text-ink-800 sm:px-6">
              사진을 잘못 올렸나요? 다른 사진으로 다시 올리기
              <span className="ml-1 text-ink-400 group-open:hidden">＋</span>
            </summary>
            <div className="border-t border-ink-100 px-5 pt-5 pb-6 sm:px-6">
              <p className="mb-4 text-[13px] text-ink-500">새 사진을 올리면 지금 사진은 바로 지워져요.</p>
              <SubmitForm profession={pending.profession} submitLabel="새 사진으로 다시 제출" />
            </div>
          </details>
        </div>
      ) : (
        <div className="space-y-5">
          {expired && (
            <div role="status" className="rounded-[14px] border border-amber-200 bg-amber-50 px-5 py-4">
              <p className="font-semibold text-amber-900">{LICENSE_PENDING_DAYS}일 안에 확인하지 못해 올린 사진을 지웠어요</p>
              <p className="mt-1 text-sm text-amber-900">기다리게 해서 미안해요. 아래에서 다시 올려 주세요.</p>
            </div>
          )}
          {rejected && (
            <div role="status" className="rounded-[14px] border border-amber-200 bg-amber-50 px-5 py-4">
              <p className="font-semibold text-amber-900">지난번에 올린 서류로는 확인하지 못했어요</p>
              <p className="mt-1 text-sm text-amber-900">{rejected.reject_reason}</p>
              <p className="mt-2 text-[13px] text-amber-800">올렸던 사진은 이미 지웠어요. 아래에서 다시 올려 주세요.</p>
            </div>
          )}
          <Card>
            <h2 className="mb-4 text-lg font-bold">면허 사진은 이렇게 다뤄요</h2>
            <LicenseHandling />
          </Card>
          <Card>
            <SubmitForm profession={rejected?.profession ?? user.profession} submitLabel="제출하기" />
          </Card>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-500">
        <Link href="/guide#license" className="text-brand-700 hover:underline">
          면허 확인 안내 자세히 보기
        </Link>
        <span className="flex items-center gap-1">
          <Link href="/me/delete" className="rounded-lg px-3 py-2 text-ink-500 hover:bg-ink-100">
            가입 그만두기
          </Link>
          <form action={logout}>
            <button className="rounded-lg px-3 py-2 text-ink-600 hover:bg-ink-100">로그아웃</button>
          </form>
        </span>
      </div>
    </div>
  );
}

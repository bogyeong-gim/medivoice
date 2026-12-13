import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import { Card, Field } from "@/components/ui";
import { createPost } from "@/app/actions/community";
import { requireUser } from "@/lib/auth";
import { BOARDS, boardBySlug } from "@/lib/constants";

export const metadata: Metadata = { title: "글쓰기" };

export default async function WritePage({ searchParams }: { searchParams: Promise<{ board?: string }> }) {
  const user = await requireUser("/community/write");
  const preset = boardBySlug((await searchParams).board ?? "")?.slug ?? "";
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-2xl font-bold">글쓰기</h1>
      <p className="mb-3 text-sm text-ink-500">
        <b>
          {user.profession} · {user.nickname}
        </b>{" "}
        으로 게시됩니다. 환자 정보와 특정인 신상은 절대 쓰지 마세요.
      </p>
      <p className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        커뮤니티 글에는 닉네임이 보여요. 같은 닉네임으로 쓴 글을 모아 보면 근무지나 누구인지 짐작될 수 있어요. 병원 리뷰에
        쓴 이야기와 겹치는 구체적인 일(날짜, 사건, 인원 등)은 여기서는 피해 주세요.
      </p>
      <Card>
        <ActionForm action={createPost} submitLabel="등록">
          <Field label="게시판">
            <select name="board" required defaultValue={preset} className="input">
              <option value="">선택</option>
              {BOARDS.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="제목">
            <input name="title" required minLength={2} maxLength={80} className="input" />
          </Field>
          <Field label="내용">
            <textarea name="body" required minLength={5} maxLength={5000} className="input min-h-60" />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}

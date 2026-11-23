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
      <p className="mb-5 text-sm text-slate-500">
        <b>
          {user.profession} · {user.nickname}
        </b>{" "}
        으로 게시됩니다. 환자 정보와 특정인 신상은 절대 쓰지 마세요.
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

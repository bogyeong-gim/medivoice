import { getCurrentUser } from "@/lib/auth";
import { readLicenseFile } from "@/lib/license";
import { getLicenseCheck } from "@/lib/queries";
import { logAdmin } from "@/lib/admin-log";

/**
 * 운영자 화면에서만 쓰는 면허 사진 보기. 운영자가 아니거나, 이미 확인이 끝난(사진을 지운) 요청이면 404.
 * 브라우저·중간 서버에 남지 않도록 저장하지 말라고 알린다.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const notFound = () => new Response("Not Found", { status: 404, headers: { "Cache-Control": "no-store" } });

  const user = await getCurrentUser();
  if (!user?.is_admin) return notFound();

  const check = await getLicenseCheck(Number((await params).id));
  if (!check || check.status !== "pending" || !check.file_name || !check.file_type) return notFound();

  const file = await readLicenseFile(check.file_name);
  if (!file) return notFound();
  await logAdmin(user, "license.view", "license_check", check.id);

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": check.file_type,
      "Content-Disposition": "inline",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

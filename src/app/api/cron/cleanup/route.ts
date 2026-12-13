import { createHash, timingSafeEqual } from "node:crypto";
import { retentionNow } from "@/lib/retention";

/**
 * 보관 기한 정리 정기 실행. Vercel이 vercel.json의 crons 일정대로 하루 한 번 부른다.
 * Vercel은 CRON_SECRET 환경 변수 값을 Authorization 머리글에 담아 보내므로, 값이 맞을 때만 실행한다.
 */
export const maxDuration = 60;

function sameSecret(a: string, b: string) {
  // 길이가 달라도 걸리는 시간이 같도록 해시를 비교한다.
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !sameSecret(auth, `Bearer ${secret}`)) {
    return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const result = await retentionNow();
  return Response.json(result ?? { error: "정리 실패 (서버 기록 확인)" }, {
    status: result ? 200 : 500,
    headers: { "Cache-Control": "no-store" },
  });
}

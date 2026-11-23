"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { choice, FormError, integer, text, toFormState, type FormState } from "@/lib/form";
import { HOSPITAL_TYPES, RATING_FIELDS, REGIONS } from "@/lib/constants";

export async function createHospital(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/hospitals/new");
  let id: number;
  try {
    const name = text(fd, "name", "병원 이름", { min: 2, max: 60 });
    const type = choice(fd, "type", "병원 유형", HOSPITAL_TYPES);
    const region = choice(fd, "region", "지역", REGIONS);
    const address = text(fd, "address", "주소", { max: 120, optional: true });

    const existing = get<{ id: number }>("SELECT id FROM hospitals WHERE name = ? AND region = ?", name, region);
    if (existing) throw new FormError("같은 지역에 같은 이름의 병원이 이미 등록되어 있습니다. 검색해 보세요.");

    id = run(
      "INSERT INTO hospitals (name, type, region, address, created_by) VALUES (?, ?, ?, ?, ?)",
      name,
      type,
      region,
      address || null,
      user.id,
    ).id;
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/hospitals");
  redirect(`/hospitals/${id}`);
}

export async function createReview(hospitalId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser(`/hospitals/${hospitalId}/review`);
  try {
    if (!get("SELECT 1 FROM hospitals WHERE id = ?", hospitalId)) throw new FormError("병원을 찾을 수 없습니다.");
    if (get("SELECT 1 FROM reviews WHERE hospital_id = ? AND user_id = ?", hospitalId, user.id)) {
      throw new FormError("이 병원에는 이미 리뷰를 작성했습니다.");
    }
    const status = choice(fd, "status", "재직 상태", ["재직 중", "퇴사"] as const);
    const ratings = {
      rating_overall: integer(fd, "rating_overall", "총점", { min: 1, max: 5 })!,
      ...Object.fromEntries(
        RATING_FIELDS.map((f) => [f.key, integer(fd, f.key, f.label, { min: 1, max: 5 })!]),
      ),
    } as Record<string, number>;
    const title = text(fd, "title", "한줄 평", { min: 5, max: 80 });
    const pros = text(fd, "pros", "장점", { min: 20, max: 2000 });
    const cons = text(fd, "cons", "단점", { min: 20, max: 2000 });
    const advice = text(fd, "advice", "경영진에게 한마디", { max: 1000, optional: true });

    run(
      `INSERT INTO reviews (hospital_id, user_id, profession, status, rating_overall, rating_pay, rating_worklife,
                            rating_culture, rating_growth, rating_management, title, pros, cons, advice)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      hospitalId,
      user.id,
      user.profession,
      status,
      ratings.rating_overall,
      ratings.rating_pay,
      ratings.rating_worklife,
      ratings.rating_culture,
      ratings.rating_growth,
      ratings.rating_management,
      title,
      pros,
      cons,
      advice || null,
    );
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath(`/hospitals/${hospitalId}`);
  redirect(`/hospitals/${hospitalId}`);
}

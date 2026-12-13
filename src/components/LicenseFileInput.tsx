"use client";

import { useEffect, useState } from "react";
import {
  LICENSE_ACCEPT,
  LICENSE_IMAGE_MAX_SIDE,
  LICENSE_IMAGE_QUALITY,
  LICENSE_MAX_BYTES,
  LICENSE_MAX_LABEL,
} from "@/lib/constants";

type Picked = { url: string; pdf: boolean; name: string };

/**
 * 사진을 긴 쪽 LICENSE_IMAGE_MAX_SIDE 이하로 줄여 JPG로 다시 만든다.
 * 새로 그리면서 사진에 붙어 있던 촬영 위치·기기 정보(EXIF)는 따라오지 않는다. 사진 방향은 브라우저가 맞춰 준다.
 */
async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LICENSE_IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#fff"; // 투명한 PNG 캡처도 흰 바탕으로
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", LICENSE_IMAGE_QUALITY));
  if (!blob) throw new Error("toBlob");
  return new File([blob], "license.jpg", { type: "image/jpeg" });
}

/** 면허 사진 고르기. 올리기 전에 주민등록번호가 가려졌는지 직접 볼 수 있도록 미리 보여 준다. */
export default function LicenseFileInput() {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // 미리보기 주소는 브라우저 메모리에만 있다. 다른 파일을 고르거나 화면을 떠나면 바로 버린다.
  useEffect(() => () => {
    if (picked) URL.revokeObjectURL(picked.url);
  }, [picked]);

  async function onPick(input: HTMLInputElement) {
    const original = input.files?.[0];
    setProblem(null);
    if (!original) {
      input.setCustomValidity("");
      setPicked(null);
      return;
    }
    let file = original;
    if (original.type.startsWith("image/")) {
      // 줄이는 동안 제출하면 원본이 올라가므로 잠시 막는다.
      input.setCustomValidity("사진을 준비하고 있어요. 잠시 뒤 다시 눌러 주세요.");
      setBusy(true);
      try {
        file = await shrinkImage(original);
        const dt = new DataTransfer();
        dt.items.add(file);
        input.files = dt.files; // 이 대입은 change 이벤트를 다시 일으키지 않는다.
      } catch {
        const msg = "사진을 읽지 못했어요. JPG나 PNG 사진으로 다시 골라 주세요.";
        input.value = "";
        input.setCustomValidity(msg);
        setProblem(msg);
        setPicked(null);
        return;
      } finally {
        setBusy(false);
      }
    }
    // 줄인 뒤에도 큰 파일(주로 PDF)은 서버로 보내기 전에 막는다 (브라우저가 이 문구를 띄운다).
    const tooBig = file.size > LICENSE_MAX_BYTES ? `${LICENSE_MAX_LABEL} 이하 파일만 올릴 수 있어요.` : "";
    input.setCustomValidity(tooBig);
    setProblem(tooBig || null);
    setPicked({ url: URL.createObjectURL(file), pdf: file.type === "application/pdf", name: original.name });
  }

  return (
    <div className="space-y-3">
      <input
        type="file"
        name="license"
        accept={LICENSE_ACCEPT}
        required
        className="block w-full cursor-pointer rounded-lg border border-ink-300 bg-white text-sm text-ink-700 file:mr-3 file:cursor-pointer file:border-0 file:border-r file:border-ink-200 file:bg-ink-50 file:px-4 file:py-3 file:font-medium file:text-ink-800 hover:file:bg-ink-100"
        onChange={(e) => void onPick(e.currentTarget)}
      />
      <p className="text-[13px] text-ink-500">
        사진은 올리기 전에 이 화면에서 크기를 줄이고, 사진에 붙어 있는 촬영 위치 같은 정보도 함께 지워요. PDF는{" "}
        {LICENSE_MAX_LABEL}까지 올릴 수 있어요.
      </p>
      {busy && <p className="text-sm text-ink-600">사진을 준비하고 있어요…</p>}
      {problem && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {problem}
        </p>
      )}
      {picked &&
        (picked.pdf ? (
          <p className="rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-600">PDF 파일: {picked.name}</p>
        ) : (
          <figure className="rounded-xl border border-ink-200 bg-ink-50 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에만 있는 미리보기라 최적화 대상이 아니다 */}
            <img src={picked.url} alt="올릴 면허증 사진 미리보기" className="mx-auto max-h-72 rounded-lg object-contain" />
            <figcaption className="mt-2 text-center text-[13px] text-ink-600">
              주민등록번호가 가려졌는지, 이름과 면허번호가 읽히는지 확인해 주세요.
            </figcaption>
          </figure>
        ))}
    </div>
  );
}

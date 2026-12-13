"use client";

import { useEffect, useState } from "react";
import { LICENSE_ACCEPT, LICENSE_MAX_BYTES } from "@/lib/constants";

type Picked = { url: string; pdf: boolean; name: string };

/** 면허 사진 고르기. 올리기 전에 주민등록번호가 가려졌는지 직접 볼 수 있도록 미리 보여 준다. */
export default function LicenseFileInput() {
  const [picked, setPicked] = useState<Picked | null>(null);

  // 미리보기 주소는 브라우저 메모리에만 있다. 다른 파일을 고르거나 화면을 떠나면 바로 버린다.
  useEffect(() => () => {
    if (picked) URL.revokeObjectURL(picked.url);
  }, [picked]);

  return (
    <div className="space-y-3">
      <input
        type="file"
        name="license"
        accept={LICENSE_ACCEPT}
        required
        className="block w-full cursor-pointer rounded-lg border border-ink-300 bg-white text-sm text-ink-700 file:mr-3 file:cursor-pointer file:border-0 file:border-r file:border-ink-200 file:bg-ink-50 file:px-4 file:py-3 file:font-medium file:text-ink-800 hover:file:bg-ink-100"
        onChange={(e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          // 너무 큰 파일은 서버로 보내기 전에 막는다 (브라우저가 이 문구를 띄운다).
          input.setCustomValidity(file && file.size > LICENSE_MAX_BYTES ? "10MB 이하 파일만 올릴 수 있어요." : "");
          setPicked(file ? { url: URL.createObjectURL(file), pdf: file.type === "application/pdf", name: file.name } : null);
        }}
      />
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

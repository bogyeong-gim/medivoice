import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { all } from "./db";
import { LICENSE_MAX_BYTES } from "./constants";
import { FormError } from "./form";
import { defaultLicenseUploadDir } from "./schema";

/**
 * 면허 사진 임시 보관함. 웹에서 바로 열 수 없는 곳(data/ 아래, git 제외)에 두고,
 * 운영자 화면에서만 /admin/verifications/[id]/file 을 거쳐 본다.
 * 승인·반려·취소하면 바로 지운다.
 */
const UPLOAD_DIR = defaultLicenseUploadDir();

const TYPES = [
  { mime: "image/jpeg", ext: "jpg", magic: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", magic: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/webp", ext: "webp", magic: (b: Buffer) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" },
  { mime: "application/pdf", ext: "pdf", magic: (b: Buffer) => b.toString("latin1", 0, 5) === "%PDF-" },
] as const;

/** 저장할 때 만든 이름만 받는다 (경로를 벗어나는 이름을 막는다). */
const FILE_NAME = /^[a-f0-9]{32}\.(jpg|png|webp|pdf)$/;

function filePath(fileName: string) {
  if (!FILE_NAME.test(fileName)) throw new Error("잘못된 파일 이름");
  return path.join(UPLOAD_DIR, fileName);
}

/** 폼에서 받은 파일을 확인하고 저장한다. 확장자나 브라우저가 알려 준 형식이 아니라 파일 내용으로 형식을 판단한다. */
export async function saveLicenseFile(entry: FormDataEntryValue | null): Promise<{ fileName: string; mime: string }> {
  if (!(entry instanceof File) || entry.size === 0) throw new FormError("면허증 사진을 올려 주세요.");
  if (entry.size > LICENSE_MAX_BYTES) throw new FormError("10MB 이하 파일만 올릴 수 있어요.");
  const buf = Buffer.from(await entry.arrayBuffer());
  const type = TYPES.find((t) => t.magic(buf));
  if (!type) throw new FormError("JPG, PNG, WebP 사진이나 PDF 파일만 올릴 수 있어요.");

  const fileName = `${randomBytes(16).toString("hex")}.${type.ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(filePath(fileName), buf, { mode: 0o600 });
  return { fileName, mime: type.mime };
}

export async function readLicenseFile(fileName: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(filePath(fileName));
  } catch {
    return null;
  }
}

export async function deleteLicenseFile(fileName: string | null | undefined) {
  if (!fileName) return;
  await fs.rm(filePath(fileName), { force: true });
}

/**
 * 확인 중(pending)인 요청에 걸려 있지 않은 파일을 모두 지운다.
 * 승인·반려 뒤 삭제가 실패했거나, 저장 직후 DB 기록이 실패해 남은 파일까지 정리한다.
 */
export async function purgeOrphanLicenseFiles() {
  let names: string[];
  try {
    names = await fs.readdir(UPLOAD_DIR);
  } catch {
    return;
  }
  const keep = new Set(
    all<{ file_name: string }>("SELECT file_name FROM license_checks WHERE status = 'pending' AND file_name IS NOT NULL").map(
      (r) => r.file_name,
    ),
  );
  // 방금 저장하고 아직 DB에 적기 전인 파일은 건드리지 않도록 10분 지난 것만 지운다.
  const cutoff = Date.now() - 10 * 60 * 1000;
  await Promise.all(
    names
      .filter((n) => FILE_NAME.test(n) && !keep.has(n))
      .map(async (n) => {
        const stat = await fs.stat(filePath(n)).catch(() => null);
        if (stat && stat.mtimeMs < cutoff) await deleteLicenseFile(n);
      }),
  );
}

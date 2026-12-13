// 면허 사진 임시 보관함. 운영(Vercel): Vercel Blob의 비공개 저장소, 개발: data/license-uploads 폴더.
// Next 서버(src/lib/license.ts)와 scripts/cleanup.mts 양쪽에서 쓰므로 server-only를 붙이지 않는다.
// 어느 쪽이든 웹 주소로 바로 열 수 없고, 운영자 화면의 /admin/verifications/[id]/file 을 거쳐서만 본다.
import fs from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { defaultLicenseUploadDir } from "./schema.ts";

export type LicenseStore = {
  save(name: string, data: Buffer, contentType: string): Promise<void>;
  read(name: string): Promise<Buffer | null>;
  remove(name: string): Promise<void>;
  /** 정리용: 보관 중인 파일 이름과 저장한 시각(ms) */
  list(): Promise<{ name: string; savedAt: number }[]>;
};

/** 저장할 때 만든 이름만 받는다 (경로를 벗어나는 이름을 막는다). */
export const LICENSE_FILE_NAME = /^[a-f0-9]{32}\.(jpg|png|webp|pdf)$/;

function checkName(name: string) {
  if (!LICENSE_FILE_NAME.test(name)) throw new Error("잘못된 파일 이름");
}

const PREFIX = "license-uploads/";

const blobStore: LicenseStore = {
  async save(name, data, contentType) {
    checkName(name);
    await put(PREFIX + name, data, { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType });
  },
  async read(name) {
    checkName(name);
    // 중간 캐시에 사본이 남지 않도록 원본 저장소에서 바로 읽는다.
    const r = await get(PREFIX + name, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return Buffer.from(await new Response(r.stream).arrayBuffer());
  },
  async remove(name) {
    checkName(name);
    await del(PREFIX + name);
  },
  async list() {
    const out: { name: string; savedAt: number }[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: PREFIX, cursor });
      for (const b of page.blobs) out.push({ name: b.pathname.slice(PREFIX.length), savedAt: b.uploadedAt.getTime() });
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  },
};

function folderStore(dir: string): LicenseStore {
  return {
    async save(name, data) {
      checkName(name);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, name), data, { mode: 0o600 });
    },
    async read(name) {
      checkName(name);
      try {
        return await fs.readFile(path.join(dir, name));
      } catch {
        return null;
      }
    },
    async remove(name) {
      checkName(name);
      await fs.rm(path.join(dir, name), { force: true });
    },
    async list() {
      let names: string[];
      try {
        names = await fs.readdir(dir);
      } catch {
        return [];
      }
      const out: { name: string; savedAt: number }[] = [];
      for (const name of names) {
        const stat = await fs.stat(path.join(dir, name)).catch(() => null);
        if (stat?.isFile()) out.push({ name, savedAt: stat.mtimeMs });
      }
      return out;
    },
  };
}

/**
 * Vercel 프로젝트에 Blob 저장소를 연결하면 들어가는 값(BLOB_READ_WRITE_TOKEN 또는 BLOB_STORE_ID)이 있으면 Vercel Blob,
 * 없으면 로컬 폴더. 저장소는 비공개(private)로 만들어야 한다.
 */
export function licenseStore(): LicenseStore {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return blobStore;
  if (process.env.VERCEL) {
    throw new Error("BLOB_READ_WRITE_TOKEN이 설정되지 않았습니다. Vercel 프로젝트에 Blob 저장소(비공개)를 연결해 주세요.");
  }
  return folderStore(defaultLicenseUploadDir());
}

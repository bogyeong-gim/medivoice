import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // MVP에서는 요청 시 렌더링(dynamic rendering)을 사용한다.
  // 캐싱 전략은 운영 단계에서 cacheComponents와 함께 도입한다. (PLAN.md 4장 참고)
  cacheComponents: false,
  experimental: {
    serverActions: {
      // 면허 사진(최대 4MB, src/lib/constants.ts LICENSE_MAX_BYTES)을 Server Action으로 받는다.
      // 기본 1MB로는 PDF가 들어가지 않을 수 있다. Vercel의 요청 크기 한도(약 4.5MB)를 넘지 않게 둔다.
      bodySizeLimit: "4.5mb",
    },
  },
  // 개발용 DB 파일과 면허 사진 폴더(data/)가 배포 묶음에 들어가지 않게 한다. 운영에서는 Turso와 Vercel Blob을 쓴다.
  outputFileTracingExcludes: {
    "/*": ["./data/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

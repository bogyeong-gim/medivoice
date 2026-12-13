import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // MVP에서는 요청 시 렌더링(dynamic rendering)을 사용한다.
  // 캐싱 전략은 운영 단계에서 cacheComponents와 함께 도입한다. (PLAN.md 4장 참고)
  cacheComponents: false,
  experimental: {
    serverActions: {
      // 면허 사진(최대 10MB, src/lib/constants.ts LICENSE_MAX_BYTES)을 Server Action으로 받는다.
      // 기본 1MB로는 휴대폰 사진이 들어가지 않는다. 폼 경계 등 여유분을 더했다.
      bodySizeLimit: "11mb",
    },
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

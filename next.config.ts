import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // MVP에서는 요청 시 렌더링(dynamic rendering)을 사용한다.
  // 캐싱 전략은 운영 단계에서 cacheComponents와 함께 도입한다. (PLAN.md 4장 참고)
  cacheComponents: false,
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

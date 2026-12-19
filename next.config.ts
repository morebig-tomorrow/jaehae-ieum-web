import type { NextConfig } from "next";

/** 백엔드(Spring Boot) 주소. 서버에서만 읽는다. */
const apiUrl = process.env.JAEHAE_API_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      // 사진 3장(장당 최대 10MB)을 한 번에 올린다. 백엔드 한도는 장당 10MB, 요청당 50MB다.
      bodySizeLimit: "35mb",
    },
  },
  async rewrites() {
    // 백엔드가 돌려주는 사진 주소(/api/evidences/{id}/content)를 그대로 쓰도록 사진만 넘긴다.
    return [
      {
        source: "/api/evidences/:id/content",
        destination: `${apiUrl}/api/evidences/:id/content`,
      },
    ];
  },
};

export default nextConfig;

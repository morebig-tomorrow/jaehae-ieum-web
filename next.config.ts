import type { NextConfig } from "next";

const ngrokOrigins = ["*.ngrok-free.dev", "*.ngrok-free.app", "*.ngrok.io"];

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ngrokOrigins,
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
      allowedOrigins: ngrokOrigins,
    },
  },
};

export default nextConfig;

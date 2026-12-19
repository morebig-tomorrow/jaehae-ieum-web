import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "재해이음 — 농업재해 피해 신고",
    short_name: "재해이음",
    description: "농업재해 최초 피해 신고, 사진 검토, 추가 관찰 기록",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ff6f0f",
    lang: "ko",
    icons: [
      {
        src: "/figma/brand.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}

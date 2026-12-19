"use client";

import { useState } from "react";

export function EvidenceImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="grid aspect-square place-items-center p-2 text-center text-xs text-stone-600">
        사진을 불러오지 못했어요.
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="aspect-square w-full object-cover" onError={() => setFailed(true)} />;
}

"use client";

import { Notice } from "./ui/parts";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="farmer-width farmer-main">
      <Notice tone="red">
        <p role="alert">화면을 불러오지 못했습니다. 서버 연결 상태를 확인한 뒤 다시 시도해 주세요.</p>
        <button type="button" onClick={retry} className="mt-2 font-semibold underline">다시 불러오기</button>
      </Notice>
    </main>
  );
}

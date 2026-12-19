"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { FigmaIcon } from "./figma-icon";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "jaehae_pwa_banner_dismissed";
const emptySubscribe = () => () => {};

function getClientEnv(): "hidden" | "ios" | "other" {
  if (typeof window === "undefined") return "hidden";
  try {
    if (window.sessionStorage.getItem(DISMISS_KEY) === "1") return "hidden";
  } catch {
    // ignore
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
  if (isStandalone) return "hidden";
  const ua = window.navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (ua.includes("Macintosh") && nav.maxTouchPoints > 1);
  return isIos ? "ios" : "other";
}

export function PwaInstallBanner() {
  const env = useSyncExternalStore(emptySubscribe, getClientEnv, () => "hidden" as const);
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    function onBeforeInstall(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (env === "hidden" || dismissed) return null;

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  }

  async function handleAction() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
        handleDismiss();
      }
      return;
    }
    setExpanded((v) => !v);
  }

  return (
    <aside
      className="rounded-2xl border border-[#ffe0cf] bg-[#fffaf6] p-3.5"
      aria-label="홈 화면 앱 설치 안내"
    >
      <div className="flex items-center gap-3">
        <span className="shrink-0 overflow-hidden rounded-xl shadow-xs">
          <FigmaIcon name="brand" size={38} />
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block text-[13.5px] font-bold text-[var(--foreground)]">
            재해이음을 아이폰 앱처럼 쓰세요
          </strong>
          <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
            홈 화면에 추가하면 주소창 없이 바로 실행돼요.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAction}
          className="shrink-0 cursor-pointer rounded-xl bg-[var(--accent)] px-3 py-1.5 text-[12px] font-bold text-white transition hover:brightness-[0.96]"
        >
          {deferredPrompt ? "앱 설치" : expanded ? "닫기" : "설치 방법"}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="설치 안내 닫기"
          className="shrink-0 cursor-pointer px-1 text-[16px] leading-none text-[var(--subtle)] hover:text-[var(--foreground)]"
        >
          ×
        </button>
      </div>

      {expanded && !deferredPrompt && (
        <ol className="mt-3 space-y-1.5 rounded-xl bg-white p-3 text-[12px] leading-relaxed text-[var(--foreground-2)]">
          <li className="flex items-start gap-2">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--peach-soft)] text-[10.5px] font-bold text-[var(--accent)]">
              1
            </span>
            <span>
              {env === "ios"
                ? "Safari 하단 가운데 공유 버튼(□↑)을 눌러주세요."
                : "아이폰 Safari에서 접속 후 하단 공유 버튼(□↑)을 눌러주세요."}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--peach-soft)] text-[10.5px] font-bold text-[var(--accent)]">
              2
            </span>
            <span>
              아래로 내려 <strong>「홈 화면에 추가」</strong> → 우측 상단 <strong>「추가」</strong>
              를 누르면 완료돼요.
            </span>
          </li>
        </ol>
      )}
    </aside>
  );
}

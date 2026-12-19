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
  }

  return (
    <aside
      className="rounded-2xl border border-[#ffe0cf] bg-[#fffaf6] p-3.5"
      aria-label="홈 화면 앱 설치 안내"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center">
          <FigmaIcon name="brand" size={40} />
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block text-[13.5px] font-bold text-[var(--foreground)]">
            재해이음 앱 설치하기
          </strong>
        </div>
        <button
          type="button"
          onClick={handleAction}
          className="min-h-[36px] shrink-0 cursor-pointer rounded-xl bg-[var(--accent)] px-3.5 text-[13px] font-bold text-white transition hover:brightness-[0.96]"
        >
          설치하기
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
    </aside>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useState } from "react";

import { FigmaIcon } from "../ui/figma-icon";

export type Shot = {
  id: "CLOSE_UP" | "WHOLE_TREE" | "FIELD_OVERVIEW";
  tab: string;
  title: string;
  distance: string;
  sampleSrc: string;
  sampleAlt: string;
  frame?: boolean;
  checks: string[];
  avoid: string;
};

// 신고 화면의 사진 칸(피해 부위 근접, 나무 전체, 밭 전경)과 같은 순서로 맞춘다.
export const SHOTS: Shot[] = [
  {
    id: "CLOSE_UP",
    tab: "피해 부위",
    title: "상처 난 열매를 가까이",
    distance: "30~40cm",
    sampleSrc: "/figma/ai-camera-sample.png",
    sampleAlt: "감귤 열매와 잎을 가까이 찍은 예시",
    frame: true,
    checks: ["상처 난 열매 1~2개가 화면 가운데", "주변 잎 2~3장도 함께", "위에서 비스듬히(45도 정도)"],
    avoid: "너무 가까우면 초점이 흐려져요. 한 뼘 반 정도 떨어지세요.",
  },
  {
    id: "WHOLE_TREE",
    tab: "나무 전체",
    title: "피해 입은 나무 한 그루 전체",
    distance: "1~2m",
    sampleSrc: "/figma/citrus-day5-rot.png",
    sampleAlt: "감귤나무 가지와 열매 여러 개가 보이는 예시",
    checks: ["나무 한 그루가 화면에 다 들어오게", "상처 난 열매가 여러 개 보이게", "바닥에 떨어진 열매도 함께"],
    avoid: "나뭇잎이 화면을 가리면 피해 열매가 안 보여요.",
  },
  {
    id: "FIELD_OVERVIEW",
    tab: "밭 전경",
    title: "밭이 어디인지 알 수 있게 넓게",
    distance: "2~3m 뒤로",
    sampleSrc: "/figma/citrus-day5-drop.png",
    sampleAlt: "감귤밭 고랑과 나무 여러 그루가 보이는 전경 예시",
    checks: ["나무 3그루 이상이 함께", "돌담·하우스 등 밭 경계가 보이게", "피해가 몰린 쪽을 향해서"],
    avoid: "하늘만 넓게 나오지 않게 휴대폰을 조금 아래로 향하세요.",
  },
];

export const COMMON_TIPS = ["그늘이나 흐린 날 자연광에서", "플래시는 끄고", "두 손으로 잡고 흔들리지 않게"];

export function RealtimeCameraGuide({ returnTo = "/reports/new#guided-photos" }: { returnTo?: string }) {
  const [index, setIndex] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const shot = SHOTS[index];
  const isLast = index === SHOTS.length - 1;

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function stopVoice() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  function speak(target: Shot) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text = `${target.tab} 사진입니다. ${target.title}, ${target.distance} 거리에서 찍어 주세요. ${target.checks.join(". ")}. ${target.avoid}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ko-KR";
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  }

  function go(next: number) {
    setIndex(next);
    if (speaking) speak(SHOTS[next]);
  }

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-5 pb-6">
      <header className="space-y-1.5">
        <h1 className="text-[22px] font-bold leading-[1.35] tracking-tight text-[var(--foreground)]">
          피해 사진, 이렇게 찍어 주세요
        </h1>
        <p className="text-[14px] leading-relaxed text-[var(--muted)]">
          아래 3장을 찍으면 담당자가 피해를 빠르게 확인할 수 있어요.
        </p>
      </header>

      <div role="tablist" aria-label="촬영할 사진" className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[var(--fill)] p-1.5">
        {SHOTS.map((item, i) => {
          const active = i === index;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => go(i)}
              className={`flex cursor-pointer flex-col items-center gap-0.5 rounded-xl py-2.5 transition ${
                active ? "bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)]" : "hover:bg-white/60"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold ${
                  active ? "bg-[var(--accent)] text-white" : "bg-[#e5e8eb] text-[var(--muted)]"
                }`}
              >
                {i + 1}
              </span>
              <span
                className={`text-[14px] font-bold ${active ? "text-[var(--foreground)]" : "text-[var(--muted)]"}`}
              >
                {item.tab}
              </span>
            </button>
          );
        })}
      </div>

      <section role="tabpanel" aria-label={`${shot.tab} 촬영 방법`} className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <img src={shot.sampleSrc} alt={shot.sampleAlt} className="aspect-[4/3] w-full object-cover" />
          {shot.frame && (
            <img
              src="/figma/ai-camera-overlay-mobile.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-fill"
            />
          )}
          <span className="absolute left-3 top-3 rounded-full bg-[#16a34a] px-2.5 py-1 text-[12px] font-bold text-white">
            좋은 예
          </span>
          <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-3 py-1.5 text-[13px] font-bold text-white">
            거리 {shot.distance}
          </span>
        </div>

        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[18px] font-bold leading-snug text-[var(--foreground)]">{shot.title}</h2>
          <button
            type="button"
            onClick={() => (speaking ? stopVoice() : speak(shot))}
            aria-pressed={speaking}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold transition ${
              speaking ? "bg-[var(--accent)] text-white" : "bg-[var(--peach-bg)] text-[var(--active)]"
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
              <path d="M3 8v4h3l4 3.5v-11L6 8H3z" />
              <path
                d="M13 7a4 4 0 010 6M15.5 4.5a7.5 7.5 0 010 11"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            {speaking ? "그만 듣기" : "음성으로 듣기"}
          </button>
        </div>

        <ul className="space-y-2.5">
          {shot.checks.map((check) => (
            <li key={check} className="flex items-start gap-2.5 text-[16px] font-semibold leading-snug text-[var(--foreground-2)]">
              <span className="mt-0.5 shrink-0">
                <FigmaIcon name="icon-check-green" size={20} />
              </span>
              {check}
            </li>
          ))}
        </ul>

        <div className="flex items-start gap-2.5 border-t border-[#F2F4F6] pt-3.5 text-[14.5px] leading-snug text-[#4E5968]">
          <span
            aria-hidden="true"
            className="mt-[2px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FEECEC] text-[#D93025]"
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
              <path
                d="M3 3l6 6M9 3L3 9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span>{shot.avoid}</span>
        </div>
      </section>

      <section aria-label="세 장 모두 공통" className="rounded-2xl border border-[var(--line)] px-4 py-3.5">
        <h3 className="text-[14px] font-bold text-[var(--foreground)]">세 장 모두 이렇게</h3>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {COMMON_TIPS.map((tip) => (
            <li key={tip} className="rounded-full bg-[var(--fill)] px-3 py-1.5 text-[13px] font-semibold text-[var(--foreground-2)]">
              {tip}
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--muted)]">
          신고 화면에서 사진을 올리면 AI가 화질과 촬영 대상이 맞는지 바로 알려 드려요.
        </p>
      </section>

      <div className="flex gap-2">
        {index > 0 && (
          <button type="button" onClick={() => go(index - 1)} className="design-button full basis-1/3">
            이전
          </button>
        )}
        {isLast ? (
          <Link href={returnTo} className="design-button primary flex-1">
            사진 찍으러 가기
          </Link>
        ) : (
          <button type="button" onClick={() => go(index + 1)} className="design-button primary flex-1">
            다음: {SHOTS[index + 1].tab}
          </button>
        )}
      </div>
    </div>
  );
}

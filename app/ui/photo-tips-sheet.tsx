"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject } from "../lib/photo-check";
import { SUBJECT_LABEL } from "../lib/labels";
import { CheckMarkSvg } from "./agency-emblem";

interface ShotGuide {
  id: "CLOSE_UP" | "WHOLE_TREE" | "FIELD_OVERVIEW";
  tab: string;
  title: string;
  distance: string;
  sampleSrc: string;
  sampleAlt: string;
  checks: string[];
  avoid: string[];
}

const SHOTS: ShotGuide[] = [
  {
    id: "CLOSE_UP",
    tab: "피해 부위",
    title: "상처 난 열매를 가까이",
    distance: "30~40cm",
    sampleSrc: "/figma/ai-camera-sample.png",
    sampleAlt: "감귤 열매와 잎을 가까이 찍은 예시",
    checks: [
      "상처 난 열매 1~2개가 화면 가운데",
      "주변 잎 2~3장도 함께",
      "위에서 비스듬히(45도 정도)",
    ],
    avoid: ["30cm보다 가까이 대면 초점이 흐려져요", "손가락이나 그림자가 상처를 가리지 않게"],
  },
  {
    id: "WHOLE_TREE",
    tab: "나무 전체",
    title: "피해 입은 나무 한 그루 전체",
    distance: "1~2m",
    sampleSrc: "/figma/citrus-day5-rot.png",
    sampleAlt: "감귤나무 가지와 열매 여러 개가 보이는 예시",
    checks: [
      "나무 한 그루가 화면에 다 들어오게",
      "상처 난 열매가 여러 개 보이게",
      "바닥에 떨어진 열매도 함께",
    ],
    avoid: ["잎이 화면을 가리면 피해 열매가 안 보여요", "나무 꼭대기나 밑동이 잘리지 않게"],
  },
  {
    id: "FIELD_OVERVIEW",
    tab: "밭 전경",
    title: "밭이 어디인지 알 수 있게 넓게",
    distance: "2~3m 뒤로",
    sampleSrc: "/figma/citrus-day5-drop.png",
    sampleAlt: "감귤밭 고랑과 나무 여러 그루가 보이는 전경 예시",
    checks: [
      "나무 3그루 이상이 함께",
      "돌담·하우스 등 밭 경계가 보이게",
      "피해가 몰린 쪽을 향해서",
    ],
    avoid: ["하늘만 넓게 나오지 않게 조금 아래로", "한 그루만 크게 찍으면 밭 위치를 알기 어려워요"],
  },
];

const COMMON_TIPS: { label: string; icon: "sun" | "flash" | "hands" }[] = [
  { label: "밝은 자연광", icon: "sun" },
  { label: "플래시 끄기", icon: "flash" },
  { label: "두 손으로 고정", icon: "hands" },
];

function TipIcon({ icon }: { icon: "sun" | "flash" | "hands" }) {
  const common = {
    viewBox: "0 0 24 24",
    width: 22,
    height: 22,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (icon === "sun") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
    );
  }
  if (icon === "flash") {
    return (
      <svg {...common}>
        <path d="M13 3L6 13h5l-1 8 7-10h-5l1-8z" />
        <path d="M4 4l16 16" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="7.5" y="3" width="9" height="15" rx="2" />
      <path d="M5 11v5.5A4.5 4.5 0 0 0 9.5 21h5a4.5 4.5 0 0 0 4.5-4.5V11" />
    </svg>
  );
}

/**
 * 사진 화면·홈 화면에서 여는 촬영 방법 시트.
 * 페이지를 떠나지 않고 예시 사진과 촬영 요령만 아래에서 올려 보여 준다.
 * `allowSwitch`가 true면 피해 부위·나무 전체·밭 전경 탭을 시트 안에서 바로 오갈 수 있다.
 */
export function PhotoTipsSheet({
  open,
  subject,
  allowSwitch = false,
  onClose,
}: {
  open: boolean;
  subject: GuidedPhotoSubject;
  allowSwitch?: boolean;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<GuidedPhotoSubject>(subject);
  const activeSubject = allowSwitch ? selected : subject;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const shot = SHOTS.find((item) => item.id === activeSubject);

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-[#191f28]/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-tips-title"
        className="max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[24px] bg-white px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#e5e8eb]" aria-hidden="true" />
        <p className="text-[13px] font-semibold text-[var(--muted)]">{SUBJECT_LABEL[activeSubject]} 사진</p>
        <h2 id="photo-tips-title" className="mt-0.5 text-[21px] font-bold text-[var(--foreground)]">
          {shot?.title ?? "이렇게 찍어 주세요"}
        </h2>

        {allowSwitch && (
          <div
            role="tablist"
            aria-label="촬영 대상 선택"
            className="mt-3.5 grid grid-cols-3 gap-1 rounded-xl bg-[#F2F4F6] p-1"
          >
            {SHOTS.map((item) => {
              const isActive = item.id === activeSubject;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelected(item.id)}
                  className={`min-h-[34px] cursor-pointer rounded-lg px-2 text-[13px] font-bold transition ${
                    isActive
                      ? "bg-white text-[#191F28] shadow-[0_1px_3px_rgba(25,31,40,0.08)]"
                      : "text-[#6B7684] hover:text-[#191F28]"
                  }`}
                >
                  {item.tab}
                </button>
              );
            })}
          </div>
        )}

        {shot ? (
          <>
            <div className="relative mt-4 overflow-hidden rounded-2xl bg-[var(--fill)]">
              <img src={shot.sampleSrc} alt={shot.sampleAlt} className="aspect-[4/3] w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-[#191f28]/75 px-2.5 py-1 text-[12px] font-bold text-white">
                좋은 예
              </span>
              <span className="absolute bottom-3 left-3 rounded-full bg-white px-2.5 py-1 text-[12.5px] font-bold text-[var(--foreground)]">
                거리 {shot.distance}
              </span>
            </div>
            <ul className="mt-4 space-y-2.5">
              {shot.checks.map((check) => (
                <li key={check} className="flex items-start gap-2.5 text-[16px] text-[var(--foreground)]">
                  <span
                    aria-hidden="true"
                    className="mt-[3px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e8f7ee] text-[#1b7a3e]"
                  >
                    <CheckMarkSvg size={12} />
                  </span>
                  {check}
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-2xl bg-[#FFF5F5] px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[14px] font-bold text-[#D93025]">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M6 6l12 12" />
                </svg>
                이렇게 찍으면 안 돼요
              </p>
              <ul className="mt-2 space-y-1.5">
                {shot.avoid.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[14.5px] leading-snug text-[#4E5968]">
                    <span aria-hidden="true" className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-[#D93025]/60" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <p className="mt-3 text-[16px] text-[var(--foreground-2)]">{PHOTO_CHECK_GUIDE[activeSubject]}</p>
        )}

        <div className="mt-4">
          <p className="text-[13px] font-semibold text-[var(--muted)]">어떤 사진이든 공통으로</p>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {COMMON_TIPS.map((tip) => (
              <li
                key={tip.label}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-[#F7F8F9] px-2 py-3 text-center text-[13px] font-semibold text-[#333D4B]"
              >
                <span className="text-[#4E5968]">
                  <TipIcon icon={tip.icon} />
                </span>
                {tip.label}
              </li>
            ))}
          </ul>
        </div>

        <button type="button" onClick={onClose} className="design-button primary mt-5 w-full">
          알겠어요
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** 홈 상단 바에서 페이지 이동 없이 촬영 가이드를 바텀시트로 여는 버튼 */
export function AiCameraGuideButton() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-[#F2F4F6] px-2.5 text-[12px] font-semibold text-[#333D4B] transition hover:bg-[#E5E8EB]"
        title="피해 사진을 어떻게 찍어야 하는지 예시와 요령을 확인해요"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9.3a2.5 2.5 0 014.8.9c0 1.7-2.4 2.2-2.4 3.6" />
          <circle cx="12" cy="17" r="0.6" fill="currentColor" />
        </svg>
        어떻게 찍나요?
      </button>
      <PhotoTipsSheet open={open} subject="CLOSE_UP" allowSwitch onClose={close} />
    </>
  );
}

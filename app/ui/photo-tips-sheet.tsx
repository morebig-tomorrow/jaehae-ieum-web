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
  avoid: string;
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
    avoid: "너무 가까우면 초점이 흐려져요. 한 뼘 반 정도 떨어지세요.",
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
    avoid: "나뭇잎이 화면을 가리면 피해 열매가 안 보여요.",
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
    avoid: "하늘만 넓게 나오지 않게 휴대폰을 조금 아래로 향하세요.",
  },
];

const COMMON_TIPS = [
  "그늘이나 흐린 날 자연광에서",
  "플래시는 끄고",
  "두 손으로 잡고 흔들리지 않게",
];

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
            <div className="mt-3.5 flex items-start gap-2.5 border-t border-[#F2F4F6] pt-3.5 text-[14.5px] leading-snug text-[#4E5968]">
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
          </>
        ) : (
          <p className="mt-3 text-[16px] text-[var(--foreground-2)]">{PHOTO_CHECK_GUIDE[activeSubject]}</p>
        )}

        <p className="mt-4 text-[13px] text-[var(--muted)]">{COMMON_TIPS.join(" · ")}</p>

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
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3.5 6.8A1.8 1.8 0 0 1 5.3 5h1.5l1-1.5h4.4l1 1.5h1.5a1.8 1.8 0 0 1 1.8 1.8v7.4a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8V6.8Z" />
          <circle cx="10" cy="10.5" r="2.6" />
        </svg>
        촬영 가이드
      </button>
      <PhotoTipsSheet open={open} subject="CLOSE_UP" allowSwitch onClose={close} />
    </>
  );
}

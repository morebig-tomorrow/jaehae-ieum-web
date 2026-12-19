"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FigmaIcon } from "./figma-icon";
import { PhotoTipsSheet } from "./photo-tips-sheet";

export interface HomeBannerSlide {
  id: string;
  tone: "dark" | "neutral" | "blue";
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: string;
  href?: string;
  action?: "photo-guide";
}

const AUTO_SLIDE_MS = 4500;
const SWIPE_THRESHOLD_PX = 40;

/**
 * 신고자 홈 상단 자동 슬라이드 배너.
 * - 토스·카카오뱅크 홈 롤링 배너 패턴을 참고해 단색 표면 + 2줄 카피 + 우측 2D 아이콘 +
 *   우측 하단 숫자 인디케이터(1 / N)로 구성한다.
 * - 터치/포인터 스와이프와 4.5초 자동 슬라이드를 지원하며, 터치·호버·감소 모션 설정 시 일시 정지한다.
 */
export function FarmerHomeBannerCarousel({
  slides,
}: {
  slides: HomeBannerSlide[];
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const dragStartX = useRef<number | null>(null);
  const dragged = useRef(false);

  const count = slides.length;
  const activeIndex = count > 0 ? index % count : 0;

  const closeGuide = useCallback(() => setGuideOpen(false), []);

  useEffect(() => {
    if (count <= 1 || paused || guideOpen) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, guideOpen]);

  if (count === 0) return null;

  function goTo(next: number) {
    setIndex((next + count) % count);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragStartX.current = e.clientX;
    dragged.current = false;
    setPaused(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 8) {
      dragged.current = true;
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) {
      setPaused(false);
      return;
    }
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (delta <= -SWIPE_THRESHOLD_PX) {
      goTo(activeIndex + 1);
    } else if (delta >= SWIPE_THRESHOLD_PX) {
      goTo(activeIndex - 1);
    }
    setPaused(false);
  }

  function handlePointerCancel() {
    dragStartX.current = null;
    dragged.current = false;
    setPaused(false);
  }

  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="주요 안내 배너"
        className="relative overflow-hidden rounded-[18px] select-none touch-pan-y"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide) => {
            const surfaceClass =
              slide.tone === "dark"
                ? "bg-[#191F28] text-white"
                : slide.tone === "blue"
                  ? "bg-[#EEF3FB] text-[#191F28]"
                  : "bg-[#F2F4F6] text-[#191F28]";

            const eyebrowClass =
              slide.tone === "dark"
                ? "text-[#FF8A3D]"
                : slide.tone === "blue"
                  ? "text-[#256EF4]"
                  : "text-[#E14D00]";

            const subtitleClass =
              slide.tone === "dark" ? "text-[#B0B8C1]" : "text-[#6B7684]";

            const content = (
              <div
                className={`flex min-h-[104px] w-full items-center justify-between gap-4 px-5 py-4 pb-5 ${surfaceClass}`}
              >
                <div className="min-w-0 flex-1">
                  <p className={`text-[12px] font-bold tabular-nums ${eyebrowClass}`}>
                    {slide.eyebrow}
                  </p>
                  <p className="mt-1 truncate text-[16.5px] font-bold leading-snug tracking-[-0.02em]">
                    {slide.title}
                  </p>
                  <p className={`mt-1 truncate text-[12.5px] ${subtitleClass}`}>
                    {slide.subtitle}
                  </p>
                </div>
                <span className="shrink-0" aria-hidden="true">
                  <FigmaIcon name={slide.icon} size={46} />
                </span>
              </div>
            );

            return (
              <div key={slide.id} className="w-full shrink-0">
                {slide.action === "photo-guide" ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (dragged.current) return;
                      setGuideOpen(true);
                    }}
                    className="block w-full cursor-pointer text-left"
                  >
                    {content}
                  </button>
                ) : slide.href ? (
                  <Link
                    href={slide.href}
                    draggable={false}
                    onClick={(e) => {
                      if (dragged.current) e.preventDefault();
                    }}
                    className="block w-full"
                  >
                    {content}
                  </Link>
                ) : (
                  content
                )}
              </div>
            );
          })}
        </div>

        {/* 토스·카카오뱅크식 우측 하단 숫자 인디케이터 */}
        {count > 1 && (
          <button
            type="button"
            onClick={() => goTo(activeIndex + 1)}
            aria-label={`다음 배너 보기 (${activeIndex + 1} / ${count})`}
            className="absolute bottom-2.5 right-3 inline-flex h-[20px] cursor-pointer items-center rounded-full bg-[#191F28]/60 px-2 text-[11px] font-semibold tabular-nums text-white"
          >
            {activeIndex + 1} / {count}
          </button>
        )}
      </div>

      <PhotoTipsSheet
        open={guideOpen}
        subject="CLOSE_UP"
        allowSwitch
        onClose={closeGuide}
      />
    </>
  );
}

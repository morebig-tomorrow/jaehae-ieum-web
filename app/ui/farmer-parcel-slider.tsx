"use client";

import { useRef, useState } from "react";
import { formatArea, toPyeong } from "../lib/format";
import type { Farmland } from "../lib/types";
import { FigmaIcon } from "./figma-icon";

export function FarmerParcelSlider({ parcels }: { parcels: Farmland[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);

  if (parcels.length === 0) return null;

  const total = parcels.length;
  const multiple = total > 1;

  function goTo(index: number) {
    setActiveIndex(Math.max(0, Math.min(total - 1, index)));
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!multiple) return;
    startXRef.current = event.clientX;
    startYRef.current = event.clientY;
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!multiple || startXRef.current === null || startYRef.current === null) return;
    const dx = event.clientX - startXRef.current;
    const dy = event.clientY - startYRef.current;
    startXRef.current = null;
    startYRef.current = null;

    if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0 && activeIndex < total - 1) {
      goTo(activeIndex + 1);
    } else if (dx > 0 && activeIndex > 0) {
      goTo(activeIndex - 1);
    }
  }

  function handlePointerCancel() {
    startXRef.current = null;
    startYRef.current = null;
  }

  return (
    <div className="space-y-3">
      {/* overflow-hidden + translateX: OS 스크롤바가 절대 생기지 않고 1장씩 깔끔하게 전환 */}
      <div
        className="overflow-hidden touch-pan-y select-none"
        role="region"
        aria-roledescription="carousel"
        aria-label="내 등록 농지 카드"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {parcels.map((parcel) => {
            const pyeong = toPyeong(parcel.cultivationAreaM2);
            const regionText = parcel.region ? `서귀포시 ${parcel.region}` : "제주특별자치도";
            return (
              <div key={parcel.id} className="w-full shrink-0 px-0.5 py-1">
                <article className="flex flex-col gap-3.5 rounded-[18px] border border-[#E5E8EB] bg-[#F7F8F9] p-5">
                  {/* 좌상단: 지도 핀 아이콘 + 지역명 */}
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#4E5968]">
                    <FigmaIcon name="icon-pin-dark" size={16} />
                    <span>{regionText}</span>
                  </div>

                  {/* 농지명 + 주소 */}
                  <div className="space-y-1">
                    <strong className="block truncate text-[19px] font-bold tracking-[-0.02em] text-[#191F28]">
                      {parcel.name}
                    </strong>
                    <p className="truncate text-[12.5px] text-[#6B7684]">{parcel.address}</p>
                  </div>

                  {/* 작물 · 경작면적 요약 */}
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-white px-3.5 py-3">
                    <div className="min-w-0">
                      <span className="block text-[11px] font-medium text-[#6B7684]">재배 작물</span>
                      <strong className="mt-0.5 block truncate text-[14px] font-bold text-[#191F28]">
                        {parcel.cropType}
                      </strong>
                    </div>
                    <div className="min-w-0 border-l border-[#E5E8EB] pl-3">
                      <span className="block text-[11px] font-medium text-[#6B7684]">경작 면적</span>
                      <strong className="mt-0.5 block truncate text-[14px] font-bold text-[#191F28]">
                        {formatArea(parcel.cultivationAreaM2)}
                        {pyeong != null ? ` (${pyeong.toLocaleString("ko-KR")}평)` : ""}
                      </strong>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>

      {/* 깔끔한 중앙 도트 인디케이터만 표시 */}
      {multiple && (
        <div
          className="flex items-center justify-center gap-1.5"
          role="tablist"
          aria-label="등록 농지 선택"
        >
          {parcels.map((parcel, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={parcel.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${parcel.name} 보기`}
                onClick={() => goTo(idx)}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  active ? "w-5 bg-[var(--accent)]" : "w-1.5 bg-[#D1D6DB]"
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

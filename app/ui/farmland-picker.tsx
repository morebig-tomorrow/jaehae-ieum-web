"use client";
/* eslint-disable @next/next/no-img-element */

import { formatArea, toPyeong } from "../lib/format";
import type { Farmland, FarmlandDirectory } from "../lib/types";
import { FigmaIcon } from "./figma-icon";

type FarmlandPickerProps = {
  directory: FarmlandDirectory | null;
  selectedId?: string;
  disabled: boolean;
  onSelect: (parcel: Farmland) => void;
};

/**
 * 등록된 농지·시설 고르기.
 * 한 번 누르면 주소, 품목, 면적이 채워져 고령 농민의 입력 부담을 줄인다.
 */
export function FarmlandPicker({ directory, selectedId, disabled, onSelect }: FarmlandPickerProps) {
  if (!directory?.parcels.length) {
    return (
      <p className="rounded-2xl bg-[var(--fill)] px-4 py-3.5 text-[14px] text-[var(--muted)]">
        {directory ? "등록된 농지·시설이 없어요." : "등록된 농지·시설을 불러오지 못했어요."} 아래에서 직접
        입력해 주세요.
      </p>
    );
  }

  return (
    <ul className="space-y-2.5" role="radiogroup" aria-label="피해가 생긴 곳">
      {directory.parcels.map((parcel) => {
        const selected = selectedId === parcel.id;
        const pyeong = toPyeong(parcel.cultivationAreaM2);
        const isCitrus = parcel.cropType.includes("감귤");
        return (
          <li key={parcel.id}>
            <button
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onSelect(parcel)}
              className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition disabled:opacity-60 ${
                selected
                  ? "border-[var(--accent)] bg-[var(--peach-bg)] shadow-[0_0_0_1px_var(--accent)]"
                  : "border-[var(--line)] bg-white hover:bg-[var(--fill)]"
              }`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--fill)]">
                {isCitrus ? (
                  <img src="/figma/2d-citrus.svg" alt="" width={34} height={34} />
                ) : (
                  <FigmaIcon name="icon-pin-dark" size={22} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-[17px] font-bold text-[var(--foreground)]">
                  {parcel.name}
                </strong>
                <span className="mt-0.5 block truncate text-[13.5px] text-[var(--foreground-2)]">
                  {parcel.cropType} · {formatArea(parcel.cultivationAreaM2)}
                  {pyeong != null ? ` (약 ${pyeong.toLocaleString("ko-KR")}평)` : ""}
                </span>
                <span className="mt-0.5 block truncate text-[12.5px] text-[var(--subtle)]">
                  {parcel.address}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${
                  selected ? "border-[var(--accent)]" : "border-[#c9cfd6]"
                }`}
              >
                {selected && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

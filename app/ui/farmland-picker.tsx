"use client";

import { useRef } from "react";

import { formatArea } from "../lib/format";
import type { Farmland, FarmlandDirectory } from "../lib/types";

type FarmlandPickerProps = {
  directory: FarmlandDirectory | null;
  disabled: boolean;
  onSelect: (parcel: Farmland) => void;
};

export function FarmlandPicker({ directory, disabled, onSelect }: FarmlandPickerProps) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const toggle = useRef<HTMLElement>(null);

  if (!directory?.parcels.length) {
    return (
      <p className="support-text">
        {directory ? "불러올 농지가 없습니다." : "농지 목록을 불러오지 못했습니다."} 아래에 직접 입력할 수 있어요.
      </p>
    );
  }

  return (
    <details ref={disclosure} className="rounded-2xl border border-[var(--line)] p-4">
      <summary ref={toggle} className="cursor-pointer py-2 text-lg font-bold">내 농지 불러오기</summary>
      <p className="support-text mb-3">
        {directory.source === "demo" ? "가상 농지입니다. 시연할 밭을 골라 주세요." : "피해가 발생한 밭을 골라 주세요."}
      </p>
      <ul className="space-y-2">
        {directory.parcels.map((parcel) => (
          <li key={parcel.id}>
            <button
              type="button"
              disabled={disabled}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--fill)] p-3 text-left focus-visible:outline disabled:opacity-60"
              onClick={() => {
                onSelect(parcel);
                if (disclosure.current) disclosure.current.open = false;
                toggle.current?.focus();
              }}
            >
              <strong className="block text-lg">{parcel.name}</strong>
              <small className="support-text block">{parcel.address}</small>
              <small className="support-text block">{parcel.cropType} · {formatArea(parcel.cultivationAreaM2)}</small>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

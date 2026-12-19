"use client";

import { formatArea, toPyeong } from "../lib/format";
import type { Farmland, FarmlandDirectory } from "../lib/types";

type FarmlandPickerProps = {
  directory: FarmlandDirectory | null;
  selectedId?: string;
  disabled: boolean;
  onSelect: (parcel: Farmland) => void;
};

/**
 * 내 농지 선택 카드.
 * 1탭으로 주소·권역·작물·경작 면적을 채워 고령 농민의 타이핑 부담을 줄인다.
 */
export function FarmlandPicker({ directory, selectedId, disabled, onSelect }: FarmlandPickerProps) {
  if (!directory?.parcels.length) {
    return (
      <p className="support-text">
        {directory ? "불러올 농지가 없습니다." : "농지 목록을 불러오지 못했습니다."} 아래에 직접 입력할 수 있어요.
      </p>
    );
  }

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-[15px] font-bold text-[var(--foreground)]">내 밭 선택</h2>
        <p className="mt-0.5 text-[13px] text-[var(--muted)]">
          {directory.source === "demo"
            ? "밭을 한 번 누르면 주소·작물·면적이 자동으로 채워져요. (시연용 가상 농지)"
            : "공공 마이데이터로 불러온 내 밭을 선택하면 정보가 자동으로 채워져요."}
        </p>
      </div>
      <ul className="space-y-2.5">
        {directory.parcels.map((parcel) => {
          const selected = selectedId === parcel.id;
          const pyeong = toPyeong(parcel.cultivationAreaM2);
          return (
            <li key={parcel.id}>
              <button
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                className={`w-full min-h-[72px] rounded-xl border p-3.5 text-left transition cursor-pointer disabled:opacity-60 ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--step-active)]"
                    : "border-[var(--line)] bg-[var(--fill)]"
                }`}
                onClick={() => onSelect(parcel)}
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-lg text-[var(--foreground)]">{parcel.name}</strong>
                  {selected && (
                    <span className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-[var(--accent-text)]">
                      선택됨
                    </span>
                  )}
                </div>
                <small className="mt-0.5 block text-sm text-[var(--muted)]">{parcel.address}</small>
                <small className="mt-0.5 block text-sm font-medium text-[var(--foreground)]">
                  {parcel.cropType} · {formatArea(parcel.cultivationAreaM2)}
                  {pyeong != null ? ` (약 ${pyeong.toLocaleString("ko-KR")}평)` : ""}
                </small>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

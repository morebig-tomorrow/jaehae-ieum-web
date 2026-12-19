"use client";

import { useState } from "react";
import { formatDateTime, shiftLocalDate, toKstIso } from "../lib/format";
import { inputClass } from "./parts";

/**
 * 날짜/시간 입력 단순화.
 * 기본값(오늘)을 자동 적용하고 '오늘 / 어제 / 날짜 바꾸기' 버튼으로 고령자 조작 부담을 줄인다.
 */
export function ObservedDateField({
  label,
  defaultValue,
  referenceNow,
}: {
  label: string;
  defaultValue: string;
  referenceNow: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [showPicker, setShowPicker] = useState(false);

  const todayDate = referenceNow.slice(0, 10);
  const yesterdayValue = shiftLocalDate(referenceNow, -1);
  const yesterdayDate = yesterdayValue.slice(0, 10);
  const currentDate = value.slice(0, 10);

  const isToday = currentDate === todayDate;
  const isYesterday = currentDate === yesterdayDate;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-base font-bold text-[var(--foreground)]">{label}</span>
        <span className="text-sm font-semibold text-[var(--active)]">
          {formatDateTime(toKstIso(value))}
        </span>
      </div>

      <input type="hidden" name="observedAt" value={value} />

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          aria-pressed={isToday && !showPicker}
          onClick={() => {
            setValue(referenceNow);
            setShowPicker(false);
          }}
          className={`min-h-[46px] rounded-xl border px-3 text-sm font-bold cursor-pointer ${
            isToday && !showPicker
              ? "border-[var(--accent)] bg-[var(--step-active)] text-[var(--active)]"
              : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)]"
          }`}
        >
          오늘
        </button>
        <button
          type="button"
          aria-pressed={isYesterday && !showPicker}
          onClick={() => {
            setValue(yesterdayValue);
            setShowPicker(false);
          }}
          className={`min-h-[46px] rounded-xl border px-3 text-sm font-bold cursor-pointer ${
            isYesterday && !showPicker
              ? "border-[var(--accent)] bg-[var(--step-active)] text-[var(--active)]"
              : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)]"
          }`}
        >
          어제
        </button>
        <button
          type="button"
          aria-expanded={showPicker}
          onClick={() => setShowPicker((open) => !open)}
          className={`min-h-[46px] rounded-xl border px-3 text-sm font-bold cursor-pointer ${
            showPicker || (!isToday && !isYesterday)
              ? "border-[var(--accent)] bg-[var(--step-active)] text-[var(--active)]"
              : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)]"
          }`}
        >
          직접 선택
        </button>
      </div>

      {showPicker && (
        <input
          type="datetime-local"
          aria-label={label}
          value={value}
          onChange={(event) => {
            if (event.target.value) setValue(event.target.value);
          }}
          className={inputClass}
        />
      )}
    </div>
  );
}

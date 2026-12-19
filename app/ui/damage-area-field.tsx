"use client";

import { useState } from "react";
import { M2_PER_PYEONG, formatArea, toPyeong } from "../lib/format";
import { inputClass } from "./parts";

const AREA_PRESETS = [
  { label: "조금", ratio: 0.1 },
  { label: "3분의 1", ratio: 0.3 },
  { label: "절반", ratio: 0.5 },
  { label: "대부분", ratio: 0.8 },
] as const;

function parsePositive(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function ratioToM2(cultivationAreaM2: number, ratio: number) {
  const exact = cultivationAreaM2 * ratio;
  const rounded = exact >= 100 ? Math.round(exact / 10) * 10 : Math.round(exact);
  return Math.min(cultivationAreaM2, Math.max(1, rounded));
}

/**
 * 고령 농민용 추정 피해 면적 입력.
 * 평/㎡ 전환과 경작 면적 기준 비율 빠른 선택을 제공하되, 폼에는 항상 ㎡(미입력 시 빈 문자열)를 제출한다.
 */
export function DamageAreaField({
  name,
  label,
  cultivationAreaM2,
  defaultValue = "",
  hintText,
}: {
  name: string;
  label: string;
  cultivationAreaM2?: number | null;
  defaultValue?: string;
  hintText?: string;
}) {
  const [unit, setUnit] = useState<"m2" | "pyeong">("m2");
  const [m2Text, setM2Text] = useState(defaultValue);
  const [pyeongText, setPyeongText] = useState(() => {
    const initial = parsePositive(defaultValue);
    const pyeong = toPyeong(initial);
    return pyeong == null ? "" : String(pyeong);
  });

  const m2Number = parsePositive(m2Text);
  const pyeongNumber = toPyeong(m2Number);
  const exceedsCultivation =
    cultivationAreaM2 != null && cultivationAreaM2 > 0 && m2Number != null && m2Number > cultivationAreaM2;

  function applyM2(nextM2: string) {
    setM2Text(nextM2);
    const parsed = parsePositive(nextM2);
    const pyeong = toPyeong(parsed);
    setPyeongText(pyeong == null ? "" : String(pyeong));
  }

  function handleDisplayChange(raw: string) {
    if (unit === "m2") {
      applyM2(raw);
      return;
    }
    setPyeongText(raw);
    const parsed = parsePositive(raw);
    if (parsed == null) {
      setM2Text("");
    } else {
      setM2Text(String(Math.round(parsed * M2_PER_PYEONG)));
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`area-input-${name}`} className="text-base font-bold text-[var(--foreground)]">
          {label}
          <span className="ml-2 text-xs font-normal text-[var(--muted)]">신고자 추정</span>
        </label>
        <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--fill)] p-0.5" role="group" aria-label="면적 단위 선택">
          <button
            type="button"
            aria-pressed={unit === "m2"}
            onClick={() => setUnit("m2")}
            className={`min-h-[36px] rounded-lg px-3 text-sm font-bold cursor-pointer ${
              unit === "m2" ? "bg-[var(--surface)] text-[var(--active)] shadow-xs" : "text-[var(--muted)]"
            }`}
          >
            ㎡
          </button>
          <button
            type="button"
            aria-pressed={unit === "pyeong"}
            onClick={() => setUnit("pyeong")}
            className={`min-h-[36px] rounded-lg px-3 text-sm font-bold cursor-pointer ${
              unit === "pyeong" ? "bg-[var(--surface)] text-[var(--active)] shadow-xs" : "text-[var(--muted)]"
            }`}
          >
            평
          </button>
        </div>
      </div>

      {cultivationAreaM2 != null && cultivationAreaM2 > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-[var(--muted)]">
            내 밭({formatArea(cultivationAreaM2)}, 약 {toPyeong(cultivationAreaM2)?.toLocaleString("ko-KR")}평)에서 대략 얼마나 상했나요?
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {AREA_PRESETS.map((preset) => {
              const targetM2 = ratioToM2(cultivationAreaM2, preset.ratio);
              const targetPyeong = toPyeong(targetM2);
              const active = m2Number === targetM2;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyM2(String(targetM2))}
                  aria-pressed={active}
                  className={`min-h-[52px] rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--step-active)] text-[var(--active)]"
                      : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)]"
                  }`}
                >
                  <span className="block text-sm font-bold">{preset.label} ({Math.round(preset.ratio * 100)}%)</span>
                  <span className="block text-xs text-[var(--muted)]">
                    {unit === "pyeong" && targetPyeong != null
                      ? `약 ${targetPyeong.toLocaleString("ko-KR")}평`
                      : `${targetM2.toLocaleString("ko-KR")}㎡`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 백엔드 계약: 항상 제곱미터(㎡) 또는 미입력(빈 문자열)으로 전송 */}
      <input type="hidden" name={name} value={m2Text} />

      <div className="relative flex items-center gap-2">
        <input
          id={`area-input-${name}`}
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          value={unit === "m2" ? m2Text : pyeongText}
          onChange={(event) => handleDisplayChange(event.target.value)}
          placeholder={unit === "m2" ? "예: 1000" : "예: 300"}
          className={`${inputClass} pr-14`}
        />
        <span className="pointer-events-none absolute right-4 text-sm font-bold text-[var(--muted)]">
          {unit === "m2" ? "㎡" : "평"}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span>
          {m2Number != null && m2Number > 0
            ? unit === "m2"
              ? `약 ${pyeongNumber?.toLocaleString("ko-KR") ?? 0}평으로 기록돼요`
              : `약 ${m2Number.toLocaleString("ko-KR")}㎡로 기록돼요`
            : "모르면 비워 두어도 신고할 수 있어요."}
        </span>
        {m2Text !== "" && (
          <button
            type="button"
            onClick={() => applyM2("")}
            className="underline cursor-pointer"
          >
            입력 지우기
          </button>
        )}
      </div>

      {cultivationAreaM2 != null && cultivationAreaM2 > 0 && m2Number != null && m2Number > 0 && (
        <div className="damage-meter" aria-live="polite">
          <div className="damage-meter-head">
            <span className="damage-meter-label">
              전체 {formatArea(cultivationAreaM2)} 대비 추정 피해
            </span>
            <span className="damage-meter-value">
              약 {Math.min(100, Math.round((m2Number / cultivationAreaM2) * 100))}% (
              {m2Number.toLocaleString("ko-KR")}㎡)
            </span>
          </div>
          <div className="damage-meter-track">
            <div
              className="damage-meter-fill"
              style={{
                width: `${Math.min(100, Math.max(4, Math.round((m2Number / cultivationAreaM2) * 100)))}%`,
              }}
            />
          </div>
        </div>
      )}

      {exceedsCultivation && (
        <p className="text-xs font-medium text-red-700" role="alert">
          경작 면적({formatArea(cultivationAreaM2)})을 넘지 않게 입력해 주세요.
        </p>
      )}
      {hintText && <p className="text-xs text-[var(--muted)]">{hintText}</p>}
    </div>
  );
}

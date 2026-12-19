"use client";

import { SYMPTOM_OPTIONS } from "../lib/labels";
import { inputClass } from "./parts";

/**
 * 증상 선택. 선택지에 없는 증상은 쉼표로 나눠 직접 적는다.
 * selected/onToggle을 넘기면 음성 입력 자동 체크와 연동되는 제어 모드로 동작한다.
 */
export function SymptomFields({
  options = SYMPTOM_OPTIONS,
  checked,
  selected,
  onToggle,
  other,
  autoDetected,
}: {
  options?: readonly string[];
  checked?: string[];
  selected?: string[];
  onToggle?: (symptom: string) => void;
  other?: string;
  autoDetected?: string[];
}) {
  const isControlled = selected !== undefined && onToggle !== undefined;

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-base font-bold text-[var(--foreground)]">
        피해 증상 선택
        <span className="ml-2 text-xs font-normal text-[var(--muted)]">여러 개 고를 수 있어요</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((symptom) => {
          const isChecked = isControlled ? selected.includes(symptom) : Boolean(checked?.includes(symptom));
          return (
            <label
              key={symptom}
              className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-base font-medium transition ${
                isChecked
                  ? "border-[var(--accent)] bg-[var(--step-active)] text-[var(--active)] font-bold"
                  : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)]"
              }`}
            >
              {isControlled ? (
                <input
                  type="checkbox"
                  name="symptoms"
                  value={symptom}
                  checked={isChecked}
                  onChange={() => onToggle(symptom)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              ) : (
                <input
                  type="checkbox"
                  name="symptoms"
                  value={symptom}
                  defaultChecked={isChecked}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              )}
              {symptom}
            </label>
          );
        })}
      </div>
      {autoDetected && autoDetected.length > 0 && (
        <p className="text-xs text-[var(--active)]" role="status">
          말씀하신 내용에서 {autoDetected.join(", ")}을(를) 선택해 두었어요. 눌러서 바꿀 수 있어요.
        </p>
      )}
      <input
        name="otherSymptoms"
        defaultValue={other}
        placeholder="다른 증상이 있으면 적어 주세요 (쉼표로 구분)"
        className={inputClass}
      />
    </fieldset>
  );
}

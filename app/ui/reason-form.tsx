"use client";

import { useActionState, useState } from "react";

import type { FormState } from "../lib/types";
import { SubmitButton } from "./buttons";
import { FigmaIcon } from "./figma-icon";
import { Notice } from "./parts";

const PRESETS = [
  "밭에 안전하게 들어가기 어려워요",
  "날씨 때문에 지금은 찍기 어려워요",
  "휴대전화로 사진을 더 찍기 어려워요",
] as const;

/**
 * 추가 촬영이 어려운 사유 (Figma 88:463).
 * 자주 쓰는 사유를 고르거나 직접 적으면 같은 신고에 저장하고 내용 확인으로 넘어간다.
 */
export function ReasonForm({
  action,
  saved,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  saved: string | null;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const initial = state?.values?.reason ?? saved ?? PRESETS[0];
  const [choice, setChoice] = useState<string>(
    PRESETS.includes(initial as (typeof PRESETS)[number]) ? initial : "custom",
  );

  return (
    <form action={formAction} className="reason-form">
      <fieldset className="space-y-2">
        <legend className="reason-label">보완이 어려운 이유</legend>
        {PRESETS.map((preset) => (
          <label key={preset} className="reason-option">
            <input
              type="radio"
              name="reason"
              value={preset}
              checked={choice === preset}
              onChange={() => setChoice(preset)}
            />
            <span>{preset}</span>
          </label>
        ))}
        <label className="reason-option">
          <input
            type="radio"
            name="reason"
            value="custom"
            checked={choice === "custom"}
            onChange={() => setChoice("custom")}
          />
          <span>직접 적을게요</span>
        </label>
        {choice === "custom" && (
          <textarea
            name="customReason"
            rows={2}
            required
            maxLength={1000}
            defaultValue={PRESETS.includes(initial as (typeof PRESETS)[number]) ? "" : initial}
            placeholder="예: 과수원 출입이 통제되어 전경을 찍을 수 없어요"
            className="reason-input"
          />
        )}
      </fieldset>

      <div className="review-card">
        <div className="review-card-title text-[var(--success-text)]">
          <FigmaIcon name="2d-report" size={26} />
          신고는 계속할 수 있어요
        </div>
        <p className="review-card-body">안전이 확보되면 같은 신고에서 추가 사진을 남겨주세요.</p>
      </div>

      {state?.error && <Notice tone="red">{state.error}</Notice>}

      <div className="screen-actions">
        <SubmitButton label="신고 내용 확인하기" pendingLabel="사유를 저장하는 중입니다" />
      </div>
    </form>
  );
}

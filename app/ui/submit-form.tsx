"use client";

import { useActionState } from "react";

import type { FormState } from "../lib/types";
import { SubmitButton } from "./buttons";
import { Field, Notice, inputClass } from "./parts";

/** 최초 신고 확정. 사진을 더 찍을 수 없으면 사유를 적고 그대로 제출한다. */
export function SubmitForm({
  action,
  requireReason,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  requireReason: boolean;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const reasonField = (
    <Field label="추가 촬영이 어려운 사유" hint={requireReason ? "사진이 없어 꼭 적어야 합니다" : "필요할 때만"}>
      <textarea
        name="supplementUnavailableReason"
        rows={2}
        required={requireReason}
        defaultValue={state?.values?.supplementUnavailableReason}
        placeholder="예: 과수원 출입이 통제되어 전경을 찍을 수 없음"
        className={inputClass}
      />
    </Field>
  );
  return (
    <form action={formAction} className="space-y-3">
      {requireReason ? reasonField : (
        <details className="history-details">
          <summary>추가 촬영이 어렵다면 사유를 남겨주세요.</summary>
          <div className="mt-2">{reasonField}</div>
        </details>
      )}
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton label="시연 신고 제출하기" pendingLabel="제출하는 중입니다" />
    </form>
  );
}

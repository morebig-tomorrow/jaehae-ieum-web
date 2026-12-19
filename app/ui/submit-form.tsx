"use client";

import { useActionState } from "react";

import type { FormState } from "../lib/types";
import { SubmitButton } from "./buttons";
import { Field, Notice, inputClass } from "./parts";

/** 최초 신고 확정. 사진을 더 찍을 수 없으면 사유를 적고 그대로 제출한다. */
export function SubmitForm({
  action,
  requireReason,
  savedReason,
  askOptionalReason = true,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  requireReason: boolean;
  /** 보완할 수 없는 이유 화면에서 이미 저장한 사유. 있으면 다시 묻지 않는다. */
  savedReason?: string | null;
  /** 사진이 있을 때도 사유 입력란을 펼쳐 보일지. 사유 화면이 따로 있으면 끈다. */
  askOptionalReason?: boolean;
}) {
  const [state, formAction] = useActionState(action, undefined);
  if (savedReason) {
    return (
      <form action={formAction} className="space-y-3">
        <input type="hidden" name="supplementUnavailableReason" value={savedReason} />
        {state?.error && <Notice tone="red">{state.error}</Notice>}
        <SubmitButton label="피해 신고 제출하기" pendingLabel="제출하는 중입니다" />
      </form>
    );
  }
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
      {requireReason ? reasonField : askOptionalReason && (
        <details className="history-details">
          <summary>추가 촬영이 어렵다면 사유를 남겨주세요.</summary>
          <div className="mt-2">{reasonField}</div>
        </details>
      )}
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton label="피해 신고 제출하기" pendingLabel="제출하는 중입니다" />
    </form>
  );
}

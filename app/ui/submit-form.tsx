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
  return (
    <form action={formAction} className="space-y-3">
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
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton label="최초 신고 제출" pendingLabel="제출하는 중입니다" />
      <p className="text-xs text-stone-500">제출하면 신고 원본은 바뀌지 않습니다. 이후 피해는 추가 기록으로 남깁니다.</p>
    </form>
  );
}

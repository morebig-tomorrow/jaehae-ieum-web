"use client";

import { useActionState } from "react";

import type { FormState } from "../lib/types";
import { SubmitButton } from "./buttons";
import { Notice } from "./parts";
import { PhotoSlots } from "./photo-slots";

/** 제출 전 사진 보강. 올리면 AI가 다시 검토한다. */
export function EvidenceForm({
  action,
  idempotencyKey,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  idempotencyKey: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <PhotoSlots defaults={["FIELD_OVERVIEW", "WHOLE_TREE"]} />
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton label="사진 추가하고 다시 검토" pendingLabel="사진을 올리고 AI가 다시 검토하는 중입니다" variant="secondary" />
    </form>
  );
}

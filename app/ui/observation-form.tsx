"use client";

import { useActionState } from "react";

import type { FormState } from "../lib/types";
import { SubmitButton } from "./buttons";
import { Field, Notice, inputClass } from "./parts";
import { PhotoSlots } from "./photo-slots";
import { SymptomFields } from "./symptom-fields";

/** 추가 피해 기록. 재해와 농지 정보는 기존 신고에서 가져오므로 날짜, 사진, 증상, 추정 면적만 받는다. */
export function ObservationForm({
  action,
  idempotencyKey,
  defaultObservedAt,
  initialArea,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  idempotencyKey: string;
  defaultObservedAt: string;
  initialArea?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const v = state?.values ?? {};
  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <Field label="확인한 날">
        <input name="observedAt" type="datetime-local" required defaultValue={v.observedAt ?? defaultObservedAt} className={inputClass} />
      </Field>
      <SymptomFields checked={(v.symptoms ?? "").split(",")} other={v.otherSymptoms} />
      <Field label="내가 추정한 전체 피해 면적" hint="㎡">
        <input name="estimatedDamageAreaM2" type="number" min={0} step="any" inputMode="decimal" defaultValue={v.estimatedDamageAreaM2} className={inputClass} />
      </Field>
      <PhotoSlots defaults={["CLOSE_UP", "FIELD_OVERVIEW", "DAMAGE_ZONE"]} />
      {initialArea && <p className="support-text">처음 신고한 {initialArea}는 기존 기록에 남아요.</p>}
      <Field label="설명" hint="선택">
        <textarea name="description" rows={2} defaultValue={v.description} placeholder="사진에 담기지 않은 변화" className={inputClass} />
      </Field>
      {state?.error && <Notice tone="red">{state.error} 사진은 다시 골라 주세요.</Notice>}
      <SubmitButton label="추가 기록 저장하기" pendingLabel="사진을 올리고 AI가 이전 기록과 비교하는 중입니다" />
    </form>
  );
}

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
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  idempotencyKey: string;
  defaultObservedAt: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const v = state?.values ?? {};
  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <Field label="피해를 본 날짜">
        <input name="observedAt" type="datetime-local" required defaultValue={v.observedAt ?? defaultObservedAt} className={inputClass} />
      </Field>
      <SymptomFields checked={(v.symptoms ?? "").split(",")} other={v.otherSymptoms} />
      <Field label="지금 피해 면적" hint="㎡, 추정">
        <input name="estimatedDamageAreaM2" type="number" min={0} step="any" inputMode="decimal" defaultValue={v.estimatedDamageAreaM2} className={inputClass} />
      </Field>
      <p className="-mt-3 text-xs text-stone-500">처음 신고한 면적은 바뀌지 않고, 이 값은 따로 기록됩니다.</p>
      <Field label="설명">
        <textarea name="description" rows={3} defaultValue={v.description} placeholder="예: 상처 난 과실이 변색되고 일부가 떨어졌습니다" className={inputClass} />
      </Field>
      <div>
        <p className="text-sm font-medium text-stone-800">사진</p>
        <p className="mt-1 text-xs text-stone-500">처음 찍은 곳과 같은 대상을 찍으면 AI가 변화를 비교할 수 있습니다.</p>
        <div className="mt-2">
          <PhotoSlots defaults={["CLOSE_UP", "FIELD_OVERVIEW", "DAMAGE_ZONE"]} />
        </div>
      </div>
      {state?.error && <Notice tone="red">{state.error} 사진은 다시 골라 주세요.</Notice>}
      <SubmitButton label="추가 피해 기록하기" pendingLabel="사진을 올리고 AI가 이전 기록과 비교하는 중입니다" />
    </form>
  );
}

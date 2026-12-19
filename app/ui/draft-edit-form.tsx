"use client";

import { useActionState } from "react";

import { getDisasterFormConfig } from "../lib/disaster-forms";
import { toLocalInput } from "../lib/format";
import { REGION_OPTIONS } from "../lib/labels";
import type { FormState, Observation, Report } from "../lib/types";
import { SubmitButton } from "./buttons";
import { Field, Notice, inputClass } from "./parts";
import { SymptomFields } from "./symptom-fields";

/** 제출 전 신고 내용 수정. 제출한 뒤에는 원본을 바꿀 수 없다. */
export function DraftEditForm({
  action,
  report,
  initial,
  disasterType,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  report: Report;
  initial: Observation;
  disasterType?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const v = state?.values;
  const symptomOptions = getDisasterFormConfig(disasterType).symptoms;
  const symptoms = v ? (v.symptoms ?? "").split(",") : initial.symptoms;
  const other = v
    ? v.otherSymptoms
    : initial.symptoms.filter((s) => !symptomOptions.includes(s)).join(", ");
  return (
    <form action={formAction} className="space-y-4">
      <Field label="농지 위치">
        <input name="location" defaultValue={v?.location ?? report.location ?? ""} className={inputClass} />
      </Field>
      <Field label="권역(읍면동)">
        <input name="region" list="edit-regions" defaultValue={v?.region ?? report.region ?? ""} className={inputClass} />
        <datalist id="edit-regions">
          {REGION_OPTIONS.map((region) => (
            <option key={region} value={region} />
          ))}
        </datalist>
      </Field>
      <Field label="작물">
        <input name="cropType" defaultValue={v?.cropType ?? report.cropType ?? ""} className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="경작 면적" hint="㎡">
          <input name="cultivationAreaM2" type="number" min={0} step="any" inputMode="decimal" defaultValue={v?.cultivationAreaM2 ?? report.cultivationAreaM2 ?? ""} className={inputClass} />
        </Field>
        <Field label="피해 면적" hint="㎡, 추정">
          <input name="initialDamageAreaM2" type="number" min={0} step="any" inputMode="decimal" defaultValue={v?.initialDamageAreaM2 ?? report.initialDamageAreaM2 ?? ""} className={inputClass} />
        </Field>
      </div>
      <Field label="피해를 본 날짜">
        <input name="observedAt" type="datetime-local" defaultValue={v?.observedAt ?? (initial.observedAt ? toLocalInput(initial.observedAt) : "")} className={inputClass} />
      </Field>
      <SymptomFields options={symptomOptions} checked={symptoms} other={other} />
      <Field label="설명">
        <textarea name="description" rows={3} defaultValue={v?.description ?? initial.description ?? ""} className={inputClass} />
      </Field>
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton label="신고 내용 확인하기" pendingLabel="저장하는 중입니다" variant="secondary" />
    </form>
  );
}

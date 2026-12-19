"use client";

import { useActionState } from "react";

import { getDisasterFormConfig } from "../lib/disaster-forms";
import { toLocalInput } from "../lib/format";
import { REGION_OPTIONS } from "../lib/labels";
import type { FormState, Observation, Report } from "../lib/types";
import { FormAiProgress } from "./ai-progress-overlay";
import { SubmitButton } from "./buttons";
import { DamageItemFields } from "./damage-item-fields";
import { Field, Notice, inputClass } from "./parts";
import { SymptomFields } from "./symptom-fields";

/** 제출 전 신고 내용 수정. 제출한 뒤에는 원본을 바꿀 수 없다. */
export type DraftEditSection = "basic" | "damage" | "item";

export function DraftEditForm({
  action,
  report,
  initial,
  disasterType,
  section,
  focusItem,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  report: Report;
  initial: Observation;
  disasterType?: string;
  /** 고칠 묶음. 없으면 모든 칸을 보여 준다. 보이지 않는 칸도 지금 값 그대로 함께 저장된다. */
  section?: DraftEditSection;
  focusItem?: number | "new";
}) {
  const show = (group: DraftEditSection) => !section || section === group;
  const [state, formAction] = useActionState(action, undefined);
  const v = state?.values;
  const symptomOptions = getDisasterFormConfig(disasterType).symptoms;
  const symptoms = v ? (v.symptoms ?? "").split(",") : initial.symptoms;
  const other = v
    ? v.otherSymptoms
    : initial.symptoms.filter((s) => !symptomOptions.includes(s)).join(", ");
  return (
    <form action={formAction} className="space-y-4">
      <FormAiProgress preset="draft-update" />
      <div hidden={!show("basic")} className="space-y-4">
        <Field label="피해 장소 (주소)">
          <input name="location" defaultValue={v?.location ?? report.location ?? ""} className={inputClass} />
        </Field>
        <Field label="읍면동">
          <input name="region" list="edit-regions" defaultValue={v?.region ?? report.region ?? ""} className={inputClass} />
          <datalist id="edit-regions">
            {REGION_OPTIONS.map((region) => (
              <option key={region} value={region} />
            ))}
          </datalist>
        </Field>
        <Field label="작물·품목">
          <input name="cropType" defaultValue={v?.cropType ?? report.cropType ?? ""} className={inputClass} />
        </Field>
        <Field label="경작 면적 (㎡)">
          <input name="cultivationAreaM2" type="number" inputMode="decimal" min={0} step="any"
            defaultValue={v?.cultivationAreaM2 ?? report.cultivationAreaM2 ?? ""} className={inputClass} />
        </Field>
        <Field label="피해를 본 날짜">
          <input name="observedAt" type="datetime-local" defaultValue={v?.observedAt ?? (initial.observedAt ? toLocalInput(initial.observedAt) : "")} className={inputClass} />
        </Field>
      </div>

      <div hidden={!show("damage")} className="space-y-4">
        <Field label="내가 추정한 피해 면적 (㎡)" hint="모르면 비워 두세요. 미확인으로 남아요.">
          <input name="initialDamageAreaM2" type="number" inputMode="decimal" min={0} step="any"
            defaultValue={v?.initialDamageAreaM2 ?? report.initialDamageAreaM2 ?? ""} className={inputClass} />
        </Field>
        <SymptomFields options={symptomOptions} checked={symptoms} other={other} />
        <Field label="더 알려 주실 내용">
          <textarea name="description" rows={3} defaultValue={v?.description ?? initial.description ?? ""} className={inputClass} />
        </Field>
      </div>

      {/* 기본 정보만 고칠 때 피해 항목이 하나도 없으면 빈 필수 칸이 숨은 채 제출을 막으므로 아예 그리지 않는다. */}
      {(section !== "basic" || (report.damageItems?.length ?? 0) > 0) && (
      <div hidden={section === "basic"}>
        <DamageItemFields
          items={report.damageItems ?? []}
          values={v}
          focusItem={section === "item" ? focusItem : undefined}
        />
      </div>
      )}

      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <div className="fixed-actions">
        <SubmitButton label={section ? "저장하기" : "신고 내용 확인하기"} pendingLabel="저장하는 중입니다" variant="primary" />
      </div>
    </form>
  );
}

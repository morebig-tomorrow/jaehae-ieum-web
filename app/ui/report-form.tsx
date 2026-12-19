"use client";

import { useActionState } from "react";

import { createReport } from "../actions";
import { disasterLabel, REGION_OPTIONS } from "../lib/labels";
import { formatShortDate } from "../lib/format";
import type { Disaster } from "../lib/types";
import { SubmitButton } from "./buttons";
import { Field, Notice, inputClass } from "./parts";
import { PhotoSlots } from "./photo-slots";
import { SymptomFields } from "./symptom-fields";

/** 최초 피해 신고 작성. 저장하면 AI가 사진을 검토하고 신고 상세로 이동한다. */
export function ReportForm({
  disasters,
  idempotencyKey,
  defaultObservedAt,
}: {
  disasters: Disaster[];
  idempotencyKey: string;
  defaultObservedAt: string;
}) {
  const [state, formAction] = useActionState(createReport, undefined);
  const v = state?.values ?? {};

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <Field label="농지 위치" hint="주소 또는 지번">
        <input name="location" defaultValue={v.location} placeholder="예: 서귀포시 남원읍 ○○리 123" className={inputClass} />
      </Field>

      <Field label="권역(읍면동)">
        <input name="region" list="regions" defaultValue={v.region} placeholder="예: 남원읍" className={inputClass} />
        <datalist id="regions">
          {REGION_OPTIONS.map((region) => (
            <option key={region} value={region} />
          ))}
        </datalist>
      </Field>

      <Field label="농지의 작물">
        <input name="cropType" defaultValue={v.cropType ?? "노지감귤"} className={inputClass} />
      </Field>

      <Field label="피해 유형">
        <select name="disasterEventId" defaultValue={v.disasterEventId} required className={inputClass}>
          {disasters.map((d) => (
            <option key={d.id} value={d.id}>
              {disasterLabel(d.disasterType)} · {formatShortDate(d.occurredAt)} 발생
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="경작 면적" hint="㎡">
          <input name="cultivationAreaM2" type="number" min={0} step="any" inputMode="decimal" defaultValue={v.cultivationAreaM2} className={inputClass} />
        </Field>
        <Field label="내가 추정한 피해 면적" hint="㎡">
          <input name="initialDamageAreaM2" type="number" min={0} step="any" inputMode="decimal" defaultValue={v.initialDamageAreaM2} className={inputClass} />
        </Field>
      </div>
      <p className="-mt-3 text-xs text-stone-500">피해 면적은 농민 추정값으로 따로 기록되고, 현장조사 값과 섞이지 않습니다.</p>

      <Field label="피해를 본 날짜">
        <input name="observedAt" type="datetime-local" defaultValue={v.observedAt ?? defaultObservedAt} className={inputClass} />
      </Field>

      <SymptomFields checked={(v.symptoms ?? "").split(",")} other={v.otherSymptoms} />

      <Field label="설명">
        <textarea name="description" rows={3} defaultValue={v.description} placeholder="예: 우박으로 과피에 상처가 생겼습니다" className={inputClass} />
      </Field>

      <div className="photo-card">
        <h2>사진 첨부 예시</h2>
        <p className="support-text">안전할 때 감귤 상처와 밭 전체를 찍어주세요. 사진이 부족해도 신고할 수 있어요.</p>
      </div>
      <PhotoSlots defaults={["CLOSE_UP", "WHOLE_TREE", "FIELD_OVERVIEW"]} />

      {state?.error && <Notice tone="red">{state.error} 사진은 다시 골라 주세요.</Notice>}
      <SubmitButton label="신고 내용 확인하기" pendingLabel="사진을 올리고 AI가 검토하는 중입니다" />
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";

import { createReport } from "../actions";
import { disasterLabel, REGION_OPTIONS } from "../lib/labels";
import { formatShortDate } from "../lib/format";
import type { Disaster, Farmland, FarmlandDirectory } from "../lib/types";
import { SubmitButton } from "./buttons";
import { FarmlandPicker } from "./farmland-picker";
import { Field, Notice, inputClass } from "./parts";
import { PhotoSlots } from "./photo-slots";
import { SymptomFields } from "./symptom-fields";

/** 최초 피해 신고 작성. 저장하면 AI가 사진을 검토하고 신고 상세로 이동한다. */
export function ReportForm({
  disasters,
  farmland,
  idempotencyKey,
  defaultObservedAt,
}: {
  disasters: Disaster[];
  farmland: FarmlandDirectory | null;
  idempotencyKey: string;
  defaultObservedAt: string;
}) {
  const [state, formAction, pending] = useActionState(createReport, undefined);
  const [land, setLand] = useState({
    location: "",
    region: "",
    cropType: "노지감귤",
    cultivationAreaM2: "",
  });
  const [selectedName, setSelectedName] = useState("");

  function selectFarmland(parcel: Farmland) {
    setLand({
      location: parcel.address,
      region: parcel.region,
      cropType: parcel.cropType,
      cultivationAreaM2: parcel.cultivationAreaM2 == null ? "" : String(parcel.cultivationAreaM2),
    });
    setSelectedName(parcel.name);
  }
  const v = state?.values ?? {};

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <FarmlandPicker directory={farmland} disabled={pending} onSelect={selectFarmland} />
      <div aria-live="polite" role="status" className={selectedName ? "support-text" : undefined}>
        {selectedName && `${selectedName} 정보를 불러왔어요. 필요한 항목을 아래에서 수정할 수 있어요.`}
      </div>

      <Field label="농지 위치" hint="주소 또는 지번">
        <input name="location" value={land.location} onChange={(event) => setLand({ ...land, location: event.target.value })} placeholder="예: 서귀포시 남원읍 ○○리 123" className={inputClass} />
      </Field>

      <Field label="권역(읍면동)">
        <input name="region" list="regions" value={land.region} onChange={(event) => setLand({ ...land, region: event.target.value })} placeholder="예: 남원읍" className={inputClass} />
        <datalist id="regions">
          {REGION_OPTIONS.map((region) => (
            <option key={region} value={region} />
          ))}
        </datalist>
      </Field>

      <Field label="농지의 작물">
        <input name="cropType" value={land.cropType} onChange={(event) => setLand({ ...land, cropType: event.target.value })} className={inputClass} />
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
          <input name="cultivationAreaM2" type="number" min={0} step="any" inputMode="decimal" value={land.cultivationAreaM2} onChange={(event) => setLand({ ...land, cultivationAreaM2: event.target.value })} className={inputClass} />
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

"use client";

import { useActionState, useState } from "react";

import { getDisasterFormConfig } from "../lib/disaster-forms";
import { toLocalInput, toPyeong } from "../lib/format";
import { REGION_OPTIONS } from "../lib/labels";
import type { FormState, Observation, Report } from "../lib/types";
import { FormAiProgress } from "./ai-progress-overlay";
import { SubmitButton } from "./buttons";
import { DamageDetailsFields, DamageDetailsHiddenInputs, damageDetailsFrom } from "./damage-details-fields";
import { DamageItemFields } from "./damage-item-fields";
import { LineField, Notice, lineInputClass } from "./parts";

/** 제출 전 신고 내용 수정. 제출한 뒤에는 원본을 바꿀 수 없다. */
export type DraftEditSection = "basic" | "damage" | "item";

function CultivationAreaField({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  const m2 = Number(value);
  return (
    <LineField
      label="경작 면적"
      hint={value.trim() && m2 > 0 ? `약 ${toPyeong(m2)!.toLocaleString("ko-KR")}평` : "1평은 약 3.3㎡예요"}
    >
      <span className="flex items-center gap-2">
        <input
          name="cultivationAreaM2"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="0"
          className={lineInputClass}
        />
        <span className="shrink-0 text-[17px] font-bold text-[var(--foreground-2)]">㎡</span>
      </span>
    </LineField>
  );
}

export function DraftEditForm({
  action,
  report,
  initial,
  aiDraft,
  disasterType,
  section,
  focusItem,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  report: Report;
  initial: Observation;
  aiDraft: string;
  disasterType?: string;
  /** 고칠 묶음. 없으면 모든 칸을 보여 준다. 보이지 않는 칸도 지금 값 그대로 함께 저장된다. */
  section?: DraftEditSection;
  focusItem?: number | "new";
}) {
  const show = (group: DraftEditSection) => !section || section === group;
  const [state, formAction] = useActionState(action, undefined);
  const v = state?.values;
  const guide = getDisasterFormConfig(disasterType);
  const prefilledFromAi = show("damage") && initial.description == null && Boolean(aiDraft);

  const [details, setDetails] = useState(() =>
    damageDetailsFrom({
      symptoms: v
        ? [...(v.symptoms ?? "").split(","), ...(v.otherSymptoms ?? "").split(",")].map((s) => s.trim()).filter(Boolean)
        : initial.symptoms,
      options: guide.symptoms,
      areaM2: v ? (v.initialDamageAreaM2 ? Number(v.initialDamageAreaM2) : null) : report.initialDamageAreaM2,
      description: v ? v.description : prefilledFromAi ? aiDraft : initial.description,
      cultivationM2: report.cultivationAreaM2,
    }),
  );

  const itemCount = report.damageItems?.length ?? 0;
  // 항목을 고치지 않는 화면에서 항목이 하나도 없으면, 숨은 빈 필수 칸이 제출을 막으므로 아예 그리지 않는다.
  const renderItems = !section || section === "item" || itemCount > 0;

  return (
    <form action={formAction} className="space-y-5">
      <FormAiProgress preset="draft-update" />
      <DamageDetailsHiddenInputs value={details} includeEmptyDescription={show("damage")} />

      <div hidden={!show("basic")} className="draft-edit-fields space-y-5">
        <fieldset className="space-y-3">
          <legend className="section-heading mb-2">농지와 작물</legend>
          <LineField label="피해 장소 (주소)">
            <input name="location" defaultValue={v?.location ?? report.location ?? ""} className={lineInputClass} />
          </LineField>
          <div className="grid grid-cols-2 gap-3">
            <LineField label="읍면동">
              <input name="region" list="edit-regions" defaultValue={v?.region ?? report.region ?? ""} className={lineInputClass} />
              <datalist id="edit-regions">
                {REGION_OPTIONS.map((region) => <option key={region} value={region} />)}
              </datalist>
            </LineField>
            <LineField label="작물·품목">
              <input name="cropType" defaultValue={v?.cropType ?? report.cropType ?? ""} className={lineInputClass} />
            </LineField>
          </div>
          <CultivationAreaField defaultValue={String(v?.cultivationAreaM2 ?? report.cultivationAreaM2 ?? "")} />
        </fieldset>
        <fieldset className="border-t border-[var(--line)] pt-3">
          <LineField label="피해를 본 날짜" hint="피해를 처음 알아챈 날짜와 시간을 적어 주세요.">
            <input
              name="observedAt"
              type="datetime-local"
              defaultValue={v?.observedAt ?? (initial.observedAt ? toLocalInput(initial.observedAt) : "")}
              className={lineInputClass}
            />
          </LineField>
        </fieldset>
      </div>

      {show("damage") && (
        <div className="space-y-8">
          <DamageDetailsFields
            value={details}
            onChange={setDetails}
            symptomOptions={guide.symptoms}
            voicePlaceholder={guide.voicePlaceholder}
            cultivationM2={report.cultivationAreaM2}
            descriptionLabel="신고에 들어갈 피해 설명"
            descriptionHint={prefilledFromAi ? "AI가 사진을 보고 작성했어요. 틀리거나 빠진 내용은 고쳐 주세요." : "신고서에 들어갈 피해 설명을 적어 주세요."}
          />
        </div>
      )}

      {renderItems && (
        <div hidden={section === "basic" || section === "damage"} className="draft-edit-fields">
          <DamageItemFields
            items={report.damageItems ?? []}
            values={v}
            focusItem={section === "item" ? focusItem : undefined}
          />
        </div>
      )}

      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <div className="fixed-actions draft-edit-actions">
        <SubmitButton label={section ? "저장하기" : "신고 내용 확인하기"} pendingLabel="저장하는 중입니다" variant="primary" />
      </div>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";

import { getDisasterFormConfig } from "../lib/disaster-forms";
import type { FormState } from "../lib/types";
import { SubmitButton } from "./buttons";
import { DamageAreaField } from "./damage-area-field";
import { ObservedDateField } from "./observed-date-field";
import { Notice } from "./parts";
import { PhotoSlots } from "./photo-slots";
import { SymptomFields } from "./symptom-fields";
import { VoiceDescriptionField } from "./voice-description-field";

/** 추가 피해 기록. 기존 신고의 재해 유형에 맞는 증상 선택지·촬영 가이드로 관찰을 받는다. */
export function ObservationForm({
  action,
  disasterType,
  idempotencyKey,
  defaultObservedAt,
  initialArea,
  cultivationAreaM2,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  disasterType?: string;
  idempotencyKey: string;
  defaultObservedAt: string;
  initialArea?: string;
  cultivationAreaM2?: number | null;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const v = state?.values ?? {};
  const disasterForm = getDisasterFormConfig(disasterType);

  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(() =>
    (v.symptoms ?? "").split(",").filter(Boolean),
  );
  const [autoDetectedSymptoms, setAutoDetectedSymptoms] = useState<string[]>([]);

  function toggleSymptom(symptom: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((item) => item !== symptom) : [...prev, symptom],
    );
  }

  function handleAutoSymptoms(detected: string[]) {
    setSelectedSymptoms((prev) => {
      const merged = new Set(prev);
      for (const item of detected) merged.add(item);
      return Array.from(merged);
    });
    setAutoDetectedSymptoms(detected);
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <ObservedDateField
        label="관찰한 날"
        defaultValue={v.observedAt ?? defaultObservedAt}
        referenceNow={defaultObservedAt}
      />

      <section className="space-y-4">
        <SymptomFields
          options={disasterForm.symptoms}
          selected={selectedSymptoms}
          onToggle={toggleSymptom}
          other={v.otherSymptoms}
          autoDetected={autoDetectedSymptoms}
        />
        <VoiceDescriptionField
          label="추가 증상 설명"
          hint="말이나 글로 입력 · 선택"
          placeholder={disasterForm.voicePlaceholder}
          rows={2}
          defaultValue={v.description}
          allowedSymptoms={disasterForm.symptoms}
          onAutoSymptoms={handleAutoSymptoms}
        />
      </section>

      <DamageAreaField
        name="estimatedDamageAreaM2"
        label="현재 내가 추정한 피해 면적"
        cultivationAreaM2={cultivationAreaM2}
        defaultValue={v.estimatedDamageAreaM2}
        hintText={
          initialArea ? `최초 신고한 ${initialArea}도 그대로 남아요.` : undefined
        }
      />

      <section className="space-y-2.5">
        <div>
          <h2 className="text-[16px] font-bold text-[var(--foreground)]">피해 사진</h2>
          <p className="text-[13px] text-[var(--muted)]">
            이전 사진과 비교할 수 있게 같은 밭이나 과실을 찍어 주세요.
          </p>
        </div>
        <PhotoSlots
          defaults={disasterForm.photoDefaults}
          guideText={disasterForm.photoGuide}
        />
      </section>

      {state?.error && <Notice tone="red">{state.error} 사진은 다시 골라 주세요.</Notice>}
      <SubmitButton
        label="추가 기록 저장하기"
        pendingLabel="사진을 올리고 AI가 이전 기록과 비교하는 중입니다"
      />
    </form>
  );
}

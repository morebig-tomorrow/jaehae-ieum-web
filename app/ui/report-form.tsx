"use client";

import { useActionState, useState } from "react";

import { createReport } from "../actions";
import {
  getDisasterFormConfig,
  getReportingPeriodStatus,
} from "../lib/disaster-forms";
import { REGION_OPTIONS } from "../lib/labels";
import { formatArea, formatShortDate, toPyeong } from "../lib/format";
import type { Disaster, Farmland, FarmlandDirectory } from "../lib/types";
import { SubmitButton } from "./buttons";
import { DamageAreaField } from "./damage-area-field";
import { FarmlandPicker } from "./farmland-picker";
import { FigmaIcon } from "./figma-icon";
import { ObservedDateField } from "./observed-date-field";
import { Field, Notice, inputClass } from "./parts";
import { PhotoSlots } from "./photo-slots";
import { ReportSteps } from "./report-steps";
import { SymptomFields } from "./symptom-fields";
import { VoiceDescriptionField } from "./voice-description-field";

/**
 * 최초 피해 신고 작성.
 * - 진행 중인 재해 유형에 맞춰 서식 제목, 증상 선택지, 촬영 가이드, 음성 입력 예시를 자동 구성한다.
 * - 모바일(<900px): 피그마 88:169(1 피해 정보) → 88:226(2 사진) 단계 분리 위저드
 * - PC(>=900px): 피그마 134:205 2열 카드 동시 표시
 */
export function ReportForm({
  disasters,
  farmland,
  idempotencyKey,
  defaultObservedAt,
  defaultDisasterId,
  todayYmd,
}: {
  disasters: Disaster[];
  farmland: FarmlandDirectory | null;
  idempotencyKey: string;
  defaultObservedAt: string;
  defaultDisasterId: string;
  todayYmd: string;
}) {
  const [state, formAction, pending] = useActionState(createReport, undefined);
  const v = state?.values ?? {};

  const [mobileStep, setMobileStep] = useState<1 | 2>(1);
  const [selectedDisasterId, setSelectedDisasterId] = useState<string>(
    v.disasterEventId ?? defaultDisasterId,
  );
  const [land, setLand] = useState({
    location: v.location ?? "",
    region: v.region ?? "",
    cropType: v.cropType ?? "노지감귤",
    cultivationAreaM2: v.cultivationAreaM2 ?? "",
  });
  const [selectedParcelId, setSelectedParcelId] = useState<string | undefined>(undefined);
  const [selectedName, setSelectedName] = useState("");
  const [editLandDetails, setEditLandDetails] = useState(!farmland?.parcels.length);

  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(() =>
    (v.symptoms ?? "").split(",").filter(Boolean),
  );
  const [autoDetectedSymptoms, setAutoDetectedSymptoms] = useState<string[]>([]);

  const activeDisaster =
    disasters.find((d) => String(d.id) === selectedDisasterId) ?? disasters[0];
  const disasterForm = getDisasterFormConfig(activeDisaster.disasterType);
  const period = getReportingPeriodStatus(activeDisaster, todayYmd);

  function selectDisaster(nextId: string) {
    const nextDisaster = disasters.find((d) => String(d.id) === nextId);
    setSelectedDisasterId(nextId);
    if (nextDisaster) {
      const nextSymptoms = new Set(getDisasterFormConfig(nextDisaster.disasterType).symptoms);
      setSelectedSymptoms((prev) => prev.filter((item) => nextSymptoms.has(item)));
      setAutoDetectedSymptoms([]);
    }
  }

  function selectFarmland(parcel: Farmland) {
    setLand({
      location: parcel.address,
      region: parcel.region,
      cropType: parcel.cropType,
      cultivationAreaM2: parcel.cultivationAreaM2 == null ? "" : String(parcel.cultivationAreaM2),
    });
    setSelectedParcelId(parcel.id);
    setSelectedName(parcel.name);
    setEditLandDetails(false);
  }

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

  function goToPhotoStep() {
    setMobileStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function backToInfoStep() {
    setMobileStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const cultivationNumber = land.cultivationAreaM2.trim() ? Number(land.cultivationAreaM2) : null;
  const cultivationPyeong = toPyeong(cultivationNumber);

  return (
    <div className="space-y-4">
      <ReportSteps step={mobileStep} dualPc />

      <form action={formAction} className="farmer-two-col">
        <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
        <input type="hidden" name="disasterEventId" value={activeDisaster.id} />

        {/* Step 1: 피해 정보 (모바일 step=1일 때만 표시, PC는 항상 좌측 표시) */}
        <section
          className={`farmer-page-card${mobileStep === 2 ? " step-hidden-mobile" : ""}`}
        >
          {/* 현재 재해 유형별 맞춤 서식 헤더 */}
          <div className="rounded-2xl bg-[var(--fill)] p-4">
            <div className="flex items-start gap-3">
              <FigmaIcon name="2d-report" size={38} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-[16px] font-bold text-[var(--foreground)]">
                    {disasterForm.formTitle}
                  </strong>
                  <span
                    className={
                      period.isOpen
                        ? "rounded-full bg-[var(--peach-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--active)]"
                        : "rounded-full bg-[var(--pill-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--pill)]"
                    }
                  >
                    {period.isOpen
                      ? `${formatShortDate(activeDisaster.reportingDeadline)}까지 · ${period.badgeText}`
                      : `기한 지남 (${formatShortDate(activeDisaster.reportingDeadline)} 마감)`}
                  </span>
                </div>
                <p className="text-[13px] text-[var(--muted)]">
                  {formatShortDate(activeDisaster.occurredAt)} 발생 · {disasterForm.summary}
                </p>
              </div>
            </div>

            {disasters.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
                {disasters.map((d) => {
                  const cfg = getDisasterFormConfig(d.disasterType);
                  const st = getReportingPeriodStatus(d, todayYmd);
                  const isSelected = String(d.id) === String(activeDisaster.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => selectDisaster(String(d.id))}
                      className={`min-h-[38px] cursor-pointer rounded-xl border px-3 text-[13px] font-semibold transition ${
                        isSelected
                          ? "border-[var(--accent)] bg-[var(--peach-soft)] text-[var(--active)]"
                          : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground-2)]"
                      }`}
                    >
                      {cfg.label} ({st.badgeText})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!period.isOpen && (
            <div className="callout-amber">
              <div className="callout-amber-title">
                <FigmaIcon name="2d-notice-warn" size={20} />
                최초 신고기간이 지난 재해예요
              </div>
              <p>기록은 저장되지만 기한 후 자료로 표시되며, 공식 접수 여부는 담당자가 검토해요.</p>
            </div>
          )}

          <div>
            <h1 className="screen-title">어느 밭에 피해가 있나요?</h1>
            <p className="support-text">농가 정보를 확인하고 대략적인 피해 면적을 적어주세요.</p>
          </div>

          <div className="space-y-3">
            <FarmlandPicker
              directory={farmland}
              selectedId={selectedParcelId}
              disabled={pending}
              onSelect={selectFarmland}
            />

            {editLandDetails ? (
              <div className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-base text-[var(--foreground)]">농지 정보 직접 입력</strong>
                  {Boolean(farmland?.parcels.length) && (
                    <button
                      type="button"
                      onClick={() => setEditLandDetails(false)}
                      className="cursor-pointer text-sm font-bold text-[var(--active)] underline"
                    >
                      {selectedName ? "간단히 보기" : "접기"}
                    </button>
                  )}
                </div>
                <Field label="농지 위치" hint="주소 또는 지번">
                  <input
                    name="location"
                    value={land.location}
                    onChange={(event) => setLand({ ...land, location: event.target.value })}
                    placeholder="예: 서귀포시 남원읍 ○○리 123"
                    className={inputClass}
                  />
                </Field>

                <Field label="권역(읍면동)">
                  <input
                    name="region"
                    list="regions"
                    value={land.region}
                    onChange={(event) => setLand({ ...land, region: event.target.value })}
                    placeholder="예: 남원읍"
                    className={inputClass}
                  />
                  <datalist id="regions">
                    {REGION_OPTIONS.map((region) => (
                      <option key={region} value={region} />
                    ))}
                  </datalist>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="농지의 작물">
                    <input
                      name="cropType"
                      value={land.cropType}
                      onChange={(event) => setLand({ ...land, cropType: event.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="경작 면적" hint="㎡">
                    <input
                      name="cultivationAreaM2"
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      value={land.cultivationAreaM2}
                      onChange={(event) =>
                        setLand({ ...land, cultivationAreaM2: event.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>
              </div>
            ) : (
              <>
                <input type="hidden" name="location" value={land.location} />
                <input type="hidden" name="region" value={land.region} />
                <input type="hidden" name="cropType" value={land.cropType} />
                <input type="hidden" name="cultivationAreaM2" value={land.cultivationAreaM2} />
                {selectedName ? (
                  <div
                    aria-live="polite"
                    role="status"
                    className="space-y-2 rounded-2xl bg-[var(--fill)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-base text-[var(--foreground)]">
                        {selectedName} 정보 적용됨
                      </strong>
                      <button
                        type="button"
                        onClick={() => setEditLandDetails(true)}
                        className="min-h-[36px] cursor-pointer rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-bold"
                      >
                        직접 수정
                      </button>
                    </div>
                    <p className="text-sm text-[var(--muted)]">
                      {land.location} · {land.cropType} · {formatArea(cultivationNumber)}
                      {cultivationPyeong != null
                        ? ` (약 ${cultivationPyeong.toLocaleString("ko-KR")}평)`
                        : ""}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditLandDetails(true)}
                    className="design-button full"
                  >
                    목록에 없는 밭 직접 입력하기
                  </button>
                )}
              </>
            )}
          </div>

          <DamageAreaField
            name="initialDamageAreaM2"
            label="피해 추정 면적"
            cultivationAreaM2={cultivationNumber}
            defaultValue={v.initialDamageAreaM2}
            hintText="농민 추정값으로 따로 기록되며, 현장조사 측정값과 섞이지 않습니다."
          />

          <ObservedDateField
            label="피해를 본 날짜"
            defaultValue={v.observedAt ?? defaultObservedAt}
            referenceNow={defaultObservedAt}
          />

          <div className="callout-neutral">
            <div className="callout-neutral-title">
              <FigmaIcon name="icon-file-dark" size={18} />
              얼마나 상했는지 대략 적어요
            </div>
            <p>정확한 피해 면적은 담당자가 현장에서 확인해요.</p>
          </div>

          {/* Mobile Step 1 -> Step 2 button (Figma 88:169) */}
          <button
            type="button"
            className="design-button primary farmer-mobile-only mt-1"
            onClick={goToPhotoStep}
          >
            사진 단계로 가기
          </button>
        </section>

        {/* Step 2: 사진 첨부 · 재해별 증상 설명 · 제출 (모바일 step=2일 때만 표시, PC는 항상 우측 표시) */}
        <section
          className={`farmer-page-card${mobileStep === 1 ? " step-hidden-mobile" : ""}`}
        >
          <div>
            <h2 className="screen-title text-[24px]">{disasterForm.label} 피해를 사진으로 남겨요</h2>
            <p className="support-text mt-1">
              처음 찍은 사진은 신고 내역에 그대로 남아요. 사진이 부족해도 신고할 수 있어요.
            </p>
          </div>

          <PhotoSlots
            key={activeDisaster.disasterType}
            defaults={disasterForm.photoDefaults}
            guideText={disasterForm.photoGuide}
          />

          <div className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <div>
              <h3 className="text-base font-bold text-[var(--foreground)]">
                {disasterForm.label} 피해 상태 알려주기
              </h3>
              <p className="mt-0.5 text-xs text-[var(--muted)]">{disasterForm.summary}</p>
            </div>
            <VoiceDescriptionField
              label="말이나 글로 설명"
              hint="선택"
              placeholder={disasterForm.voicePlaceholder}
              defaultValue={v.description}
              allowedSymptoms={disasterForm.symptoms}
              onAutoSymptoms={handleAutoSymptoms}
            />
            <SymptomFields
              options={disasterForm.symptoms}
              selected={selectedSymptoms}
              onToggle={toggleSymptom}
              other={v.otherSymptoms}
              autoDetected={autoDetectedSymptoms}
            />
          </div>

          {state?.error && <Notice tone="red">{state.error} 사진은 다시 골라 주세요.</Notice>}

          <div className="space-y-2">
            <SubmitButton
              label="AI로 사진 확인하기"
              pendingLabel="사진을 올리고 AI가 검토하는 중입니다"
            />
            <button
              type="button"
              className="design-button ghost farmer-mobile-only"
              onClick={backToInfoStep}
            >
              피해 정보 다시 보기
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}

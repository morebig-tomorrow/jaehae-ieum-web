"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";

import { CameraGuideView, type SelectedPhoto } from "../camera-guide/camera-guide-view";
import { createReport } from "../actions";
import { getDisasterFormConfig, getReportingPeriodStatus } from "../lib/disaster-forms";
import type { FarmerProfile } from "../lib/farmer-profile";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject, type PhotoCheck } from "../lib/photo-check";
import { formatArea, formatShortDate, toPyeong } from "../lib/format";
import { REGION_OPTIONS } from "../lib/labels";
import type { Disaster, FarmlandDirectory } from "../lib/types";
import { CheckMarkSvg } from "./agency-emblem";
import { FormAiProgress } from "./ai-progress-overlay";
import { FarmlandPicker } from "./farmland-picker";
import { FigmaIcon } from "./figma-icon";
import { Field, Notice, inputClass } from "./parts";
import { VoiceDescriptionField } from "./voice-description-field";

export type WizardStep = "applicant" | "farmland" | "details" | "photos";

const STEP_META: Record<WizardStep, { index: number; label: string; prev: WizardStep | null }> = {
  applicant: { index: 1, label: "신청자 확인", prev: null },
  farmland: { index: 2, label: "농지 선택", prev: "applicant" },
  details: { index: 3, label: "피해 상태", prev: "farmland" },
  photos: { index: 4, label: "사진 올리기", prev: "details" },
};

export function ReportForm({
  disasters,
  farmland,
  profile,
  idempotencyKey,
  defaultDisasterId,
  initialStep = "applicant",
  initialParcelId,
  initialFarmlandMode,
  todayYmd,
}: {
  disasters: Disaster[];
  farmland: FarmlandDirectory | null;
  profile: FarmerProfile;
  idempotencyKey: string;
  defaultDisasterId: number;
  initialStep?: WizardStep;
  initialParcelId?: string;
  initialFarmlandMode?: "registered" | "manual";
  todayYmd: string;
}) {
  const parcels = farmland?.parcels ?? [];
  const matchedInitialParcel = initialParcelId
    ? parcels.find((item) => item.id === initialParcelId)?.id
    : undefined;
  const defaultParcelId =
    matchedInitialParcel ?? (parcels.length === 1 ? parcels[0].id : undefined);

  const [step, setStep] = useState<WizardStep>(() => {
    if (initialStep === "details" && defaultParcelId) return "details";
    if (initialStep === "photos") return "photos";
    if (initialStep === "farmland") return "farmland";
    return "applicant";
  });

  // Step 1: 신청자 / 대리 신고
  const [reporterRelation, setReporterRelation] = useState<"SELF" | "PROXY">("SELF");
  const [proxyName, setProxyName] = useState("");
  const [proxyPhone, setProxyPhone] = useState("");
  const [proxyRelation, setProxyRelation] = useState("");
  const [disasterId, setDisasterId] = useState(defaultDisasterId);

  // Step 2: 농지 선택
  const [farmlandMode, setFarmlandMode] = useState<"registered" | "manual">(
    initialFarmlandMode ?? (parcels.length > 0 ? "registered" : "manual"),
  );
  const [selectedParcelId, setSelectedParcelId] = useState<string | undefined>(defaultParcelId);
  const [manualLocation, setManualLocation] = useState("");
  const [manualRegion, setManualRegion] = useState("");
  const [manualCropType, setManualCropType] = useState("");
  const [manualAreaM2, setManualAreaM2] = useState("");

  // Step 3: 피해 증상 · 추정 면적 (선택)
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [estimatedAreaM2, setEstimatedAreaM2] = useState("");
  const [description, setDescription] = useState("");

  // Step 4: 촬영 대상별 사진
  const photos = useRef(new Map<GuidedPhotoSubject, SelectedPhoto>());
  const [photoCount, setPhotoCount] = useState(0);
  const [checking, setChecking] = useState<Set<GuidedPhotoSubject>>(new Set());
  const [checkStatuses, setCheckStatuses] = useState<
    Partial<Record<GuidedPhotoSubject, PhotoCheck["status"]>>
  >({});

  const [state, formAction, pending] = useActionState(
    async (prev: Awaited<ReturnType<typeof createReport>>, form: FormData) => {
      Array.from(photos.current.values()).forEach(({ file, subject, revision }, index) => {
        form.set(`photo${index}`, file);
        form.set(`photoSubject${index}`, subject);
        form.set(`photoRevision${index}`, revision);
      });
      return createReport(prev, form);
    },
    undefined,
  );

  const disaster = disasters.find((item) => item.id === disasterId) ?? disasters[0];
  const guide = getDisasterFormConfig(disaster.disasterType);
  const subjects = guide.photoDefaults.filter(
    (item): item is GuidedPhotoSubject => Object.hasOwn(PHOTO_CHECK_GUIDE, item),
  );
  const period = getReportingPeriodStatus(disaster, todayYmd);
  const suitableCount = Object.values(checkStatuses).filter((s) => s === "SUITABLE").length;

  const selectedParcel = parcels.find((item) => item.id === selectedParcelId);
  const cultivationM2 =
    farmlandMode === "registered"
      ? selectedParcel?.cultivationAreaM2 ?? null
      : manualAreaM2.trim()
        ? Number(manualAreaM2)
        : null;

  const proxyReady =
    reporterRelation === "SELF" || Boolean(proxyName.trim() && proxyPhone.trim());
  const manualReady = Boolean(manualLocation.trim() && manualCropType.trim());
  const canProceedFromFarmland =
    farmlandMode === "registered" ? Boolean(selectedParcel) : manualReady;

  const currentMeta = STEP_META[step];
  const progressPct = currentMeta.index * 25;

  const selectedSummaryTitle =
    farmlandMode === "registered" && selectedParcel
      ? selectedParcel.name
      : manualLocation.trim() || "직접 입력 농지";
  const selectedCropLabel =
    farmlandMode === "registered" && selectedParcel
      ? selectedParcel.cropType
      : manualCropType.trim() || "작물";
  const selectedSummaryDetail =
    farmlandMode === "registered" && selectedParcel
      ? `${selectedParcel.cropType} · ${formatArea(selectedParcel.cultivationAreaM2)}${
          toPyeong(selectedParcel.cultivationAreaM2) != null
            ? ` (약 ${toPyeong(selectedParcel.cultivationAreaM2)!.toLocaleString("ko-KR")}평)`
            : ""
        }`
      : [
          manualRegion.trim() || null,
          manualCropType.trim() || null,
          manualAreaM2.trim() ? formatArea(Number(manualAreaM2)) : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const cameraGuideReturnTo = selectedParcelId
    ? `/reports/new?disasterId=${disaster.id}&step=photos&parcelId=${encodeURIComponent(selectedParcelId)}#guided-photos`
    : `/reports/new?disasterId=${disaster.id}&step=photos#guided-photos`;

  function toggleSymptom(symptom: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((item) => item !== symptom) : [...prev, symptom],
    );
  }

  function applyRatioPreset(ratio: number) {
    if (!cultivationM2 || cultivationM2 <= 0) return;
    setEstimatedAreaM2(String(Math.round((cultivationM2 * ratio) / 10) * 10));
  }

  return (
    <form action={formAction} className="flex min-h-dvh flex-col bg-white">
      <FormAiProgress preset="report-create" />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="disasterEventId" value={disaster.id} />
      <input type="hidden" name="farmlandMode" value={farmlandMode} />
      {farmlandMode === "registered" && selectedParcelId && (
        <input type="hidden" name="parcelId" value={selectedParcelId} />
      )}
      {farmlandMode === "manual" && (
        <>
          <input type="hidden" name="location" value={manualLocation} />
          <input type="hidden" name="region" value={manualRegion} />
          <input type="hidden" name="cropType" value={manualCropType} />
          <input type="hidden" name="cultivationAreaM2" value={manualAreaM2} />
        </>
      )}
      {estimatedAreaM2.trim() !== "" && (
        <input type="hidden" name="initialDamageAreaM2" value={estimatedAreaM2.trim()} />
      )}
      {description.trim() !== "" && (
        <input type="hidden" name="description" value={description.trim()} />
      )}
      {selectedSymptoms.map((symptom) => (
        <input key={symptom} type="hidden" name="symptoms" value={symptom} />
      ))}

      {/* 네이티브 모바일 앱 단일 상단 바 + 풀폭 3px 진행률 바 */}
      <div className="mobile-app-bar">
        <div className="mobile-app-bar-inner">
          <div className="flex items-center gap-2">
            {currentMeta.prev ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => setStep(currentMeta.prev!)}
                aria-label="이전 단계"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--foreground)] transition hover:bg-[var(--fill)]"
              >
                <FigmaIcon name="icon-arrow-left" size={22} />
              </button>
            ) : (
              <Link
                href="/farmer"
                aria-label="농민 홈으로"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--foreground)] transition hover:bg-[var(--fill)]"
              >
                <FigmaIcon name="icon-arrow-left" size={22} />
              </Link>
            )}
            <span className="text-[15.5px] font-bold text-[var(--foreground)]">
              {currentMeta.label}
            </span>
          </div>
          <span className="text-[13px] font-bold text-[var(--accent)]">
            {currentMeta.index} / 4
          </span>
        </div>
        <div
          className="h-[3px] w-full overflow-hidden bg-[#f1f3f5]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`신고 진행률 ${currentMeta.index}단계 / 4단계`}
        >
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="mobile-app-body">

      {/* ==================== STEP 1: 신청자 · 재해 확인 ==================== */}
      {step === "applicant" && (
        <div key="step-applicant" className="toss-step-panel space-y-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="day-pill">
                {period.isOpen ? `신고기간 진행 중 · ${period.badgeText}` : "신고 기한 경과"}
              </span>
              <span className="text-[12px] font-medium text-[var(--muted)]">
                {formatShortDate(disaster.occurredAt)} 발생 ·{" "}
                {formatShortDate(disaster.reportingDeadline)}까지
              </span>
            </div>
            <h1 className="screen-title leading-[1.35]">
              {profile.name}님, {guide.label} 피해 신고를
              <br />
              시작할까요?
            </h1>
            <p className="support-text mt-1.5">
              등록해 두신 농가 정보를 불러왔어요. 맞는지 확인만 하시면 돼요.
            </p>
          </div>

          {disasters.length > 1 && (
            <Field label="신고할 재해 사건">
              <select
                className={inputClass}
                value={disaster.id}
                disabled={pending}
                onChange={(event) => {
                  photos.current.clear();
                  setPhotoCount(0);
                  setChecking(new Set());
                  setCheckStatuses({});
                  setSelectedSymptoms([]);
                  setDisasterId(Number(event.target.value));
                }}
              >
                {disasters.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {!period.isOpen && (
            <Notice>
              신고 기한({formatShortDate(disaster.reportingDeadline)})이 지났어요. 제출하면 기한 후
              자료로 표시돼요.
            </Notice>
          )}

          {/* 토스식 1탭 선택 카드: 본인 / 대리 신고 */}
          <div className="space-y-2.5">
            <p className="text-[14px] font-bold text-[var(--foreground)]">누가 신고하나요?</p>
            <div className="grid gap-2.5">
              <button
                type="button"
                aria-pressed={reporterRelation === "SELF"}
                onClick={() => setReporterRelation("SELF")}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                  reporterRelation === "SELF"
                    ? "border-[var(--accent)] bg-[var(--peach-bg)]"
                    : "border-[var(--line)] bg-[var(--fill)] hover:bg-[var(--fill-soft)]"
                }`}
              >
                <div>
                  <strong className="block text-[15.5px] font-bold text-[var(--foreground)]">
                    본인이 직접 신고해요
                  </strong>
                  <span className="mt-0.5 block text-[12.5px] text-[var(--muted)]">
                    {profile.name} · 세대주 · {profile.phone}
                  </span>
                </div>
                {reporterRelation === "SELF" && (
                  <FigmaIcon name="icon-check-green" size={20} />
                )}
              </button>

              <button
                type="button"
                aria-pressed={reporterRelation === "PROXY"}
                onClick={() => setReporterRelation("PROXY")}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                  reporterRelation === "PROXY"
                    ? "border-[var(--accent)] bg-[var(--peach-bg)]"
                    : "border-[var(--line)] bg-[var(--fill)] hover:bg-[var(--fill-soft)]"
                }`}
              >
                <div>
                  <strong className="block text-[15.5px] font-bold text-[var(--foreground)]">
                    대리로 신고해요
                  </strong>
                  <span className="mt-0.5 block text-[12.5px] text-[var(--muted)]">
                    가족 · 이/통장 · 이웃이 대신 작성
                  </span>
                </div>
                {reporterRelation === "PROXY" && (
                  <FigmaIcon name="icon-check-green" size={20} />
                )}
              </button>
            </div>

            {reporterRelation === "PROXY" && (
              <div className="space-y-2.5 rounded-2xl border border-[#ffd8bf] bg-[#fff8f3] p-4">
                <p className="text-[12.5px] font-semibold text-[#9a3412]">
                  대리 신고 시 신고자 성명 · 연락처 · 소유자와의 관계를 입력해 주세요.
                </p>
                <div className="grid gap-2.5">
                  <input
                    type="text"
                    value={proxyName}
                    onChange={(e) => setProxyName(e.target.value)}
                    placeholder="신고자 성명*"
                    className={inputClass}
                  />
                  <input
                    type="tel"
                    value={proxyPhone}
                    onChange={(e) => setProxyPhone(e.target.value)}
                    placeholder="연락처*"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={proxyRelation}
                    onChange={(e) => setProxyRelation(e.target.value)}
                    placeholder="관계 (예: 자녀)"
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 자동 확인된 농가 기본정보 요약 */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--fill)] p-4">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[13.5px] font-bold text-[var(--foreground)]">
                자동 불러온 농가 기본정보
              </strong>
              <span className="rounded-full bg-[#edfaf6] px-2.5 py-0.5 text-[11px] font-bold text-[#075445]">
                실명·통장 확인 완료
              </span>
            </div>
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[var(--muted)]">피해자 · 경영체</dt>
                <dd className="font-semibold text-[var(--foreground)]">
                  {profile.name} ·{" "}
                  {profile.registryLinked ? "농업경영체 등록(일치)" : "직접 등록 농가"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[var(--muted)]">지급통장</dt>
                <dd className="font-semibold text-[var(--foreground)]">
                  {profile.bankName} {profile.accountNumber}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[var(--muted)]">개인정보 동의</dt>
                <dd className="font-semibold text-[#075445]">필수 동의 완료 (30년 보관)</dd>
              </div>
            </dl>
          </div>

          <div className="mobile-app-cta">
            <button
              type="button"
              disabled={!proxyReady}
              onClick={() => setStep("farmland")}
              className="design-button primary"
            >
              {proxyReady ? "맞아요, 다음으로" : "대리 신고자 성명과 연락처를 입력해 주세요"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 2: 피해 농지 선택 ==================== */}
      {step === "farmland" && (
        <div key="step-farmland" className="toss-step-panel space-y-4">
          <div>
            <h1 className="screen-title">어느 밭에 피해가 생겼나요?</h1>
            <p className="support-text mt-1">
              피해가 발생한 내 밭을 선택하면 주소·작물·면적이 자동으로 채워져요.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-white p-4">
            {farmlandMode === "registered" ? (
              <>
                <FarmlandPicker
                  directory={farmland}
                  selectedId={selectedParcelId}
                  disabled={pending}
                  onSelect={(parcel) => setSelectedParcelId(parcel.id)}
                />
                <button
                  type="button"
                  onClick={() => setFarmlandMode("manual")}
                  className="design-button full text-[14px]"
                >
                  목록에 없는 밭 직접 입력하기
                </button>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-[var(--foreground)]">
                    농지 정보 직접 입력
                  </h2>
                  {parcels.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFarmlandMode("registered")}
                      className="cursor-pointer text-[12.5px] font-bold text-[var(--accent)] hover:underline"
                    >
                      등록된 내 밭에서 고르기
                    </button>
                  )}
                </div>
                <Field label="농지 주소 (지번 기준)*">
                  <input
                    type="text"
                    value={manualLocation}
                    onChange={(e) => setManualLocation(e.target.value)}
                    placeholder="예: 제주특별자치도 서귀포시 남원읍 남원리 123-4"
                    className={inputClass}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="권역 (읍·면·동)">
                    <input
                      type="text"
                      list="new-report-regions"
                      value={manualRegion}
                      onChange={(e) => setManualRegion(e.target.value)}
                      placeholder="예: 남원읍"
                      className={inputClass}
                    />
                    <datalist id="new-report-regions">
                      {REGION_OPTIONS.map((region) => (
                        <option key={region} value={region} />
                      ))}
                    </datalist>
                  </Field>
                  <Field label="작물명*">
                    <input
                      type="text"
                      value={manualCropType}
                      onChange={(e) => setManualCropType(e.target.value)}
                      placeholder="예: 노지감귤"
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Field label="전체 경작 면적 (㎡, 선택)">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    value={manualAreaM2}
                    onChange={(e) => setManualAreaM2(e.target.value)}
                    placeholder="예: 3300"
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
          </div>

          <div className="mobile-app-cta">
            <button
              type="button"
              disabled={!canProceedFromFarmland}
              onClick={() => setStep("details")}
              className="design-button primary"
            >
              {canProceedFromFarmland
                ? `${selectedSummaryTitle} 선택하고 다음으로`
                : "피해가 난 내 밭을 먼저 선택해 주세요"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 3: 피해 증상 · 추정 면적 (선택) ==================== */}
      {step === "details" && (
        <div key="step-details" className="toss-step-panel space-y-5">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--peach-soft)] px-3 py-1 text-[12px] font-bold text-[var(--active)]">
              <span>{selectedSummaryTitle}</span>
              <span>·</span>
              <span>{selectedCropLabel}</span>
            </div>
            <h1 className="screen-title">어떤 피해가 보이나요?</h1>
            <p className="support-text mt-1">
              정확히 몰라도 괜찮아요. 대략 고르거나 바로 사진을 올려도 AI가 함께 정리해 드려요.
            </p>
          </div>

          {/* 1탭 피해 증상 선택 칩 */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <strong className="text-[14.5px] font-bold text-[var(--foreground)]">
                눈에 보이는 피해 증상
              </strong>
              <span className="text-[12px] text-[var(--muted)]">여러 개 선택 · 선택 사항</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {guide.symptoms.map((symptom) => {
                const active = selectedSymptoms.includes(symptom);
                return (
                  <button
                    key={symptom}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSymptom(symptom)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2.5 text-[14px] font-semibold transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--peach-soft)] text-[var(--active)]"
                        : "border-[var(--line-strong)] bg-white text-[var(--foreground-2)] hover:bg-[var(--fill)]"
                    }`}
                  >
                    {active && <CheckMarkSvg size={14} />}
                    <span>{symptom}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 대략적인 피해 면적 (빠른 비율 1탭 + 직접 입력) */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <strong className="text-[14.5px] font-bold text-[var(--foreground)]">
                대략 얼마나 상했나요?
              </strong>
              <span className="text-[12px] text-[var(--muted)]">농민 추정 · 모르면 비워두기</span>
            </div>

            {cultivationM2 != null && cultivationM2 > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "약 30%", ratio: 0.3 },
                  { label: "약 50%", ratio: 0.5 },
                  { label: "약 70%", ratio: 0.7 },
                ].map((preset) => {
                  const presetVal = String(Math.round((cultivationM2 * preset.ratio) / 10) * 10);
                  const active = estimatedAreaM2 === presetVal;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyRatioPreset(preset.ratio)}
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--peach-soft)] text-[var(--active)]"
                          : "border-[var(--line)] bg-[var(--fill)] text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]"
                      }`}
                    >
                      <strong className="block text-[14px] font-bold">{preset.label}</strong>
                      <span className="text-[11.5px] text-[var(--muted)]">
                        약 {Number(presetVal).toLocaleString("ko-KR")}㎡
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="relative flex items-center">
              <input
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                value={estimatedAreaM2}
                onChange={(e) => setEstimatedAreaM2(e.target.value)}
                placeholder="예: 1000 (모르면 비워 두세요)"
                className={`${inputClass} pr-12`}
              />
              <span className="pointer-events-none absolute right-4 text-[14px] font-semibold text-[var(--muted)]">
                ㎡
              </span>
            </div>
            <p className="text-[12px] text-[var(--subtle)]">
              농민 추정값으로 따로 기록되며, 정확한 피해 면적은 현장조사에서 확인해요.
            </p>
          </div>

          {/* 한 줄 설명 (음성 입력 + 증상 자동 선택 연동) */}
          <VoiceDescriptionField
            label="피해 상황 설명"
            hint="선택 · 말로 입력하면 증상도 함께 골라드려요"
            rows={2}
            value={description}
            onValueChange={setDescription}
            includeName={false}
            placeholder={guide.voicePlaceholder}
            allowedSymptoms={guide.symptoms}
            onAutoSymptoms={(matched) =>
              setSelectedSymptoms((prev) => Array.from(new Set([...prev, ...matched])))
            }
          />

          <div className="mobile-app-cta">
            <button
              type="button"
              onClick={() => setStep("photos")}
              className="design-button primary"
            >
              피해 사진 올리기로 넘어가기
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedSymptoms([]);
                setEstimatedAreaM2("");
                setDescription("");
                setStep("photos");
              }}
              className="design-button ghost"
            >
              모르겠어요, 사진부터 올릴게요
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 4: 사진 첨부 · AI 확인 ==================== */}
      <div className={step === "photos" ? "toss-step-panel space-y-4" : "hidden"}>
        <div>
          <h1 className="screen-title">사유재산 피해신고 · 사진 올리기</h1>
          <p className="support-text mt-1">
            등록된 농가 정보와 AI 사진 분석으로 초안을 만들어요. 제출 전에 내용을 확인할 수 있어요.
          </p>
        </div>

        {/* 1~3단계 입력 요약 배너 */}
        <details className="rounded-xl bg-[#f4f6f8] p-3">
          <summary className="cursor-pointer text-sm font-bold">기본정보 자동 입력</summary>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <span className="block text-[11.5px] font-bold text-[var(--accent)]">
                입력한 신고 정보 · {disaster.name}
              </span>
              <strong className="block text-[14.5px] font-bold text-[var(--foreground)]">
                {selectedParcel || manualLocation.trim()
                  ? [selectedSummaryTitle, selectedCropLabel].filter(Boolean).join(" · ")
                  : "농지 미선택 (초안에서 보완 가능)"}
              </strong>
              <p className="text-[12.5px] text-[var(--muted)]">
                {[
                  selectedSummaryDetail,
                  selectedSymptoms.length > 0 ? `증상: ${selectedSymptoms.join(", ")}` : null,
                  estimatedAreaM2.trim()
                    ? `추정 피해 ${Number(estimatedAreaM2).toLocaleString("ko-KR")}㎡`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "세부 증상은 사진 분석 후 초안에서 확인할 수 있어요."}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-1.5">
              <button type="button" onClick={() => setStep("applicant")} disabled={pending} className="design-button">
                재해 사건·신고인 확인
              </button>
              <button
                type="button"
                onClick={() => setStep("farmland")}
                disabled={pending}
                className="cursor-pointer rounded-lg border border-[var(--line-strong)] bg-white px-2.5 py-1 text-[12px] font-bold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)]"
              >
                농지 변경
              </button>
              <button
                type="button"
                onClick={() => setStep("details")}
                disabled={pending}
                className="cursor-pointer rounded-lg border border-[var(--line-strong)] bg-white px-2.5 py-1 text-[12px] font-bold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)]"
              >
                증상 수정
              </button>
            </div>
          </div>
        </details>
        {!period.isOpen && <Notice>신고 기한({formatShortDate(disaster.reportingDeadline)})이 지났어요. 제출하면 기한 후 자료로 표시돼요.</Notice>}
        <section id="guided-photos" className="grid gap-3.5" aria-label="촬영 대상별 사진">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-heading">촬영 대상별 사진</h2>
            <Link href={`/camera-guide?returnTo=${encodeURIComponent(cameraGuideReturnTo)}`}
              className="rounded-xl bg-[#eef4ff] px-3 py-1.5 text-[13px] font-bold text-[#16468b]">AI 촬영 가이드</Link>
          </div>
          <p className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-[#a34406]">
            <span aria-live="polite">{photoCount} / {subjects.length}장 첨부</span>
            {suitableCount > 0 && <span className="text-[#075445]">AI 적합 {suitableCount}장</span>}
          </p>
          <p className="text-[14px] text-[#4d5661]">안전한 위치에서 사진을 한 장 이상 선택해 주세요.</p>
          <div key={disaster.id} className="grid gap-3">
            {subjects.map((subject) => (
              <CameraGuideView
                key={subject}
                subject={subject}
                disasterEventId={disaster.id}
                disabled={pending}
                onPhoto={(photo) => {
                  if (photo) photos.current.set(subject, photo);
                  else photos.current.delete(subject);
                  setPhotoCount(photos.current.size);
                }}
                onChecking={(active) =>
                  setChecking((current) => {
                    const next = new Set(current);
                    if (active) next.add(subject);
                    else next.delete(subject);
                    return next;
                  })
                }
                onStatusChange={(status) =>
                  setCheckStatuses((current) => {
                    const next = { ...current };
                    if (status) next[subject] = status;
                    else delete next[subject];
                    return next;
                  })
                }
              />
            ))}
          </div>
        </section>

        {state?.error && <Notice tone="red">{state.error}</Notice>}
        <div className="mobile-app-cta">
          <button
            type="submit"
            className="design-button primary w-full"
            disabled={pending || photoCount === 0 || checking.size > 0}
          >
            {pending
              ? "신고 초안을 만드는 중입니다"
              : checking.size > 0
                ? "사진 확인 중입니다"
                : "신고 초안 만들기"}
          </button>
        </div>
      </div>
      </div>
    </form>
  );
}

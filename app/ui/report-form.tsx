"use client";

import Link from "next/link";
import { useActionState, useCallback, useRef, useState } from "react";

import { CameraGuideView, type SelectedPhoto } from "../camera-guide/camera-guide-view";
import { createReport } from "../actions";
import { getDisasterFormConfig, getReportingPeriodStatus } from "../lib/disaster-forms";
import type { FarmerProfile } from "../lib/farmer-profile";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject } from "../lib/photo-check";
import { M2_PER_PYEONG, formatArea, formatShortDate, toPyeong } from "../lib/format";
import { maskAccount } from "../lib/banks";
import { REGION_OPTIONS } from "../lib/labels";
import type { Disaster, FarmlandDirectory } from "../lib/types";
import { CheckMarkSvg } from "./agency-emblem";
import { FormAiProgress } from "./ai-progress-overlay";
import { FarmlandPicker } from "./farmland-picker";
import { FigmaIcon } from "./figma-icon";
import { Field, Notice, inputClass } from "./parts";
import { PhotoTipsSheet } from "./photo-tips-sheet";
import { VoiceDescriptionField } from "./voice-description-field";

export type WizardStep = "applicant" | "farmland" | "details" | "photos";

type AreaChoice = "r30" | "r50" | "r70" | "custom" | "unknown";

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
  const [proxyRelationCustom, setProxyRelationCustom] = useState(false);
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
  const [otherOpen, setOtherOpen] = useState(false);
  const [otherSymptom, setOtherSymptom] = useState("");
  const [estimatedAreaM2, setEstimatedAreaM2] = useState("");
  const [areaChoice, setAreaChoice] = useState<AreaChoice | null>(null);
  // 직접 입력: 농민은 평으로 말하는 경우가 많아 평을 기본으로 둔다. 저장은 항상 ㎡
  const [customUnit, setCustomUnit] = useState<"pyeong" | "m2">("pyeong");
  const [customValue, setCustomValue] = useState("");
  const [description, setDescription] = useState("");

  // Step 4: 촬영 대상별 사진
  const photos = useRef(new Map<GuidedPhotoSubject, SelectedPhoto>());
  const [photoCount, setPhotoCount] = useState(0);
  // 사진은 한 화면에 한 장씩 받는다. 모든 칸은 그대로 두고 지금 칸만 보여 준다
  const [photoIndex, setPhotoIndex] = useState(0);
  const [tipsOpen, setTipsOpen] = useState(false);
  const closeTips = useCallback(() => setTipsOpen(false), []);
  const [takenSubjects, setTakenSubjects] = useState<Set<string>>(new Set());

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

  const selectedParcel = parcels.find((item) => item.id === selectedParcelId);
  const cultivationM2 =
    farmlandMode === "registered"
      ? selectedParcel?.cultivationAreaM2 ?? null
      : manualAreaM2.trim()
        ? Number(manualAreaM2)
        : null;

  const proxyReady =
    reporterRelation === "SELF" ||
    Boolean(proxyName.trim() && proxyPhone.replace(/\D/g, "").length >= 10);
  const manualReady = Boolean(manualLocation.trim() && manualCropType.trim());
  const canProceedFromFarmland =
    farmlandMode === "registered" ? Boolean(selectedParcel) : manualReady;

  const currentMeta = STEP_META[step];
  const progressPct =
    step === "photos" && subjects.length > 0
      ? 75 + Math.round((25 * (photoIndex + 1)) / subjects.length)
      : currentMeta.index * 25;

  const selectedSummaryTitle =
    farmlandMode === "registered" && selectedParcel
      ? selectedParcel.name
      : manualLocation.trim() || "직접 입력 농지";
  const selectedCropLabel =
    farmlandMode === "registered" && selectedParcel
      ? selectedParcel.cropType
      : manualCropType.trim() || "작물";

  function toggleSymptom(symptom: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((item) => item !== symptom) : [...prev, symptom],
    );
  }

  const hasCultivation = cultivationM2 != null && cultivationM2 > 0;
  const ratioArea = (ratio: number) =>
    hasCultivation ? Math.round((cultivationM2! * ratio) / 10) * 10 : null;
  const areaOptions: { id: AreaChoice; label: string; sub?: string; ratio?: number }[] = [
    ...(hasCultivation
      ? [
          { id: "r30" as const, label: "30% 정도", ratio: 0.3 },
          { id: "r50" as const, label: "절반 정도", ratio: 0.5 },
          { id: "r70" as const, label: "70% 정도", ratio: 0.7 },
        ].map((item) => ({
          ...item,
          sub: `약 ${ratioArea(item.ratio)!.toLocaleString("ko-KR")}㎡ (${toPyeong(ratioArea(item.ratio))!.toLocaleString("ko-KR")}평)`,
        }))
      : []),
    { id: "custom", label: "면적을 직접 적을게요" },
    { id: "unknown", label: "잘 모르겠어요", sub: "현장조사에서 확인해요" },
  ];

  function applyCustom(raw: string, unit: "pyeong" | "m2") {
    setCustomValue(raw);
    const n = Number(raw);
    if (!raw.trim() || !Number.isFinite(n) || n <= 0) {
      setEstimatedAreaM2("");
      return;
    }
    const m2 = unit === "pyeong" ? Math.round(n * M2_PER_PYEONG) : n;
    setEstimatedAreaM2(String(m2));
  }

  function switchUnit(unit: "pyeong" | "m2") {
    if (unit === customUnit) return;
    setCustomUnit(unit);
    // 이미 적은 값은 같은 면적이 되도록 새 단위로 바꿔 보여 준다
    const m2 = Number(estimatedAreaM2);
    if (estimatedAreaM2 && Number.isFinite(m2) && m2 > 0) {
      setCustomValue(String(unit === "pyeong" ? Math.round(m2 / M2_PER_PYEONG) : m2));
    }
  }

  const customM2 = Number(estimatedAreaM2) || 0;
  const customOverTotal = hasCultivation && customM2 > cultivationM2!;

  function chooseArea(id: AreaChoice) {
    setAreaChoice(id);
    const option = areaOptions.find((item) => item.id === id);
    if (option?.ratio != null) setEstimatedAreaM2(String(ratioArea(option.ratio)));
    else if (id === "unknown") setEstimatedAreaM2("");
    else if (id === "custom" && areaChoice !== "custom") {
      setCustomValue("");
      setEstimatedAreaM2("");
    }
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
      {otherOpen && otherSymptom.trim() && (
        <input type="hidden" name="otherSymptoms" value={otherSymptom.trim()} />
      )}

      {/* 네이티브 모바일 앱 단일 상단 바 + 풀폭 3px 진행률 바 */}
      <div className="mobile-app-bar">
        <div className="mobile-app-bar-inner relative">
          <div className="flex w-9 items-center">
            {currentMeta.prev ? (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  step === "photos" && photoIndex > 0
                    ? setPhotoIndex(photoIndex - 1)
                    : setStep(currentMeta.prev!)
                }
                aria-label="이전 단계"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--foreground)] transition hover:bg-[var(--fill)]"
              >
                <FigmaIcon name="icon-arrow-left" size={22} />
              </button>
            ) : (
              <Link
                href="/farmer"
                aria-label="신고자 홈으로"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--foreground)] transition hover:bg-[var(--fill)]"
              >
                <FigmaIcon name="icon-arrow-left" size={22} />
              </Link>
            )}
          </div>
          <span className="pointer-events-none absolute inset-x-0 text-center text-[16px] font-bold text-[var(--foreground)]">
            {currentMeta.label}
          </span>
          <span className="sr-only">
            {currentMeta.index}단계 / 4단계
          </span>
          <div className="w-9" aria-hidden="true" />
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
              등록된 정보로 신고서를 채워 드려요. 누가 신고하는지만 골라 주세요.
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
                  setTakenSubjects(new Set());
                  setPhotoIndex(0);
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

          {/* 본인 / 대리 신고: 라디오 카드 */}
          <div className="space-y-2.5" role="radiogroup" aria-label="누가 신고하나요?">
            <p className="text-[15px] font-bold text-[var(--foreground)]">누가 신고하나요?</p>
            {(
              [
                {
                  value: "SELF",
                  title: "본인이 신고해요",
                  sub: `${profile.name} · ${profile.phone}`,
                },
                {
                  value: "PROXY",
                  title: "다른 사람이 대신 신고해요",
                  sub: "가족, 이장·통장, 이웃이 대신 작성할 때",
                },
              ] as const
            ).map((option) => {
              const active = reporterRelation === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setReporterRelation(option.value)}
                  className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--peach-bg)] shadow-[0_0_0_1px_var(--accent)]"
                      : "border-[var(--line)] bg-white hover:bg-[var(--fill)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${
                      active ? "border-[var(--accent)]" : "border-[#c9cfd6]"
                    }`}
                  >
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-[16px] font-bold text-[var(--foreground)]">
                      {option.title}
                    </strong>
                    <span className="mt-0.5 block text-[13px] text-[var(--muted)]">{option.sub}</span>
                  </span>
                </button>
              );
            })}

            {reporterRelation === "PROXY" && (
              <div className="space-y-6 pt-3">
                <ProxyField label="대신 신고하는 분 이름">
                  <input
                    type="text"
                    value={proxyName}
                    onChange={(e) => setProxyName(e.target.value)}
                    placeholder="이름"
                    autoComplete="name"
                    autoFocus
                    className={proxyInputClass}
                  />
                </ProxyField>
                <ProxyField label="연락처" hint="신고 진행 상황을 이 번호로 알려 드려요">
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={proxyPhone}
                    onChange={(e) => setProxyPhone(formatPhone(e.target.value))}
                    placeholder="010-0000-0000"
                    autoComplete="tel"
                    className={proxyInputClass}
                  />
                </ProxyField>
                <div>
                  <p className="text-[13px] font-semibold text-[var(--muted)]">
                    {profile.name}님과의 관계 <span className="font-normal text-[var(--subtle)]">(선택)</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {PROXY_RELATIONS.map((relation) => {
                      const active =
                        relation === "직접 입력"
                          ? proxyRelationCustom
                          : !proxyRelationCustom && proxyRelation === relation;
                      return (
                        <button
                          key={relation}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            if (relation === "직접 입력") {
                              setProxyRelationCustom(true);
                              setProxyRelation("");
                            } else {
                              setProxyRelationCustom(false);
                              setProxyRelation(active ? "" : relation);
                            }
                          }}
                          className={`cursor-pointer rounded-full px-4 py-2.5 text-[15px] font-semibold transition ${
                            active
                              ? "bg-[var(--foreground)] text-white"
                              : "bg-[var(--fill)] text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]"
                          }`}
                        >
                          {relation}
                        </button>
                      );
                    })}
                  </div>
                  {proxyRelationCustom && (
                    <input
                      type="text"
                      value={proxyRelation}
                      onChange={(e) => setProxyRelation(e.target.value)}
                      placeholder="예: 조카"
                      autoFocus
                      className={`${proxyInputClass} mt-3`}
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 신고서에 자동으로 들어갈 정보. 계좌번호는 가려서 보여 준다 */}
          <section aria-label="신고서에 들어갈 정보" className="rounded-2xl border border-[var(--line)] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-bold text-[var(--foreground)]">신고서에 들어갈 정보</h2>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#1b7a3e]">
                <FigmaIcon name="icon-check-green" size={14} />
                본인 확인 완료
              </span>
            </div>
            <dl className="mt-3 divide-y divide-[var(--line)] text-[14px]">
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-[var(--muted)]">피해 농가</dt>
                <dd className="text-right font-semibold text-[var(--foreground)]">
                  {profile.name}
                  {profile.registryLinked ? " · 농업경영체 등록" : ""}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-[var(--muted)]">지원금 받을 계좌</dt>
                <dd className="text-right font-semibold text-[var(--foreground)]">
                  {profile.bankName} {maskAccount(profile.accountNumber)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 pt-2.5">
                <dt className="shrink-0 text-[var(--muted)]">개인정보 동의</dt>
                <dd className="text-right font-semibold text-[var(--foreground)]">동의 완료</dd>
              </div>
            </dl>
          </section>

          <div className="mobile-app-cta">
            <button
              type="button"
              disabled={!proxyReady}
              onClick={() => setStep("farmland")}
              className="design-button primary"
            >
              {proxyReady ? "다음" : "대신 신고하는 분의 이름과 연락처를 적어 주세요"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 2: 피해 농지 선택 ==================== */}
      {step === "farmland" && (
        <div key="step-farmland" className="toss-step-panel space-y-4">
          <div>
            <h1 className="screen-title">어디에 피해가 생겼나요?</h1>
            <p className="support-text mt-1">
              등록된 농지·시설을 고르면 주소와 면적이 자동으로 채워져요.
            </p>
          </div>

          <div className="space-y-3">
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
                  onClick={() => {
                    setSelectedParcelId(undefined);
                    setFarmlandMode("manual");
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--line-strong)] px-4 py-3.5 text-[14.5px] font-bold text-[var(--foreground-2)] transition hover:bg-[var(--fill)]"
                >
                  <span aria-hidden="true" className="text-[18px] leading-none">+</span>
                  목록에 없는 곳 직접 입력하기
                </button>
              </>
            ) : (
              <div className="space-y-3.5 rounded-2xl border border-[var(--line)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-[var(--foreground)]">
                    직접 입력
                  </h2>
                  {parcels.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFarmlandMode("registered")}
                      className="cursor-pointer text-[12.5px] font-bold text-[var(--accent)] hover:underline"
                    >
                      등록된 곳에서 고르기
                    </button>
                  )}
                </div>
                <Field label="주소 (지번) *">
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
                  <Field label="작물·품목 *">
                    <input
                      type="text"
                      value={manualCropType}
                      onChange={(e) => setManualCropType(e.target.value)}
                      placeholder="예: 노지감귤"
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Field label="전체 면적 (㎡, 선택)">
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
                ? "다음"
                : farmlandMode === "manual"
                  ? "주소와 작물·품목을 적어 주세요"
                  : "피해가 생긴 곳을 골라 주세요"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 3: 피해 증상 · 추정 면적 (선택) ==================== */}
      {step === "details" && (
        <div key="step-details" className="toss-step-panel space-y-8">
          <div>
            <p className="text-[14px] font-semibold text-[var(--muted)]">
              {selectedSummaryTitle} · {selectedCropLabel}
            </p>
            <h1 className="screen-title mt-1">어떤 피해를 입었나요?</h1>
            <p className="support-text mt-1">아는 만큼만 골라 주세요. 모두 건너뛰어도 돼요.</p>
          </div>

          {/* 증상: 여러 개 고르는 칩 */}
          <section className="space-y-3" aria-labelledby="symptom-heading">
            <h2 id="symptom-heading" className="text-[17px] font-bold text-[var(--foreground)]">
              보이는 증상
              <span className="ml-1.5 text-[13px] font-medium text-[var(--subtle)]">여러 개 선택</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {guide.symptoms.map((symptom) => {
                const active = selectedSymptoms.includes(symptom);
                return (
                  <button
                    key={symptom}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSymptom(symptom)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-[15px] font-semibold transition ${
                      active
                        ? "bg-[var(--foreground)] text-white"
                        : "bg-[var(--fill)] text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]"
                    }`}
                  >
                    {active && <CheckMarkSvg size={14} />}
                    {symptom}
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={otherOpen}
                aria-expanded={otherOpen}
                onClick={() => setOtherOpen((open) => !open)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-[15px] font-semibold transition ${
                  otherOpen
                    ? "bg-[var(--foreground)] text-white"
                    : "bg-[var(--fill)] text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]"
                }`}
              >
                {otherOpen && <CheckMarkSvg size={14} />}
                기타
              </button>
            </div>
            {otherOpen && (
              <label className="block pt-1">
                <span className="sr-only">기타 증상</span>
                <input
                  type="text"
                  value={otherSymptom}
                  onChange={(e) => setOtherSymptom(e.target.value)}
                  placeholder="어떤 증상인지 적어 주세요 (예: 열매 갈라짐)"
                  autoFocus
                  className="block w-full border-0 border-b-2 border-[var(--line-strong)] bg-transparent px-0 py-2 text-[17px] font-semibold text-[var(--foreground)] outline-none transition placeholder:font-normal placeholder:text-[#c9cfd6] focus:border-[var(--accent)]"
                />
              </label>
            )}
          </section>

          {/* 피해 범위: 한 줄씩 고르는 목록. 직접 입력은 고를 때만 펼친다 */}
          <section className="space-y-3" aria-labelledby="area-heading">
            <h2 id="area-heading" className="text-[17px] font-bold text-[var(--foreground)]">
              전체 중 얼마나 상했나요?
            </h2>
            <div className="overflow-hidden rounded-2xl border border-[var(--line)]" role="radiogroup" aria-labelledby="area-heading">
              {areaOptions.map((option, index) => {
                const active = areaChoice === option.id;
                return (
                  <div key={option.id} className={index > 0 ? "border-t border-[var(--line)]" : ""}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => chooseArea(option.id)}
                      className={`flex w-full cursor-pointer items-center gap-3 px-4 py-4 text-left transition ${
                        active ? "bg-[var(--peach-bg)]" : "bg-white hover:bg-[var(--fill)]"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[16px] font-bold text-[var(--foreground)]">
                          {option.label}
                        </span>
                        {option.sub && (
                          <span className="mt-0.5 block text-[13px] text-[var(--muted)]">{option.sub}</span>
                        )}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${
                          active ? "border-[var(--accent)]" : "border-[#c9cfd6]"
                        }`}
                      >
                        {active && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
                      </span>
                    </button>
                    {option.id === "custom" && active && (
                      <div className="bg-[var(--peach-bg)] px-4 pb-4">
                        <div className="flex items-center gap-2 border-b-2 border-[var(--accent)] pb-1.5">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            inputMode="decimal"
                            autoFocus
                            aria-label={`피해 면적 (${customUnit === "pyeong" ? "평" : "제곱미터"})`}
                            value={customValue}
                            onChange={(e) => applyCustom(e.target.value, customUnit)}
                            placeholder="0"
                            className="min-w-0 flex-1 bg-transparent text-[26px] font-bold text-[var(--foreground)] outline-none placeholder:text-[#c9cfd6]"
                          />
                          <div
                            className="inline-flex shrink-0 self-center rounded-xl bg-white p-1 shadow-[0_0_0_1px_var(--line)]"
                            role="radiogroup"
                            aria-label="면적 단위"
                          >
                            {(["pyeong", "m2"] as const).map((unit) => (
                              <button
                                key={unit}
                                type="button"
                                role="radio"
                                aria-checked={customUnit === unit}
                                onClick={() => switchUnit(unit)}
                                className={`cursor-pointer rounded-lg px-3 py-1 text-[15px] font-bold transition ${
                                  customUnit === unit
                                    ? "bg-[var(--foreground)] text-white"
                                    : "text-[var(--muted)]"
                                }`}
                              >
                                {unit === "pyeong" ? "평" : "㎡"}
                              </button>
                            ))}
                          </div>
                        </div>
                        <p
                          className={`mt-2 text-[13.5px] font-semibold ${
                            customOverTotal ? "text-[#c2410c]" : "text-[var(--foreground-2)]"
                          }`}
                          aria-live="polite"
                        >
                          {customM2 > 0
                            ? customUnit === "pyeong"
                              ? `약 ${customM2.toLocaleString("ko-KR")}㎡`
                              : `약 ${toPyeong(customM2)!.toLocaleString("ko-KR")}평`
                            : "1평은 약 3.3㎡예요"}
                          {customOverTotal &&
                            ` · 전체 면적(${formatArea(cultivationM2!)})보다 커요`}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--subtle)]">
              {hasCultivation
                ? `전체 ${formatArea(cultivationM2!)} (${toPyeong(cultivationM2)!.toLocaleString("ko-KR")}평) 기준이에요. `
                : ""}
              신고자 추정으로 따로 남고, 정확한 면적은 현장조사에서 확인해요.
            </p>
          </section>

          {/* 한 줄 설명 (음성 입력 + 증상 자동 선택 연동) */}
          <VoiceDescriptionField
            label="더 알려 주실 내용"
            hint="마이크를 누르고 말해도 돼요"
            rows={3}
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
              {selectedSymptoms.length > 0 ||
              (otherOpen && otherSymptom.trim()) ||
              estimatedAreaM2.trim() ||
              description.trim()
                ? "다음"
                : "건너뛰고 사진 올리기"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 4: 사진 첨부 ==================== */}
      <div className={step === "photos" ? "toss-step-panel space-y-4" : "hidden"}>
        {/* 어디 신고인지: 누르면 농지 선택으로 돌아간다 */}
        <div className="flex items-center gap-2 text-[14px]">
          <span className="min-w-0 truncate font-semibold text-[var(--muted)]">
            {selectedParcel || manualLocation.trim()
              ? [selectedSummaryTitle, selectedCropLabel].filter(Boolean).join(" · ")
              : "피해 장소 미선택"}
          </span>
          <button
            type="button"
            onClick={() => setStep("farmland")}
            disabled={pending}
            className="shrink-0 cursor-pointer font-semibold text-[var(--foreground-2)] underline underline-offset-2"
          >
            변경
          </button>
        </div>

        <div>
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1" role="tablist" aria-label="사진 순서">
              {subjects.map((subject, index) => (
                <button
                  key={subject}
                  type="button"
                  role="tab"
                  aria-selected={index === photoIndex}
                  aria-label={`${index + 1}번째 사진${
                    takenSubjects.has(subject) ? ", 올림" : ""
                  }`}
                  onClick={() => {
                    if (index === photoIndex) return;
                    setPhotoIndex(index);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="group flex flex-1 cursor-pointer items-center py-2"
                >
                  <span
                    className={`w-full rounded-full transition-all ${
                      index === photoIndex ? "h-1.5" : "h-1 group-hover:h-1.5"
                    } ${
                      takenSubjects.has(subject)
                        ? "bg-[var(--accent)]"
                        : index === photoIndex
                          ? "bg-[var(--foreground)]"
                          : "bg-[#e5e8eb]"
                    } ${index === photoIndex || !takenSubjects.has(subject) ? "" : "opacity-50"}`}
                  />
                </button>
              ))}
            </div>
            <span className="shrink-0 text-[13px] font-bold text-[var(--muted)]">
              {Math.min(photoIndex + 1, subjects.length)} / {subjects.length}장
            </span>
          </div>
          <h1 className="screen-title mt-4">{PHOTO_PAGE_TITLE[subjects[photoIndex]] ?? "피해 사진을 올려 주세요"}</h1>
          <p className="support-text mt-1">{PHOTO_CHECK_GUIDE[subjects[photoIndex]]}</p>
        </div>
        {!period.isOpen && <Notice>신고 기한({formatShortDate(disaster.reportingDeadline)})이 지났어요. 제출하면 기한 후 자료로 표시돼요.</Notice>}
        <section id="guided-photos" className="grid gap-3.5" aria-label="촬영 대상별 사진">
          <div key={disaster.id} className="grid gap-3">
            {subjects.map((subject, index) => (
              <div key={subject} className={index === photoIndex ? "" : "hidden"}>
              <CameraGuideView
                hideHeading
                subject={subject}
                disabled={pending}
                onPhoto={(photo) => {
                  if (photo) photos.current.set(subject, photo);
                  else photos.current.delete(subject);
                  setPhotoCount(photos.current.size);
                  setTakenSubjects(new Set(photos.current.keys()));
                }}
              />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTipsOpen(true)}
            className="mx-auto inline-flex cursor-pointer items-center gap-1.5 py-2 text-[14.5px] font-semibold text-[var(--foreground-2)]"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.6 9.3a2.5 2.5 0 014.8.9c0 1.7-2.4 2.2-2.4 3.6" />
              <circle cx="12" cy="17" r="0.6" fill="currentColor" />
            </svg>
            어떻게 찍어야 하나요?
          </button>
        </section>
        <PhotoTipsSheet
          open={tipsOpen}
          subject={subjects[photoIndex] ?? subjects[0]}
          onClose={closeTips}
        />

        {state?.error && <Notice tone="red">{state.error}</Notice>}
        <div className="mobile-app-cta">
          {photoIndex < subjects.length - 1 ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setPhotoIndex(photoIndex + 1);
                window.scrollTo({ top: 0 });
              }}
              className={`design-button w-full ${
                takenSubjects.has(subjects[photoIndex]) ? "primary" : ""
              }`}
            >
              {takenSubjects.has(subjects[photoIndex]) ? "다음" : "이 사진은 건너뛸게요"}
            </button>
          ) : (
            <button
              type="submit"
              className="design-button primary w-full"
              disabled={pending || photoCount === 0}
            >
              {pending
                ? "신고 초안을 만드는 중입니다"
                : photoCount === 0
                  ? "사진을 1장 이상 올려 주세요"
                  : `사진 ${photoCount}장으로 신고 초안 만들기`}
            </button>
          )}
        </div>
      </div>
      </div>
    </form>
  );
}

const PROXY_RELATIONS = ["자녀", "배우자", "이장·통장", "이웃", "직접 입력"] as const;

/** 밑줄형 입력칸. 포커스되면 밑줄이 주황으로 바뀐다 */
const proxyInputClass =
  "block w-full border-0 border-b-2 border-[var(--line-strong)] bg-transparent px-0 py-2 text-[20px] font-semibold text-[var(--foreground)] outline-none transition placeholder:font-normal placeholder:text-[#c9cfd6] focus:border-[var(--accent)]";

function ProxyField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-[var(--muted)]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12.5px] text-[var(--subtle)]">{hint}</span>}
    </label>
  );
}

/** 숫자만 받아 010-1234-5678 꼴로 하이픈을 넣는다 */
function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
}

/** 사진 한 장씩 받는 화면의 제목. 무엇을 할지 동사로 말한다 */
const PHOTO_PAGE_TITLE: Partial<Record<GuidedPhotoSubject, string>> = {
  CLOSE_UP: "피해 부위를 가까이 찍어 주세요",
  WHOLE_TREE: "나무나 시설 전체를 찍어 주세요",
  FIELD_OVERVIEW: "농지 전체가 보이게 찍어 주세요",
  DAMAGE_ZONE: "피해 구역을 넓게 찍어 주세요",
};

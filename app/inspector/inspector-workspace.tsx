"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { deliverInspection } from "../actions";
import { formatArea, formatDamageQuantity, formatShortDate } from "../lib/format";
import { disasterLabel } from "../lib/labels";
import type { DamageQuantity, InspectionChecklistResult, Observation, Report } from "../lib/types";
import { EvidenceGrid } from "../ui/evidence-grid";
import { FigmaIcon } from "../ui/figma-icon";
import { ReportSteps } from "../ui/report-steps";
import { inspectorDraft } from "./draft-storage";

type InspectorStep =
  | "home"
  | "visit-detail"
  | "evidence-preview"
  | "farmland-check"
  | "farmland-mismatch"
  | "checklist"
  | "measurement"
  | "photos"
  | "photo-source"
  | "drafts"
  | "review"
  | "ledger-draft"
  | "submitted"
  | "results";

type CheckState = "있음" | "없음" | "확인 어려움";

const INSPECTOR_STEPS = ["현장 확인", "면적·사진", "검토"] as const;

const SYMPTOM_ITEMS = [
  { id: "scar", label: "감귤 표면 상처" },
  { id: "discolor", label: "과실 변색" },
  { id: "rot", label: "부패 의심 증상" },
  { id: "drop", label: "낙과 여부" },
] as const;

const OPTIONS: CheckState[] = ["있음", "없음", "확인 어려움"];

export function InspectorWorkspace({ report, visits, observations, disasterType, estimatedMinutes, finishedCount, idempotencyKey }: {
  report: Report | null;
  visits: Report[];
  observations: Observation[];
  disasterType?: string;
  estimatedMinutes?: number;
  finishedCount: number;
  idempotencyKey: string;
}) {
  const [step, setStep] = useState<InspectorStep>("home");
  const [lastActiveStep, setLastActiveStep] = useState<InspectorStep>("checklist");
  const [mismatchStatus, setMismatchStatus] = useState("확인 어려움");
  const [mismatchMemo, setMismatchMemo] = useState("");
  const [landCheck, setLandCheck] = useState<InspectionChecklistResult["value"]>(null);
  const [checks, setChecks] = useState<Partial<Record<string, CheckState>>>({});
  const [measuredArea, setMeasuredArea] = useState("");
  const [measurements, setMeasurements] = useState<Record<number, { value: string; unit: string }>>({});
  const [causality, setCausality] = useState("추가 확인 필요");
  const [exclusionStatus, setExclusionStatus] = useState<"미확인" | "해당 없음" | "제외 대상 해당">("미확인");
  const [insuranceStatus, setInsuranceStatus] = useState<"미확인" | "미가입 확인" | "가입 확인">("미확인");
  const [photos, setPhotos] = useState<{ file: File; url: string; revision: string }[]>([]);
  const [photoError, setPhotoError] = useState("");
  const [inspectorName, setInspectorName] = useState("");
  const [deliveryError, setDeliveryError] = useState("");
  const [draftError, setDraftError] = useState("");
  const [hasDraft, setHasDraft] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [pending, startTransition] = useTransition();
  const photoInput = useRef<HTMLInputElement>(null);
  const photoUrls = useRef(new Set<string>());
  const photosAttached = photos.length > 0;

  const crop = report?.cropType ?? "작물 미확인";
  const region = report?.region ?? "권역 미확인";
  const location = report?.location ?? "농지 위치 미확인";
  const caseName = [report?.region, report?.cropType].filter(Boolean).join(" ") || "농가 정보 미확인";
  const reportNumber = report?.reportNumber ?? "신고번호 미확인";
  const disaster = disasterType ? disasterLabel(disasterType) : "재해 정보 미확인";
  const cultivationArea = report?.cultivationAreaM2;
  const initial = observations.find(({ observationType }) => observationType === "INITIAL");
  const additional = observations.findLast(({ observationType }) => observationType === "FOLLOW_UP");
  const reportedArea = formatArea(report?.initialDamageAreaM2);
  const followUpArea = formatArea(additional?.estimatedDamageAreaM2);
  const areaComparison = additional ? `${reportedArea} → ${followUpArea}` : reportedArea;
  const itemResults = (report?.damageItems ?? []).map(({ itemNo, facilityName }) => {
    const measurement = measurements[itemNo];
    const inspectedQuantity: DamageQuantity | null = measurement?.value.trim() && measurement.unit.trim()
      ? { value: Number(measurement.value), unit: measurement.unit.trim() }
      : null;
    return { damageItemNo: itemNo, facilityName, inspectedQuantity, evidenceIds: [] };
  });
  const effectiveMeasured = measuredArea.trim() && Number.isFinite(Number(measuredArea)) ? Number(measuredArea) : null;
  const formattedMeasured = itemResults.length
    ? itemResults.map(({ facilityName, inspectedQuantity }) => `${facilityName} ${formatDamageQuantity(inspectedQuantity)}`).join(" · ")
    : formatArea(effectiveMeasured);
  const measuredRatePct = effectiveMeasured != null && cultivationArea ? `${(effectiveMeasured / cultivationArea * 100).toFixed(1)}%` : "미확인";
  const totalVisits = visits.length + finishedCount;

  useEffect(() => {
    const urls = photoUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function choosePhoto(camera: boolean) {
    const input = photoInput.current;
    if (!input) return;
    input.multiple = !camera;
    if (camera) input.setAttribute("capture", "environment");
    else input.removeAttribute("capture");
    input.click();
  }

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (files.length + photos.length > 3 || files.some((file) => !["image/jpeg", "image/png"].includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024)) {
      setPhotoError("JPEG 또는 PNG 사진을 한 장당 10MB 이하로 최대 3장까지 선택해 주세요.");
      return;
    }
    const selected = files.map((file) => {
      const url = URL.createObjectURL(file);
      photoUrls.current.add(url);
      return { file, url, revision: crypto.randomUUID() };
    });
    setPhotos((previous) => [...previous, ...selected]);
    setPhotoError("");
    setStep("photos");
  }

  function sendResult() {
    if (!report || !inspectorName.trim() || !photos.length) return;
    if (Object.values(measurements).some(({ value, unit }) => Boolean(value.trim()) !== Boolean(unit.trim()) || (value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0)))) {
      setDeliveryError("항목별 측정값과 단위를 함께 확인해 주세요.");
      return;
    }
    const symptomValues = { 있음: "CONFIRMED", 없음: "NOT_CONFIRMED", "확인 어려움": "UNABLE_TO_CONFIRM" } as const;
    const checklistResults: InspectionChecklistResult[] = [
      { itemId: "C-01", label: "농지와 작물 일치", value: landCheck, memo: mismatchMemo },
      { itemId: "C-02", label: "재해 관련성", value: "UNABLE_TO_CONFIRM", memo: causality },
      ...itemResults.map(({ damageItemNo, facilityName, inspectedQuantity }): InspectionChecklistResult => ({
        itemId: `C-03-${String(damageItemNo).padStart(2, "0")}`, label: facilityName, damageItemNo,
        value: inspectedQuantity ? "CONFIRMED" : null, measuredValue: inspectedQuantity?.value, measuredUnit: inspectedQuantity?.unit,
      })),
      { itemId: "C-04", label: "현장 사진", value: "CONFIRMED" },
      ...SYMPTOM_ITEMS.map(({ id, label }): InspectionChecklistResult => {
        const value = checks[id];
        return { itemId: id, label, value: value ? symptomValues[value] : null };
      }),
    ];
    const attachments = new FormData();
    attachments.set("idempotencyKey", idempotencyKey);
    photos.forEach(({ file, revision }, index) => {
      attachments.append("photo", file);
      attachments.set(`revision${index}`, revision);
    });
    setDeliveryError("");
    startTransition(async () => {
      const result = await deliverInspection(report.id, {
        inspectorName: inspectorName.trim(), checklistResults, inspectedDamageAreaM2: effectiveMeasured,
        relevanceNote: causality, itemResults: itemResults.map(({ damageItemNo, inspectedQuantity, evidenceIds }) => (
          { damageItemNo, inspectedQuantity, evidenceIds }
        )),
      }, attachments);
      if (result?.error) setDeliveryError(result.error);
      else {
        void inspectorDraft(report.id, { draft: null }).catch(() => undefined);
        setDelivered(true);
        setStep("submitted");
      }
    });
  }

  const showBottomNav = step === "home" || step === "drafts" || step === "results";

  const backTarget = (): InspectorStep | null => {
    switch (step) {
      case "visit-detail":
        return "home";
      case "evidence-preview":
        return "visit-detail";
      case "farmland-check":
        return "visit-detail";
      case "farmland-mismatch":
        return "farmland-check";
      case "checklist":
        return "farmland-check";
      case "measurement":
        return "checklist";
      case "photos":
        return "measurement";
      case "photo-source":
        return "photos";
      case "review":
        return "photos";
      case "ledger-draft":
        return "review";
      case "submitted":
        return "home";
      default:
        return null;
    }
  };

  const pageTitle = (() => {
    switch (step) {
      case "home":
        return "재해이음 · 현장조사";
      case "visit-detail":
        return "방문 정보";
      case "evidence-preview":
        return "신고 자료";
      case "farmland-check":
        return "농지 확인";
      case "farmland-mismatch":
        return "위치 확인 기록";
      case "checklist":
        return "현장 체크리스트";
      case "measurement":
        return "측정값 기록";
      case "photos":
        return "현장 사진";
      case "photo-source":
        return "현장 사진 추가";
      case "drafts":
        return "내 작업";
      case "review":
        return "현장 결과 미리보기";
      case "ledger-draft":
        return "조사대장 초안";
      case "submitted":
        return "결과 전달 완료";
      case "results":
        return "조사 결과";
    }
  })();

  const draftValues = { landCheck, mismatchStatus, mismatchMemo, checks, measuredArea, measurements, causality, exclusionStatus, insuranceStatus, inspectorName };

  async function goDrafts(from?: InspectorStep) {
    if (!report || delivered) {
      setStep("drafts");
      return;
    }
    setDraftError("");
    type Draft = typeof draftValues & { step: InspectorStep; photos: { file: File; revision: string }[] };
    try {
      if (from) {
        await inspectorDraft<Draft>(report.id, { draft: {
          ...draftValues,
          step: from,
          photos: photos.map(({ file, revision }) => ({ file, revision })),
        } });
        setLastActiveStep(from);
        setHasDraft(true);
      } else {
        const draft = await inspectorDraft<Draft>(report.id);
        setHasDraft(Boolean(draft));
        if (draft) {
          setLastActiveStep(draft.step);
          setLandCheck(draft.landCheck);
          setMismatchStatus(draft.mismatchStatus);
          setMismatchMemo(draft.mismatchMemo);
          setChecks(draft.checks);
          setMeasuredArea(draft.measuredArea);
          setMeasurements(draft.measurements);
          setCausality(draft.causality);
          setExclusionStatus(draft.exclusionStatus);
          setInsuranceStatus(draft.insuranceStatus);
          setInspectorName(draft.inspectorName);
          photoUrls.current.forEach((url) => URL.revokeObjectURL(url));
          photoUrls.current.clear();
          setPhotos(draft.photos.map((photo) => {
            const url = URL.createObjectURL(photo.file);
            photoUrls.current.add(url);
            return { ...photo, url };
          }));
        }
      }
    } catch {
      setDraftError("이 기기에서 임시저장 자료를 처리하지 못했어요.");
    }
    setStep("drafts");
  }

  const back = backTarget();

  return (
    <div className="min-h-dvh bg-[var(--krds-bg)] text-[var(--krds-text)]">
      <header className="design-header">
        <div className="farmer-width">
          {back ? (
            <div className="flex w-full items-center justify-between gap-2">
              <div className="brand-line">
                <button
                  type="button"
                  className="back-link cursor-pointer"
                  onClick={() => setStep(back)}
                  aria-label="이전 화면"
                >
                  <FigmaIcon name="icon-arrow-left" size={22} />
                </button>
                <span className="text-[17px] font-semibold">{pageTitle}</span>
              </div>
            </div>
          ) : (
            <Link href="/" className="brand-line">
              <span className="brand-symbol"><FigmaIcon name="brand" size={30} /></span>
              <span>{pageTitle}</span>
            </Link>
          )}
        </div>
      </header>

      <main className="farmer-width farmer-main">
        <input ref={photoInput} type="file" accept="image/jpeg,image/png" onChange={addPhotos} aria-label="현장 사진 파일" hidden />
        {photoError && (step === "photo-source" || step === "photos") && <p role="alert" className="krds-warn-box">{photoError}</p>}
        {/* 01 · 현장조사 홈 / 방문 목록 (91:88) */}
        {step === "home" && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-[var(--krds-blue-dark)]">
                현장조사 · 배정 현황
              </span>
              <Link href="/" className="farmer-role-chip" title="역할 선택으로 이동">
                조사원
              </Link>
            </div>

            <div>
              <h1 className="screen-title">오늘의 방문</h1>
              <p className="support-text">{region} · 오늘 조사 일정</p>
            </div>

            <div className="inspector-progress-card">
              <div className="flex items-center gap-2.5">
                <FigmaIcon name="icon-checklist-dark" size={22} />
                <strong className="text-[18px] font-bold">
                  {totalVisits}건 중 {finishedCount + Number(delivered)}건 완료
                </strong>
              </div>
              <div className="inspector-progress-track">
                <div
                  className="inspector-progress-fill"
                  style={{ width: `${totalVisits ? (finishedCount + Number(delivered)) / totalVisits * 100 : 0}%` }}
                />
              </div>
            </div>

            {report && !delivered ? (
            <section className="inspector-card">
              <div className="flex items-center justify-between">
                <span className="krds-pill blue gap-1.5">
                  <FigmaIcon name="icon-pin-blue" size={15} />
                  다음 방문
                </span>
                <span className="text-[14px] font-semibold text-[var(--krds-text-2)]">
                  예상 {estimatedMinutes == null ? "미확인" : `${estimatedMinutes}분`}
                </span>
              </div>
              <h2 className="text-[22px] font-bold">{caseName}</h2>
              <p className="text-[15px] font-semibold text-[var(--krds-blue-dark)]">
                {region} · {crop} · {disaster}
              </p>
              <p className="text-[13px] text-[var(--krds-muted)]">{reportNumber}</p>
              <button
                type="button"
                className="design-button blue-primary full mt-1"
                onClick={() => setStep("visit-detail")}
              >
                <FigmaIcon name="icon-chevron-white" size={18} />
                방문 정보 확인하기
              </button>
            </section>
            ) : <p className="inspector-card">현재 열어 둔 방문이 없어요.</p>}

            {visits.filter((visit) => visit.id !== report?.id).map((visit) => (
              <Link key={visit.id} href={`/inspector?reportId=${visit.id}`} className="inspector-card flex-row items-center gap-3">
                <FigmaIcon name="2d-location-pin" size={32} />
                <span className="min-w-0 flex-1">
                  <strong className="block text-[16px]">{visit.region} · {visit.cropType}</strong>
                  <span className="text-[13px] text-[var(--krds-muted)]">{visit.reportNumber} · 방문 대기</span>
                </span>
                <FigmaIcon name="icon-chevron-muted" size={18} />
              </Link>
            ))}
          </>
        )}

        {/* 02 · 현장 방문 상세 (91:167) */}
        {step === "visit-detail" && (
          <>
            <div>
              <p className="text-[13px] font-semibold text-[var(--krds-blue-dark)]">
                {reportNumber}
              </p>
              <h1 className="screen-title mt-0.5">{caseName}</h1>
              <p className="support-text">{region} · {crop} · {disaster} · 예상 {estimatedMinutes == null ? "미확인" : `${estimatedMinutes}분`}</p>
            </div>

            <div className="callout-neutral">
              <p>
                농지와 작물이 일치하는지 확인한 뒤 과실 상처, 변색, 낙과를 살펴봐 주세요.
              </p>
            </div>

            <section className="space-y-2">
              <h2 className="section-heading">방문 전 확인할 기록</h2>
              <button
                type="button"
                onClick={() => setStep("evidence-preview")}
                className="inspector-card w-full cursor-pointer flex-row items-center gap-3 text-left hover:border-[var(--krds-blue)]"
              >
                <span className="report-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/figma/citrus-stone.png" alt="" />
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-[16px] font-bold">최초 신고와 추가 피해</strong>
                  <span className="block text-[13px] text-[var(--krds-muted)]">
                    최초와 최근 관찰의 사진과 추정치
                  </span>
                  <span className="block text-[12px] font-semibold text-[var(--krds-blue-dark)]">
                    신고자 제출 자료 보기
                  </span>
                </span>
                <FigmaIcon name="icon-chevron-muted" size={18} />
              </button>
            </section>

            <div className="krds-warn-box">
              <strong className="text-[14px]">신고 면적은 참고용이에요</strong>
              <p className="text-[13px]">
                신고자 추정 면적은 {areaComparison}입니다. 직접 측정한 면적을 따로 남겨주세요.
              </p>
            </div>

            <div className="mt-2 space-y-2">
              <button
                type="button"
                className="design-button blue-primary full"
                onClick={() => setStep("farmland-check")}
              >
                현장조사 시작하기
              </button>
              <button
                type="button"
                className="design-button ghost"
                onClick={() => setStep("home")}
              >
                방문 목록 보기
              </button>
            </div>
          </>
        )}

        {/* 03 · 방문 전 근거 사진 (91:221) */}
        {step === "evidence-preview" && (
          <>
            <div>
              <h1 className="screen-title">방문 전 사진을 확인해요</h1>
              <p className="support-text">{region} · 같은 신고에 연결된 두 시점의 기록</p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[{ label: "최초 신고", item: initial, area: reportedArea }, { label: "추가 관찰", item: additional, area: followUpArea }].map(({ label, item, area }) => (
                <div key={label} className="inspector-card min-w-0 gap-2 p-3">
                  <strong>{item ? `${formatShortDate(item.observedAt ?? item.submittedAt)} · ${label}` : label}</strong>
                  <span className="text-[13px] text-[var(--krds-muted)]">신고자 추정 {area}</span>
                  <EvidenceGrid evidences={item?.evidences ?? []} />
                </div>
              ))}
            </div>
            <div className="krds-warn-box">
              <strong className="text-[14px]">같은 대상인지 확인이 필요해요</strong>
              <p className="text-[13px]">
                사진만으로 같은 과실이나 구역인지 알기 어려워요. 현장 차이가 있다면 기록하세요.
              </p>
            </div>

            <button
              type="button"
              className="design-button blue-primary full"
              onClick={() => setStep("farmland-check")}
            >
              현장조사 시작하기
            </button>
          </>
        )}

        {/* 04 · 농지와 작물 확인 (91:260) */}
        {step === "farmland-check" && (
          <>
            <ReportSteps step={1} labels={INSPECTOR_STEPS} tone="blue" />
            <div>
              <h1 className="screen-title">신고한 농지가 맞나요?</h1>
              <p className="support-text">{caseName} · {location}</p>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>지번 주소</dt>
                  <dd>{location}</dd>
                </div>
                <div>
                  <dt>작물</dt>
                  <dd>{crop}</dd>
                </div>
                <div>
                  <dt>재해 유형</dt>
                  <dd>{disaster}</dd>
                </div>
                <div>
                  <dt>농업경영체 · 실경작</dt>
                  <dd>미확인</dd>
                </div>
                <div>
                  <dt>생육 단계</dt>
                  <dd>미확인</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                className="inspector-card w-full cursor-pointer border-[var(--krds-blue)] bg-[var(--krds-blue-soft)] text-left"
                onClick={() => { setLandCheck("MATCH"); setStep("checklist"); }}
              >
                <strong className="text-[16px] text-[var(--krds-blue-dark)]">
                  농지와 작물이 일치해요
                </strong>
                <span className="text-[13px] text-[var(--krds-text-2)]">
                  증상 확인으로 이동합니다.
                </span>
              </button>
              <button
                type="button"
                className="inspector-card w-full cursor-pointer text-left hover:border-[var(--krds-blue)]"
                onClick={() => setStep("farmland-mismatch")}
              >
                <strong className="text-[16px]">다르거나 확인이 어려워요</strong>
                <span className="text-[13px] text-[var(--krds-muted)]">
                  확인할 내용을 기록합니다.
                </span>
              </button>
            </div>

            <button
              type="button"
              className="design-button ghost"
              onClick={() => goDrafts("farmland-check")}
            >
              임시저장
            </button>
          </>
        )}

        {/* 05 · 농지 불일치 또는 확인 어려움 (91:324) */}
        {step === "farmland-mismatch" && (
          <>
            <ReportSteps step={1} labels={INSPECTOR_STEPS} tone="blue" />
            <div>
              <h1 className="screen-title">다른 점을 기록해요</h1>
              <p className="support-text">일치 여부를 판단하기 어려울 수 있어요.</p>
            </div>

            <div className="space-y-2">
              <span className="text-[14px] font-bold">선택한 상태</span>
              <div className="grid grid-cols-3 gap-2">
                {["확인 어려움", "위치 불일치", "작물 상이"].map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={mismatchStatus === item}
                    onClick={() => setMismatchStatus(item)}
                    className="checklist-option"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-[14px] font-bold">현장 확인 메모</span>
              <textarea
                rows={3}
                value={mismatchMemo}
                onChange={(e) => setMismatchMemo(e.target.value)}
                className="w-full rounded-xl border border-[var(--krds-border)] bg-[var(--krds-surface)] p-3 text-[15px]"
              />
            </label>

            <div className="krds-info-box">
              <strong className="text-[14px]">미확인으로 남겨요</strong>
              <p className="text-[13px]">신고 위치나 재해 관련성을 임의로 확정하지 않아요.</p>
            </div>

            <button
              type="button"
              className="design-button blue-primary full"
              onClick={() => { setLandCheck(mismatchStatus === "확인 어려움" ? "UNABLE_TO_CONFIRM" : "MISMATCH"); setStep("checklist"); }}
            >
              증상 확인으로 이어가기
            </button>
            <button
              type="button"
              className="design-button ghost"
              onClick={() => goDrafts("farmland-mismatch")}
            >
              임시저장 보기
            </button>
          </>
        )}

        {/* 06 · 현장 증상 체크리스트 (91:357) */}
        {step === "checklist" && (
          <>
            <ReportSteps step={1} labels={INSPECTOR_STEPS} tone="blue" />
            <div>
              <h1 className="screen-title">어떤 증상이 있나요?</h1>
              <p className="support-text">항목마다 확인한 상태를 골라주세요.</p>
            </div>

            <div className="space-y-3">
              {SYMPTOM_ITEMS.map((item) => (
                <section key={item.id} className="inspector-card gap-3">
                  <strong className="text-[16px] font-bold">{item.label}</strong>
                  <div className="grid grid-cols-3 gap-2">
                    {OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={checks[item.id] === opt}
                        onClick={() => setChecks((prev) => ({ ...prev, [item.id]: opt }))}
                        className="checklist-option"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* 법정 지원 적격 필수 확인 (행안부·농식품부, Figma 91:357 / 231:341) */}
            <section className="inspector-card gap-3 border-[var(--krds-blue-border)] bg-[var(--krds-blue-soft)]">
              <strong className="text-[14px] font-bold text-[var(--krds-blue-dark)]">
                법정 지원 적격 필수 확인 (행안부·농식품부)
              </strong>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5">
                  <span className="text-[13px] font-semibold text-[var(--krds-text)]">
                    제외 대상 (2년↑ 휴경·불법시설)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setExclusionStatus((prev) =>
                        prev === "해당 없음" ? "제외 대상 해당" : "해당 없음",
                      )
                    }
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                      exclusionStatus === "해당 없음"
                        ? "bg-[#eaf7ee] text-[#0b6e3a]"
                        : "bg-[#fff5f5] text-[#b42318]"
                    }`}
                  >
                    {exclusionStatus}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5">
                  <span className="text-[13px] font-semibold text-[var(--krds-text)]">
                    농작물재해보험 가입 여부
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setInsuranceStatus((prev) =>
                        prev === "미가입 확인" ? "가입 확인" : "미가입 확인",
                      )
                    }
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                      insuranceStatus === "미가입 확인"
                        ? "bg-[#eaf7ee] text-[#0b6e3a]"
                        : "bg-[#fff9e6] text-[#8a5a00]"
                    }`}
                  >
                    {insuranceStatus}
                  </button>
                </div>
              </div>
            </section>

            <p className="demo-notice">현장에서 확인한 증상 및 법정 적격 항목을 모두 선택해 주세요.</p>

            <div className="space-y-2">
              <button
                type="button"
                className="design-button blue-primary full"
                onClick={() => setStep("measurement")}
              >
                면적과 사진 기록하기
              </button>
              <button
                type="button"
                className="design-button ghost"
                onClick={() => goDrafts("checklist")}
              >
                임시저장 보기
              </button>
            </div>
          </>
        )}

        {/* 07 · 피해 면적과 재해 관련성 (91:422) */}
        {step === "measurement" && (
          <>
            <ReportSteps step={2} labels={INSPECTOR_STEPS} tone="blue" />
            <div>
              <h1 className="screen-title">직접 측정한 면적을 적어요</h1>
              <p className="support-text">측정값은 신고자 추정치와 구분해 저장해요.</p>
            </div>

            <div className="callout-neutral">
              <span className="text-[12px] text-[var(--krds-muted)]">신고자 추정 면적 (참고)</span>
              <strong className="text-[17px]">{areaComparison}</strong>
            </div>

            {itemResults.length > 0 ? (
              <fieldset className="space-y-3">
                <legend className="section-heading">항목별 현장 측정값</legend>
                {itemResults.map(({ damageItemNo, facilityName }) => (
                  <fieldset className="inspector-card" key={damageItemNo}>
                    <legend className="px-2 font-semibold">피해 {damageItemNo} · {facilityName}</legend>
                    <div className="grid grid-cols-2 gap-2">
                      <label>측정값
                        <input type="number" min={0} step="any" inputMode="decimal" value={measurements[damageItemNo]?.value ?? ""}
                          onChange={(event) => {
                            const value = event.target.value;
                            setMeasurements((previous) => ({ ...previous, [damageItemNo]: { value, unit: previous[damageItemNo]?.unit ?? "" } }));
                          }}
                          className="mt-1 w-full rounded-xl border border-[var(--krds-border)] p-2.5" />
                      </label>
                      <label>단위
                        <input maxLength={30} value={measurements[damageItemNo]?.unit ?? ""} placeholder="㎡, 주, 동"
                          onChange={(event) => {
                            const unit = event.target.value;
                            setMeasurements((previous) => ({ ...previous, [damageItemNo]: { unit, value: previous[damageItemNo]?.value ?? "" } }));
                          }}
                          className="mt-1 w-full rounded-xl border border-[var(--krds-border)] p-2.5" />
                      </label>
                    </div>
                  </fieldset>
                ))}
              </fieldset>
            ) : (
              <>
                <label className="block space-y-1.5">
                  <span className="text-[14px] font-bold">현장 측정 피해 면적 (㎡)</span>
                  <input type="number" inputMode="decimal" min={0} step="any" value={measuredArea}
                    onChange={(event) => setMeasuredArea(event.target.value)}
                    className="w-full rounded-xl border border-[var(--krds-border)] bg-[var(--krds-surface)] p-3.5 text-[18px] font-bold" />
                </label>
                <div className="krds-info-box">
                  <span>실제 경작 {formatArea(cultivationArea)} 대비 측정 피해율</span>
                  <strong>{measuredRatePct}</strong>
                </div>
              </>
            )}

            <div className="space-y-2">
              <span className="text-[14px] font-bold">재해 관련성 소견</span>
              <div className="grid grid-cols-3 gap-2">
                {["추가 확인 필요", "관련성 높음", "판단 어려움"].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={causality === opt}
                    onClick={() => setCausality(opt)}
                    className="checklist-option px-2 text-[13px]"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="krds-warn-box">
              <strong className="text-[14px]">관련성이 불확실하면 기록해요</strong>
              <p className="text-[13px]">
                사진과 현장 확인만으로 최초 우박과의 관련성을 확정하기 어려워요.
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                className="design-button blue-primary full"
                onClick={() => setStep("photos")}
              >
                현장 사진으로 이동
              </button>
              <button
                type="button"
                className="design-button ghost"
                onClick={() => goDrafts("measurement")}
              >
                임시저장 보기
              </button>
            </div>
          </>
        )}

        {/* 08 & 10 · 현장 사진 첨부 (91:469, 91:566) */}
        {step === "photos" && (
          <>
            <ReportSteps step={2} labels={INSPECTOR_STEPS} tone="blue" />
            <div>
              <h1 className="screen-title">
                {photosAttached ? `현장 사진 ${photos.length}장이 붙었어요` : "조사 근거를 사진으로 남겨요"}
              </h1>
              <p className="support-text">
                {photosAttached
                  ? "현장 촬영 사진"
                  : "사진을 첨부하면 확인 항목과 조사대장에 연결돼요."}
              </p>
            </div>

            {photosAttached ? (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  {photos.map((photo, index) => (
                    <figure className="space-y-1" key={photo.revision}>
                      <div className="relative aspect-square overflow-hidden rounded-xl border border-black/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="h-full w-full object-cover" src={photo.url} alt={`현장 사진 ${index + 1}`} />
                        <button type="button" className="photo-check-remove" aria-label={`현장 사진 ${index + 1} 삭제`}
                          onClick={() => {
                            URL.revokeObjectURL(photo.url);
                            photoUrls.current.delete(photo.url);
                            setPhotos((previous) => previous.filter(({ revision }) => revision !== photo.revision));
                          }}>
                          <FigmaIcon name="remove" size={16} />
                        </button>
                      </div>
                      <figcaption className="break-all text-xs text-[var(--krds-text-2)]">{photo.file.name}</figcaption>
                    </figure>
                  ))}
                </div>

                <div className="krds-info-box">
                  <strong className="text-[14px]">조사 결과와 근거가 연결돼요</strong>
                  <p className="text-[13px]">
                    현장 확인 사진으로 저장됩니다. 신고자 제출 사진은 기존 신고에 별도로 보관돼요.
                  </p>
                </div>

                <button
                  type="button"
                  className="design-button full"
                  onClick={() => setStep("photo-source")}
                >
                  <FigmaIcon name="icon-camera-dark" size={18} />
                  사진 출처 다시 선택
                </button>
                <button
                  type="button"
                  className="design-button blue-primary full"
                  onClick={() => setStep("review")}
                >
                  조사 결과 미리보기
                </button>
                <button type="button" className="design-button ghost" onClick={() => goDrafts("photos")}>임시저장 보기</button>
              </>
            ) : (
              <>
                <div className="inspector-card items-center py-8 text-center">
                  <FigmaIcon name="icon-camera-dark" size={28} />
                  <strong className="text-[16px]">아직 첨부한 사진이 없어요</strong>
                  <p className="text-[13px] text-[var(--krds-muted)]">
                    확인한 부위와 피해 범위를 촬영해 주세요.
                  </p>
                </div>
                <div className="krds-warn-box">
                  <strong className="text-[14px]">무엇을 찍으면 좋나요?</strong>
                  <p className="text-[13px]">
                    피해 부위 근접 사진과 농지 전경을 남겨 주세요.
                  </p>
                </div>
                <button
                  type="button"
                  className="design-button blue-primary full"
                  onClick={() => setStep("photo-source")}
                >
                  사진 추가하기
                </button>
              </>
            )}
          </>
        )}

        {/* 09 · 촬영 또는 앨범 선택 (91:520) */}
        {step === "photo-source" && (
          <>
            <div>
              <h1 className="screen-title">사진을 어디서 가져올까요?</h1>
              <p className="support-text">현장에서 촬영하거나 앨범에서 사진을 선택하세요.</p>
            </div>

            <button
              type="button"
              onClick={() => choosePhoto(true)}
              className="inspector-card w-full cursor-pointer flex-row items-center gap-3 text-left hover:border-[var(--krds-blue)]"
            >
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-[var(--krds-blue-soft)]">
                <FigmaIcon name="icon-camera-dark" size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-[16px]">카메라로 촬영</strong>
                <span className="text-[13px] text-[var(--krds-muted)]">
                  조사 중 찍은 사진을 첨부
                </span>
              </span>
              <FigmaIcon name="icon-chevron-muted" size={18} />
            </button>

            <button
              type="button"
              onClick={() => choosePhoto(false)}
              className="inspector-card w-full cursor-pointer flex-row items-center gap-3 text-left hover:border-[var(--krds-blue)]"
            >
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-[var(--krds-blue-soft)]">
                <FigmaIcon name="icon-gallery-blue" size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-[16px]">앨범에서 선택</strong>
                <span className="text-[13px] text-[var(--krds-muted)]">
                  이미 촬영한 사진을 가져오기
                </span>
              </span>
              <FigmaIcon name="icon-chevron-muted" size={18} />
            </button>

            <button
              type="button"
              className="design-button ghost"
              onClick={() => setStep("photos")}
            >
              이전 화면으로
            </button>
          </>
        )}

        {/* 11 · 현장 조사 임시저장 (91:625) */}
        {step === "drafts" && (
          <>
            <div>
              <h1 className="screen-title">이어서 조사할 수 있어요</h1>
              <p className="support-text">{caseName} · 현장조사 임시저장</p>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>신고번호</dt>
                  <dd>{reportNumber}</dd>
                </div>
                <div>
                  <dt>저장 단계</dt>
                  <dd>{hasDraft ? "현장 기록 작성 중" : "저장된 작업 없음"}</dd>
                </div>
              </dl>
            </div>

            <p className="demo-notice">이 기기에 임시저장한 기록을 이어서 작성할 수 있어요.</p>
            {draftError && <p role="alert" className="krds-warn-box">{draftError}</p>}

            <button
              type="button"
              className="design-button blue-primary full"
              onClick={() => setStep(lastActiveStep)}
              disabled={!hasDraft || delivered}
            >
              조사 이어하기
            </button>
            <button
              type="button"
              className="design-button ghost"
              onClick={() => setStep("home")}
            >
              방문 목록으로
            </button>
          </>
        )}

        {/* 12 · 제출 전 현장 결과 확인 (91:682) */}
        {step === "review" && (
          <>
            <ReportSteps step={3} labels={INSPECTOR_STEPS} tone="blue" />
            <div>
              <h1 className="screen-title">조사 내용을 확인해요</h1>
              <p className="support-text">{caseName} · 직접 측정과 신고자 추정을 나눠 표시합니다.</p>
            </div>

            <div className="krds-info-box">
              <span className="text-[13px]">현장에서 직접 측정</span>
              <strong className="text-[28px] text-[var(--krds-text)]">{formattedMeasured}</strong>
              <span className="text-[13px] text-[var(--krds-text-2)]">
                신고자 추정 · {areaComparison}
              </span>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>감귤 표면 상처</dt>
                  <dd>{checks.scar ?? "미확인"}</dd>
                </div>
                <div>
                  <dt>낙과</dt>
                  <dd>{checks.drop ?? "미확인"}</dd>
                </div>
                <div>
                  <dt>부패 의심</dt>
                  <dd>{checks.rot ?? "미확인"}</dd>
                </div>
                <div>
                  <dt>우박 관련성</dt>
                  <dd>{causality}</dd>
                </div>
                <div>
                  <dt>법정 적격 · 보험</dt>
                  <dd>
                    {exclusionStatus} · {insuranceStatus}
                  </dd>
                </div>
              </dl>
            </div>

            {/* 현장 연명 확인 (Figma 91:682 / 231:354) */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#b7e4c7] bg-[#eaf7ee] px-3.5 py-2.5 text-[12.5px]">
              <span className="font-bold text-[#0b6e3a]">연명 확인: 조사원 · 피해 농업인</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11.5px] font-bold text-[#0b6e3a]">
                서명 확인 대기
              </span>
            </div>

            <p className="demo-notice">전달된 결과는 담당자 검토 후 조사대장에 반영됩니다.</p>

            <div className="space-y-2">
              <button
                type="button"
                className="design-button blue-primary full"
                onClick={() => setStep("ledger-draft")}
              >
                조사대장 초안 보기
              </button>
              <button
                type="button"
                className="design-button ghost"
                onClick={() => setStep("measurement")}
              >
                측정값 다시 보기
              </button>
            </div>
          </>
        )}

        {/* 13 · 조사대장 초안 (91:729) */}
        {step === "ledger-draft" && (
          <>
            <div>
              <h1 className="screen-title">농가별 농업피해 조사대장</h1>
              <p className="support-text">별지 제4호서식 기준 · 조사 결과와 근거를 확인해 주세요.</p>
            </div>

            <section className="inspector-card">
              <dl className="space-y-3 text-sm">
                <div><dt className="font-bold">1. 피해개요</dt><dd>{disaster} · {location}</dd></div>
                <div><dt className="font-bold">2. 경작면적·농가 단위 피해율</dt><dd>경작면적 {formatArea(cultivationArea)}(신고) · 공식 피해율 산정 대기</dd></div>
                <div><dt className="font-bold">3. 경작지별 피해상황</dt><dd>{formattedMeasured}</dd></div>
                <div><dt className="font-bold">4. 가축 / 5. 농업시설</dt><dd>대상 여부와 소유·임차 구분 확인 대기</dd></div>
                <div><dt className="font-bold">조사 근거</dt><dd>현장 사진 {photos.length}장</dd></div>
                <div><dt className="font-bold">서명·동의</dt><dd>조사원과 피해 농가의 서명 확인 대기</dd></div>
              </dl>
            </section>

            <div className="callout-neutral gap-2.5 p-4">
              <strong className="text-[16px] text-[var(--krds-text)]">{caseName}</strong>
              <p className="text-[15px] text-[var(--krds-text)]">현장 측정 · {formattedMeasured}</p>
              <p>과실 상처 · {checks.scar ?? "미확인"} / 낙과 · {checks.drop ?? "미확인"}</p>
              <p className="text-[14px] text-[var(--krds-text-2)]">
                부패 의심({checks.rot ?? "미확인"})과 우박 관련성({causality})은 추가 확인이 필요합니다.
              </p>
              <div className="h-px bg-[var(--krds-border)]" />
              <p className="text-[13px] font-semibold text-[var(--krds-blue-dark)]">
                연결 근거 · 현장 사진 {photos.length}장
              </p>
            </div>

            {/* 현장 연명 확인 (Figma 91:729 / 231:358) */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#b7e4c7] bg-[#eaf7ee] px-3.5 py-2.5 text-[12.5px]">
              <span className="font-bold text-[#0b6e3a]">연명 확인: 조사원 · 피해 농업인</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11.5px] font-bold text-[#0b6e3a]">
                서명 확인 대기
              </span>
            </div>

            <div className="krds-info-box">
              <div className="flex items-center gap-2 font-bold">
                <FigmaIcon name="icon-file-blue" size={18} />
                담당자가 초안을 검토해요
              </div>
              <p className="text-[13px]">
                초안 전달 후 공무원이 검토·수정합니다. 조사대장 확정과 재해 판정은 별도입니다.
              </p>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold">조사원 이름</span>
              <input className="w-full rounded-xl border border-[var(--krds-border)] p-3" value={inspectorName}
                maxLength={255} onChange={(event) => setInspectorName(event.target.value)} />
            </label>
            {deliveryError && <p role="alert" className="krds-warn-box">{deliveryError}</p>}
            <div className="space-y-2">
              <button
                type="button"
                className="design-button blue-primary full"
                onClick={sendResult}
                disabled={pending || !photosAttached || !inspectorName.trim()}
              >
                {pending ? "현장 결과를 전달하는 중입니다" : "확인한 결과 전달하기"}
              </button>
              <button
                type="button"
                className="design-button ghost"
                onClick={() => setStep("review")}
              >
                현장 결과 다시 보기
              </button>
            </div>
          </>
        )}

        {/* 14 · 현장 결과 전달 완료 (91:762) */}
        {step === "submitted" && (
          <>
            <div className="outcome-check-circle">
              <FigmaIcon name="icon-check-green" size={26} />
            </div>
            <div>
              <h1 className="screen-title">현장 결과를 전달했어요</h1>
              <p className="support-text">담당자의 조사대장 검토가 남아 있어요.</p>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>신고번호</dt>
                  <dd>{reportNumber}</dd>
                </div>
                <div>
                  <dt>현장 측정 면적</dt>
                  <dd>{formattedMeasured}</dd>
                </div>
                <div>
                  <dt>다음 상태</dt>
                  <dd>담당자 검토 대기</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                className="design-button blue-primary full"
                onClick={() => setStep("results")}
              >
                조사 결과 확인하기
              </button>
              <button
                type="button"
                className="design-button ghost"
                onClick={() => setStep("home")}
              >
                방문 목록 보기
              </button>
            </div>
          </>
        )}

        {/* 15 · 내 조사 결과 (91:798) */}
        {step === "results" && (
          <>
            <div>
              <h1 className="screen-title">내가 남긴 조사 결과</h1>
              <p className="support-text">현장 방문 결과</p>
            </div>

            {delivered ? <button type="button" onClick={() => setStep("submitted")} className="inspector-card text-left">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[18px]">{caseName}</strong>
                <span className="krds-pill blue">공무원 검토 대기</span>
              </div>
              <p className="text-[14px] text-[var(--krds-text-2)]">
                {caseName} · 현장 {formattedMeasured}
              </p>
              <p className="text-[12px] text-[var(--krds-muted)]">{reportNumber}</p>
            </button> : <p className="inspector-card">아직 이번 방문에서 전달한 결과가 없어요.</p>}

            <div className="krds-info-box">
              <strong className="text-[14px]">검토 후 확정됩니다</strong>
              <p className="text-[13px]">
                담당자가 근거와 결과를 확인하고 조사대장을 확정해요.
              </p>
            </div>

            <Link href={report ? `/official/reports/${report.id}` : "/official"} className="design-button blue-outline full">
              공무원 PC 조사대장 확인하기
            </Link>
          </>
        )}
      </main>

      {showBottomNav && (
        <nav aria-label="현장조사 화면 메뉴" className="inspector-nav">
          <div className="farmer-width">
            <button
              type="button"
              aria-current={step === "home" ? "page" : undefined}
              onClick={() => setStep("home")}
            >
              <FigmaIcon
                name={step === "home" ? "icon-calendar-blue" : "icon-calendar-muted"}
                size={24}
              />
              방문 목록
            </button>
            <button
              type="button"
              aria-current={step === "drafts" ? "page" : undefined}
              onClick={() => goDrafts()}
            >
              <FigmaIcon
                name={step === "drafts" ? "icon-checklist-blue" : "icon-checklist-muted"}
                size={24}
              />
              내 작업
            </button>
            <button
              type="button"
              aria-current={step === "results" ? "page" : undefined}
              onClick={() => setStep("results")}
            >
              <FigmaIcon
                name={step === "results" ? "icon-file-blue" : "icon-file-muted"}
                size={24}
              />
              조사 결과
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

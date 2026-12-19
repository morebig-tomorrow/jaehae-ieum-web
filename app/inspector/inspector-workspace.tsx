"use client";

import Link from "next/link";
import { useState } from "react";
import { FigmaIcon } from "../ui/figma-icon";
import { ReportSteps } from "../ui/report-steps";
import { ThemeToggle } from "../ui/theme-toggle";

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

export function InspectorWorkspace() {
  const [step, setStep] = useState<InspectorStep>("home");
  const [lastActiveStep, setLastActiveStep] = useState<InspectorStep>("checklist");
  const [mismatchStatus, setMismatchStatus] = useState("확인 어려움");
  const [mismatchMemo, setMismatchMemo] = useState("경계 표시가 없어 담당자 확인 필요");
  const [checks, setChecks] = useState<Record<string, CheckState>>({
    scar: "있음",
    discolor: "있음",
    rot: "확인 어려움",
    drop: "있음",
  });
  const [measuredArea, setMeasuredArea] = useState("1620");
  const [causality, setCausality] = useState("추가 확인 필요");
  const [photosAttached, setPhotosAttached] = useState(false);
  const [delivered, setDelivered] = useState(false);

  const formattedMeasured = (() => {
    const num = Number(measuredArea);
    return Number.isFinite(num) && num > 0 ? `${num.toLocaleString("ko-KR")}㎡` : "1,620㎡";
  })();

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

  function goDrafts(from: InspectorStep) {
    setLastActiveStep(from);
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
                  <FigmaIcon name="icon-arrow-left" darkName="back-dark" size={22} />
                </button>
                <span className="text-[17px] font-semibold">{pageTitle}</span>
              </div>
              <ThemeToggle />
            </div>
          ) : (
            <>
              <Link href="/" className="brand-line">
                <FigmaIcon name="brand" size={30} />
                <span className="text-[18px] font-bold">{pageTitle}</span>
              </Link>
              <div className="header-actions">
                <ThemeToggle />
              </div>
            </>
          )}
        </div>
      </header>

      <main className="farmer-width farmer-main">
        {/* 01 · 현장조사 홈 / 방문 목록 (91:88) */}
        {step === "home" && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-[var(--krds-blue-dark)]">
                12월 13일 · 조사 1팀
              </span>
              <Link href="/" className="farmer-role-chip" title="역할 선택으로 이동">
                시연용
              </Link>
            </div>

            <div>
              <h1 className="screen-title">오늘의 방문</h1>
              <p className="support-text">남원읍 · 가상 조사 일정</p>
            </div>

            <div className="inspector-progress-card">
              <div className="flex items-center gap-2.5">
                <FigmaIcon name="icon-checklist-dark" size={22} />
                <strong className="text-[18px] font-bold">
                  6건 중 {delivered ? 3 : 2}건 완료
                </strong>
              </div>
              <div className="inspector-progress-track">
                <div
                  className="inspector-progress-fill"
                  style={{ width: delivered ? "50%" : "34%" }}
                />
              </div>
            </div>

            <section className="inspector-card">
              <div className="flex items-center justify-between">
                <span className="krds-pill blue gap-1.5">
                  <FigmaIcon name="icon-pin-blue" size={15} />
                  다음 방문
                </span>
                <span className="text-[14px] font-semibold text-[var(--krds-text-2)]">
                  예상 60분
                </span>
              </div>
              <h2 className="text-[22px] font-bold">홍길동 농가</h2>
              <p className="text-[15px] font-semibold text-[var(--krds-blue-dark)]">
                남원읍 · 노지감귤 · 우박
              </p>
              <p className="text-[13px] text-[var(--krds-muted)]">JEJU-2026-0001</p>
              <button
                type="button"
                className="design-button blue-primary full mt-1"
                onClick={() => setStep("visit-detail")}
              >
                <FigmaIcon name="icon-chevron-white" size={18} />
                방문 정보 확인하기
              </button>
            </section>

            <div className="inspector-card flex-row items-center gap-3">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-[var(--krds-surface)]">
                <FigmaIcon name="icon-pin-dark" size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <strong className="block text-[16px] font-bold">그다음 · 김○○ 농가</strong>
                <span className="text-[13px] text-[var(--krds-muted)]">남원읍 · 방문 대기</span>
              </div>
            </div>
          </>
        )}

        {/* 02 · 현장 방문 상세 (91:167) */}
        {step === "visit-detail" && (
          <>
            <div>
              <p className="text-[13px] font-semibold text-[var(--krds-blue-dark)]">
                JEJU-2026-0001
              </p>
              <h1 className="screen-title mt-0.5">홍길동 농가</h1>
              <p className="support-text">남원읍 노지감귤 · 우박 · 12월 13일 · 예상 60분</p>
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
                    12월 7일·11일 사진과 추정치
                  </span>
                  <span className="block text-[12px] font-semibold text-[var(--krds-blue-dark)]">
                    농민 제출 자료 보기
                  </span>
                </span>
                <FigmaIcon name="icon-chevron-muted" size={18} />
              </button>
            </section>

            <div className="krds-warn-box">
              <strong className="text-[14px]">신고 면적은 참고용이에요</strong>
              <p className="text-[13px]">
                농민 추정은 1,000㎡ → 1,800㎡로 기록됐어요. 직접 측정한 면적을 따로 남겨주세요.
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
              <p className="support-text">남원읍 · 같은 신고에 연결된 두 시점의 기록</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="inspector-card gap-2 p-3">
                <div className="aspect-square overflow-hidden rounded-xl border border-black/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/figma/citrus-stone.png"
                    alt="최초 신고 사진"
                    className="h-full w-full object-cover"
                  />
                </div>
                <strong className="text-[14px]">12월 7일 · 최초 신고</strong>
                <span className="text-[12px] text-[var(--krds-muted)]">농민 추정 1,000㎡</span>
              </div>
              <div className="inspector-card gap-2 p-3">
                <div className="aspect-square overflow-hidden rounded-xl border border-black/10">
                  <div
                    role="img"
                    aria-label="추가 관찰 사진"
                    className="sample-photo-crop"
                    style={{ backgroundPositionX: "100%" }}
                  />
                </div>
                <strong className="text-[14px]">12월 11일 · 추가 관찰</strong>
                <span className="text-[12px] text-[var(--krds-muted)]">농민 추정 1,800㎡</span>
              </div>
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
              <p className="support-text">홍길동 농가 · 서귀포시 남원읍</p>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>작물</dt>
                  <dd>노지감귤</dd>
                </div>
                <div>
                  <dt>재해 유형</dt>
                  <dd>우박</dd>
                </div>
                <div>
                  <dt>전체 경작 면적</dt>
                  <dd>3,300㎡</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                className="inspector-card w-full cursor-pointer border-[var(--krds-blue)] bg-[var(--krds-blue-soft)] text-left"
                onClick={() => setStep("checklist")}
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
              임시저장 보기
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
              <span className="text-[14px] font-bold">확인 상태</span>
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
              <span className="text-[14px] font-bold">확인 메모</span>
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
              onClick={() => setStep("checklist")}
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

            <p className="demo-notice">선택한 항목은 현장 결과 미리보기와 조사대장 초안에 반영돼요.</p>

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
              <p className="support-text">측정값은 농민 추정치와 구분해 저장해요.</p>
            </div>

            <div className="callout-neutral">
              <span className="text-[12px] text-[var(--krds-muted)]">농민 추정 면적 (참고)</span>
              <strong className="text-[17px]">1,000㎡ → 1,800㎡</strong>
            </div>

            <label className="block space-y-1.5">
              <span className="text-[14px] font-bold">현장 측정 피해 면적</span>
              <div className="relative flex items-center">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={measuredArea}
                  onChange={(e) => setMeasuredArea(e.target.value)}
                  className="w-full rounded-xl border border-[var(--krds-border)] bg-[var(--krds-surface)] px-4 py-3.5 pr-12 text-[18px] font-bold"
                />
                <span className="pointer-events-none absolute right-4 text-[15px] font-semibold text-[var(--krds-muted)]">
                  ㎡
                </span>
              </div>
            </label>

            <div className="space-y-2">
              <span className="text-[14px] font-bold">재해 관련성</span>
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
                {photosAttached ? "현장 사진 3장이 붙었어요" : "조사 근거를 사진으로 남겨요"}
              </h1>
              <p className="support-text">
                {photosAttached
                  ? "시연용 예시 사진 · 12월 13일"
                  : "사진을 첨부하면 확인 항목과 조사대장에 연결돼요."}
              </p>
            </div>

            {photosAttached ? (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  <figure className="space-y-1">
                    <div className="aspect-square overflow-hidden rounded-xl border border-black/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/figma/citrus-stone.png"
                        alt="E-13-01 과실"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <figcaption className="text-[12px] font-medium text-[var(--krds-text-2)]">
                      E-13-01 과실
                    </figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <div className="aspect-square overflow-hidden rounded-xl border border-black/10">
                      <div
                        role="img"
                        aria-label="E-13-02 밭"
                        className="sample-photo-crop"
                        style={{ backgroundPositionX: "50%" }}
                      />
                    </div>
                    <figcaption className="text-[12px] font-medium text-[var(--krds-text-2)]">
                      E-13-02 밭
                    </figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <div className="aspect-square overflow-hidden rounded-xl border border-black/10">
                      <div
                        role="img"
                        aria-label="E-13-03 낙과"
                        className="sample-photo-crop"
                        style={{ backgroundPositionX: "100%" }}
                      />
                    </div>
                    <figcaption className="text-[12px] font-medium text-[var(--krds-text-2)]">
                      E-13-03 낙과
                    </figcaption>
                  </figure>
                </div>

                <div className="krds-info-box">
                  <strong className="text-[14px]">조사 결과와 근거가 연결돼요</strong>
                  <p className="text-[13px]">
                    현장 사진으로 저장할 예시입니다. 농민이 제출한 사진은 기존 신고에 별도로 남아요.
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
                <div className="krds-info-box">
                  <strong className="text-[14px]">무엇을 찍으면 좋나요?</strong>
                  <p className="text-[13px]">
                    감귤 상처, 밭 전경, 떨어진 감귤. 가능하면 근거에 해당하는 항목을 함께 표시하세요.
                  </p>
                </div>
                <button
                  type="button"
                  className="design-button blue-primary full"
                  onClick={() => setStep("photo-source")}
                >
                  사진 추가하기
                </button>
                <button
                  type="button"
                  className="design-button ghost"
                  onClick={() => setStep("review")}
                >
                  사진 없이 검토하기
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
              <p className="support-text">시연에서는 준비된 현장 사진을 사용합니다.</p>
            </div>

            <button
              type="button"
              onClick={() => {
                setPhotosAttached(true);
                setStep("photos");
              }}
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
              onClick={() => {
                setPhotosAttached(true);
                setStep("photos");
              }}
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
              <p className="support-text">홍길동 농가 · 현장조사 임시저장</p>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>신고번호</dt>
                  <dd>JEJU-2026-0001</dd>
                </div>
                <div>
                  <dt>저장 단계</dt>
                  <dd>현장 기록 작성 중</dd>
                </div>
              </dl>
            </div>

            <p className="demo-notice">시연용 경로 · 현장 입력 내용은 현재 세션에 보관됩니다.</p>

            <button
              type="button"
              className="design-button blue-primary full"
              onClick={() => setStep(lastActiveStep)}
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
              <p className="support-text">홍길동 농가 · 직접 측정과 농민 추정을 나눠 표시합니다.</p>
            </div>

            <div className="krds-info-box">
              <span className="text-[13px]">현장에서 직접 측정</span>
              <strong className="text-[28px] text-[var(--krds-text)]">{formattedMeasured}</strong>
              <span className="text-[13px] text-[var(--krds-text-2)]">
                농민 추정 · 최초 1,000㎡ / 추가 1,800㎡
              </span>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>감귤 표면 상처</dt>
                  <dd>{checks.scar}</dd>
                </div>
                <div>
                  <dt>낙과</dt>
                  <dd>{checks.drop}</dd>
                </div>
                <div>
                  <dt>부패 의심</dt>
                  <dd>{checks.rot}</dd>
                </div>
                <div>
                  <dt>우박 관련성</dt>
                  <dd>{causality}</dd>
                </div>
              </dl>
            </div>

            <p className="demo-notice">확인하기 어려운 내용은 확정하지 않고 그대로 전달합니다.</p>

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
              <h1 className="screen-title">담당자에게 보낼 초안</h1>
              <p className="support-text">현장 확인값과 사진 근거를 확인해 주세요.</p>
            </div>

            <div className="callout-neutral gap-2.5 p-4">
              <strong className="text-[16px] text-[var(--krds-text)]">홍길동 농가 · 노지감귤</strong>
              <p className="text-[15px] text-[var(--krds-text)]">
                과실 상처({checks.scar})와 낙과({checks.drop})를 확인했습니다. 시연 현장 측정 면적은{" "}
                {formattedMeasured}입니다.
              </p>
              <p className="text-[14px] text-[var(--krds-text-2)]">
                부패 의심({checks.rot})과 우박 관련성({causality})은 추가 확인이 필요합니다.
              </p>
              <div className="h-px bg-[var(--krds-border)]" />
              <p className="text-[13px] font-semibold text-[var(--krds-blue-dark)]">
                연결 근거 &nbsp;E-13-01 · E-13-02 · E-13-03
              </p>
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

            <div className="space-y-2">
              <button
                type="button"
                className="design-button blue-primary full"
                onClick={() => {
                  setDelivered(true);
                  setStep("submitted");
                }}
              >
                시연 결과 전달하기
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
              <h1 className="screen-title">시연 결과를 전달했어요</h1>
              <p className="support-text">담당자의 조사대장 검토가 남아 있어요.</p>
            </div>

            <div className="report-summary">
              <dl>
                <div>
                  <dt>신고번호</dt>
                  <dd>JEJU-2026-0001</dd>
                </div>
                <div>
                  <dt>시연 측정값</dt>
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
              <p className="support-text">조사 1팀 · 12월 13일</p>
            </div>

            <div className="inspector-card">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[18px]">홍길동 농가</strong>
                <span className="krds-pill blue">공무원 검토 대기</span>
              </div>
              <p className="text-[14px] text-[var(--krds-text-2)]">
                남원읍 노지감귤 · 현장 {formattedMeasured}
              </p>
              <p className="text-[12px] text-[var(--krds-muted)]">JEJU-2026-0001</p>
            </div>

            <div className="krds-info-box">
              <strong className="text-[14px]">검토 후 확정됩니다</strong>
              <p className="text-[13px]">
                담당자가 근거와 결과를 확인하고 조사대장을 확정해요.
              </p>
            </div>

            <Link href="/official" className="design-button blue-outline full">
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
              onClick={() => setStep("drafts")}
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

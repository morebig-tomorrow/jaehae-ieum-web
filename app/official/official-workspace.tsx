"use client";

import Link from "next/link";
import { useState } from "react";
import { formatArea, formatShortDate } from "../lib/format";
import type { Report } from "../lib/types";
import { FigmaIcon } from "../ui/figma-icon";
import { ThemeToggle } from "../ui/theme-toggle";

type OfficialView =
  | "dashboard"
  | "reports"
  | "reports-pending"
  | "case-detail"
  | "review-compare"
  | "review-draft"
  | "review-result"
  | "plan"
  | "allocation"
  | "allocation-confirm"
  | "allocation-done"
  | "ledger-draft"
  | "ledger-edit"
  | "ledger-confirm"
  | "ledger-done";

type ReviewDecision = "extra-check" | "accepted" | "deferred";

type DemoCase = {
  reportNumber: string;
  regionCrop: string;
  reportedDate: string;
  estimatedArea: string;
  reviewLabel: string;
  reviewTone: "amber" | "green" | "neutral";
  assignmentLabel: string;
  liveId?: number;
};

const SEED_CASES: DemoCase[] = [
  {
    reportNumber: "JEJU-2026-0001",
    regionCrop: "남원읍 · 노지감귤",
    reportedDate: "12월 7일",
    estimatedArea: "1,800㎡¹",
    reviewLabel: "보완 검토",
    reviewTone: "amber",
    assignmentLabel: "조사 대기",
  },
  {
    reportNumber: "JEJU-2026-0002",
    regionCrop: "성산읍 · 월동무",
    reportedDate: "12월 8일",
    estimatedArea: "720㎡¹",
    reviewLabel: "검토 완료",
    reviewTone: "green",
    assignmentLabel: "배정 완료",
  },
  {
    reportNumber: "JEJU-2026-0003",
    regionCrop: "표선면 · 노지감귤",
    reportedDate: "12월 9일",
    estimatedArea: "540㎡¹",
    reviewLabel: "자료 확인",
    reviewTone: "neutral",
    assignmentLabel: "조사 대기",
  },
];

function KrdsStepper({ activeStep }: { activeStep: 1 | 2 | 3 | 4 }) {
  const steps = ["신고 접수", "보완 검토", "조사팀 배치", "조사대장 확정"];
  return (
    <div className="krds-stepper" aria-label="행정 처리 단계">
      {steps.map((label, idx) => {
        const n = idx + 1;
        const done = n < activeStep;
        const active = n === activeStep;
        return (
          <div key={label} className="inline-flex items-center gap-3">
            <span className={`krds-step ${done ? "done" : active ? "active" : ""}`}>
              <span className="krds-step-dot">{done ? "✓" : n}</span>
              {label}
            </span>
            {idx < steps.length - 1 && (
              <span className={done ? "krds-step-line done" : "krds-step-line"} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function OfficialWorkspace({ liveReports }: { liveReports: Report[] }) {
  const [view, setView] = useState<OfficialView>("dashboard");
  const [decision, setDecision] = useState<ReviewDecision>("accepted");
  const [allocationApproved, setAllocationApproved] = useState(false);
  const [ledgerConfirmed, setLedgerConfirmed] = useState(false);
  const [opinionText, setOpinionText] = useState(
    "농지와 작물이 신고 내용과 일치합니다. 감귤 상처와 낙과를 현장에서 확인했으며, 실제 측정 면적은 1,620㎡입니다.\n부패 의심 증상과 최초 우박의 관련성은 추가 확인이 필요합니다.",
  );

  const liveCases: DemoCase[] = liveReports
    .filter((r) => r.status !== "DRAFT" && r.reportNumber)
    .map((r) => ({
      reportNumber: r.reportNumber ?? `JEJU-${r.id}`,
      regionCrop: [r.region ?? "서귀포시", r.cropType ?? "작물 미입력"].join(" · "),
      reportedDate: formatShortDate(r.reportedAt ?? r.createdAt),
      estimatedArea: r.initialDamageAreaM2 ? `${formatArea(r.initialDamageAreaM2)}¹` : "미입력",
      reviewLabel: r.status === "SUBMITTED" ? "보완 검토" : "검토 완료",
      reviewTone: r.status === "SUBMITTED" ? "amber" : "green",
      assignmentLabel: r.status === "SUBMITTED" ? "조사 대기" : "배정 완료",
      liveId: r.id,
    }));

  const mergedCases = [
    ...liveCases,
    ...SEED_CASES.filter(
      (seed) => !liveCases.some((live) => live.reportNumber === seed.reportNumber),
    ),
  ];
  const primaryCase = mergedCases[0] ?? SEED_CASES[0];

  const activeNav = (() => {
    if (view === "dashboard") return "dashboard";
    if (view === "reports" || view === "reports-pending" || view === "case-detail") return "reports";
    if (view === "review-compare" || view === "review-draft" || view === "review-result")
      return "review";
    if (
      view === "plan" ||
      view === "allocation" ||
      view === "allocation-confirm" ||
      view === "allocation-done"
    )
      return "allocation";
    return "ledger";
  })();

  const breadcrumb = (() => {
    switch (view) {
      case "dashboard":
        return "홈 > 행정 업무 > 서귀포시 · 2026년 12월 우박";
      case "reports":
        return "홈 > 행정 업무 > 신고 관리";
      case "reports-pending":
        return "홈 > 행정 업무 > 신고 관리 · 상태별 보기";
      case "case-detail":
        return `홈 > 행정 업무 > 신고 상세 · ${primaryCase.reportNumber}`;
      case "review-compare":
      case "review-draft":
        return `홈 > 행정 업무 > 보완 검토 · ${primaryCase.reportNumber}`;
      case "review-result":
        return `홈 > 행정 업무 > 보완 검토 결과 · ${primaryCase.reportNumber}`;
      case "plan":
        return `홈 > 행정 업무 > 현장 준비 · ${primaryCase.reportNumber}`;
      case "allocation":
        return "홈 > 행정 업무 > 조사팀 배치 · 시뮬레이션";
      case "allocation-confirm":
        return "홈 > 행정 업무 > 조사팀 배치 · 시연 확인";
      case "allocation-done":
        return "홈 > 행정 업무 > 조사팀 배치 결과";
      case "ledger-draft":
        return `홈 > 행정 업무 > 현장 결과 · ${primaryCase.reportNumber}`;
      case "ledger-edit":
        return `홈 > 행정 업무 > 조사대장 검토 · ${primaryCase.reportNumber}`;
      case "ledger-confirm":
        return `홈 > 행정 업무 > 최종 확인 · ${primaryCase.reportNumber}`;
      case "ledger-done":
        return "홈 > 행정 업무 > 조사대장 저장 결과";
    }
  })();

  const navItems = [
    {
      key: "dashboard",
      label: "대시보드",
      target: "dashboard" as OfficialView,
      icon: "icon-clock-blue",
    },
    {
      key: "reports",
      label: "신고 목록",
      target: "reports" as OfficialView,
      icon: "icon-file-muted",
    },
    {
      key: "review",
      label: "보완 검토",
      target: "review-compare" as OfficialView,
      icon: "icon-gallery-muted",
    },
    {
      key: "allocation",
      label: "조사팀 배치",
      target: "allocation" as OfficialView,
      icon: "icon-calendar-muted",
    },
    {
      key: "ledger",
      label: "조사대장",
      target: "ledger-draft" as OfficialView,
      icon: "icon-checklist-muted",
    },
  ] as const;

  const decisionMeta: Record<ReviewDecision, { title: string; desc: string }> = {
    "extra-check": {
      title: "추가 확인을 기록했습니다",
      desc: "현장 체크리스트에 동일 농지와 전경 확인 항목을 추가합니다. 확정된 배정은 유지됩니다.",
    },
    accepted: {
      title: "자료를 수용했습니다",
      desc: "추가 사진과 농민의 관찰 기록이 기존 신고에 검토 자료로 남습니다.",
    },
    deferred: {
      title: "검토를 보류했습니다",
      desc: "관찰 기록을 보존합니다. 이후 자료가 추가되면 다시 검토할 수 있습니다.",
    },
  };

  return (
    <div className="official-shell">
      <aside className="official-sidebar" aria-label="공무원 행정 업무 메뉴">
        <Link href="/" className="official-sidebar-brand">
          <FigmaIcon name="brand" size={30} />
          <span>재해이음</span>
        </Link>
        <p className="official-sidebar-label">행정 업무 시스템</p>
        <nav className="official-nav-list flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = activeNav === item.key;
            const activeIcon =
              item.key === "review"
                ? "icon-gallery-blue"
                : item.key === "reports"
                  ? "icon-file-blue"
                  : item.key === "allocation"
                    ? "icon-calendar-blue"
                    : item.key === "ledger"
                      ? "icon-checklist-blue"
                      : "icon-clock-blue";
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.target)}
                className={isActive ? "official-nav-item active" : "official-nav-item"}
              >
                <FigmaIcon name={isActive ? activeIcon : item.icon} size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden pt-6 md:flex md:flex-col md:gap-2">
          <Link
            href="/inspector"
            className="official-nav-item text-[13px] text-[var(--krds-muted)]"
          >
            <FigmaIcon name="icon-pin-slate" size={18} />
            현장조사 모바일 보기
          </Link>
          <Link href="/" className="official-nav-item text-[13px] text-[var(--krds-muted)]">
            <FigmaIcon name="icon-arrow-left" size={18} />
            역할 선택으로 이동
          </Link>
        </div>
      </aside>

      <main className="official-main">
        <header className="official-topbar">
          <p className="official-breadcrumb">{breadcrumb}</p>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="official-env-badge">시연 환경</span>
          </div>
        </header>

        {/* 01 · 공무원 / 대시보드 (89:88) */}
        {view === "dashboard" && (
          <>
            <div className="official-title-block">
              <h1>농업재해 업무 현황</h1>
              <p>들어온 신고, 추가 자료 검토, 조사 배치를 한곳에서 확인합니다.</p>
            </div>

            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">전체 신고</span>
                <strong className="kpi-value">{36 + liveCases.length}건</strong>
                <span className="kpi-sub">남원읍 · 성산읍 · 표선면</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label amber">추가 자료 검토 대기</span>
                <strong className="kpi-value">{1 + liveCases.length}건</strong>
                <span className="kpi-sub">오늘 확인할 자료 · 시연용</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">균등 배치 미배정</span>
                <strong className="kpi-value">{allocationApproved ? "0건" : "6건"}</strong>
                <span className="kpi-sub">시뮬레이션 기준</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label green">가용 조사팀</span>
                <strong className="kpi-value">6팀</strong>
                <span className="kpi-sub">권역별로 배치 가능</span>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
              <div className="krds-info-box justify-center">
                <strong className="text-[16px] text-[var(--krds-text)]">오늘 먼저 볼 신고</strong>
                <p className="text-[15px] font-bold text-[var(--krds-text)]">
                  {primaryCase.reportNumber} &nbsp;·&nbsp; {primaryCase.regionCrop.replace(" · ", " ")}
                </p>
                <p className="text-[14px] text-[var(--krds-text-2)]">
                  추가 관찰 사진 3장 · 최초 신고와 비교 필요
                </p>
              </div>
              <div className="kpi-card justify-between gap-3 bg-[var(--krds-surface)]">
                <strong className="text-[16px] text-[var(--krds-text)]">다음 업무</strong>
                <button
                  type="button"
                  className="design-button blue-primary w-full"
                  onClick={() => setView("review-compare")}
                >
                  <FigmaIcon name="icon-gallery-white" size={18} />
                  추가 자료 검토하기
                </button>
              </div>
            </div>

            <section className="space-y-3">
              <div>
                <h2 className="text-[20px] font-bold text-[var(--krds-text)]">신고 목록 미리보기</h2>
                <p className="mt-1 text-[13px] text-[var(--krds-muted)]">
                  신고번호를 선택해 상세 기록을 확인하세요.
                </p>
              </div>

              <div className="krds-table-wrap">
                <table className="krds-table">
                  <thead>
                    <tr>
                      <th>신고번호</th>
                      <th>권역 · 작물</th>
                      <th>최초 신고일</th>
                      <th>농민 추정 면적</th>
                      <th>자료 검토</th>
                      <th>현장 배정</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mergedCases.map((row) => (
                      <tr key={row.reportNumber}>
                        <td>
                          <button
                            type="button"
                            onClick={() => setView("case-detail")}
                            className="cursor-pointer font-bold text-[var(--krds-blue-dark)] hover:underline"
                          >
                            {row.reportNumber}
                          </button>
                        </td>
                        <td>{row.regionCrop}</td>
                        <td>{row.reportedDate}</td>
                        <td>{row.estimatedArea}</td>
                        <td>
                          <span className={`krds-pill ${row.reviewTone}`}>{row.reviewLabel}</span>
                        </td>
                        <td>
                          {allocationApproved && row.reportNumber === primaryCase.reportNumber
                            ? "배정 완료"
                            : row.assignmentLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  className="design-button blue-outline"
                  onClick={() => setView("reports")}
                >
                  <FigmaIcon name="icon-file-blue" size={18} />
                  전체 신고 목록
                </button>
                <button
                  type="button"
                  className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                  onClick={() => setView("allocation")}
                >
                  <FigmaIcon name="icon-calendar-dark" size={18} />
                  조사팀 배치 현황
                </button>
              </div>
              <p className="text-[12px] text-[var(--krds-muted)]">
                ¹ 시연 목록 일부 · 농민이 적은 추정치입니다. 현장 측정값은 조사대장에 별도로 표시합니다.
              </p>
            </section>
          </>
        )}

        {/* 02 & 03 · 신고 목록 / 보완 검토 대기 (89:250, 89:385) */}
        {(view === "reports" || view === "reports-pending") && (
          <>
            <div className="official-title-block">
              <h1>{view === "reports-pending" ? "보완 검토 대기" : "피해 신고 목록"}</h1>
              <p>
                {view === "reports-pending"
                  ? "추가 사진과 관찰 내용이 들어온 신고를 확인하세요."
                  : "신고번호와 권역, 각 단계의 처리 상태를 확인합니다. 아래는 36건 중 시연 사례 일부입니다."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setView("reports")}
                className={
                  view === "reports"
                    ? "design-button blue-primary"
                    : "design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                }
              >
                전체 사례
              </button>
              <button
                type="button"
                onClick={() => setView("reports-pending")}
                className={
                  view === "reports-pending"
                    ? "design-button blue-primary"
                    : "design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                }
              >
                보완 검토 대기 ({mergedCases.filter((c) => c.reviewTone === "amber").length}건)
              </button>
              <button
                type="button"
                onClick={() => setView("allocation")}
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
              >
                조사 배치 보기
              </button>
            </div>

            <div className="krds-table-wrap">
              <table className="krds-table">
                <thead>
                  <tr>
                    <th>신고번호</th>
                    <th>권역 · 작물</th>
                    <th>최초 신고일</th>
                    <th>농민 추정 면적</th>
                    <th>자료 검토</th>
                    <th>현장 배정</th>
                  </tr>
                </thead>
                <tbody>
                  {(view === "reports-pending"
                    ? mergedCases.filter((c) => c.reviewTone === "amber")
                    : mergedCases
                  ).map((row) => (
                    <tr key={row.reportNumber}>
                      <td>
                        <button
                          type="button"
                          onClick={() => setView("case-detail")}
                          className="cursor-pointer font-bold text-[var(--krds-blue-dark)] hover:underline"
                        >
                          {row.reportNumber}
                        </button>
                      </td>
                      <td>{row.regionCrop}</td>
                      <td>{row.reportedDate}</td>
                      <td>{row.estimatedArea}</td>
                      <td>
                        <span className={`krds-pill ${row.reviewTone}`}>{row.reviewLabel}</span>
                      </td>
                      <td>{row.assignmentLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {view === "reports" && (
              <div className="krds-info-box">
                <strong className="text-[14px]">검토 상태와 배정 상태는 별도입니다</strong>
                <p className="text-[14px]">
                  추가 자료를 검토하는 중에도 조사팀을 배정할 수 있습니다. 두 상태를 함께 확인해 주세요.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() =>
                  setView(view === "reports-pending" ? "review-compare" : "case-detail")
                }
              >
                {view === "reports-pending" ? "비교 자료 확인하기" : "첫 번째 신고 열기"}
              </button>
              {view === "reports-pending" && (
                <button
                  type="button"
                  className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                  onClick={() => setView("reports")}
                >
                  전체 사례로 돌아가기
                </button>
              )}
            </div>
          </>
        )}

        {/* 04 · 사건 상세 (89:486) */}
        {view === "case-detail" && (
          <>
            <div className="official-title-block">
              <div className="flex flex-wrap items-center gap-2 pb-2">
                <span className="krds-pill amber">추가 자료 검토 대기</span>
                <span className="krds-pill neutral">
                  {allocationApproved ? "현장 배정 완료" : "현장 배정 대기"}
                </span>
              </div>
              <h1>남원읍 노지감귤 우박 피해</h1>
              <p>가상 신고인 홍길동 · 12월 6일 우박 발생 · 12월 7일 최초 신고</p>
            </div>

            <div className="kpi-grid kpi-grid-3">
              <div className="kpi-card">
                <span className="kpi-label muted">전체 경작 면적</span>
                <strong className="kpi-value">3,300㎡</strong>
                <span className="kpi-sub">신고서에 기재된 농지 면적</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">최초 농민 추정</span>
                <strong className="kpi-value">1,000㎡</strong>
                <span className="kpi-sub">12월 7일 · 원본 보존</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label amber">추가 농민 추정</span>
                <strong className="kpi-value">1,800㎡</strong>
                <span className="kpi-sub">12월 11일 · 후속 관찰</span>
              </div>
            </div>

            <section className="space-y-3">
              <h2 className="text-[19px] font-bold text-[var(--krds-text)]">시점별 기록</h2>
              <div className="krds-table-wrap">
                <table className="krds-table">
                  <thead>
                    <tr>
                      <th>날짜</th>
                      <th>단계</th>
                      <th>보인 변화</th>
                      <th>증거</th>
                      <th>추정 면적</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>12월 7일</td>
                      <td>최초 신고</td>
                      <td>과피 상처와 과실 파손</td>
                      <td>사진 2장</td>
                      <td>1,000㎡</td>
                    </tr>
                    <tr>
                      <td>12월 9일</td>
                      <td>재관찰</td>
                      <td>기존 상처를 다시 확인</td>
                      <td>사진 2장</td>
                      <td>—</td>
                    </tr>
                    <tr>
                      <td>12월 11일</td>
                      <td>추가 관찰</td>
                      <td>변색·부패 의심·낙과</td>
                      <td>사진 3장</td>
                      <td className="font-bold text-[var(--krds-text)]">1,800㎡</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("review-compare")}
              >
                사진과 변화 비교하기
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("plan")}
              >
                조사 계획 열기
              </button>
            </div>
          </>
        )}

        {/* 05 · 자료 비교와 AI 근거 (89:634) */}
        {view === "review-compare" && (
          <>
            <div className="official-title-block">
              <h1>최초 신고와 추가 관찰 비교</h1>
              <p>같은 신고에 연결된 두 시점 자료입니다. 사진은 시연용이며 촬영 대상의 동일 여부는 확인되지 않았습니다.</p>
            </div>
            <KrdsStepper activeStep={2} />

            <div className="grid gap-4 md:grid-cols-2">
              <article className="kpi-card gap-4">
                <div className="flex items-center justify-between">
                  <strong className="text-[18px] text-[var(--krds-text)]">최초 신고</strong>
                  <span className="krds-pill neutral gap-1.5">
                    <FigmaIcon name="icon-calendar-dark" size={14} />
                    12월 7일
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-[110px] w-[118px] flex-none overflow-hidden rounded-xl border border-black/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/figma/citrus-stone.png"
                      alt="최초 신고 사진"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[13px] text-[var(--krds-muted)]">농민 추정 피해 면적</p>
                    <p className="text-[28px] font-bold text-[var(--krds-text)]">1,000㎡</p>
                    <p className="text-[13px] text-[var(--krds-text-2)]">과피 상처와 파손 · 사진 2장</p>
                  </div>
                </div>
              </article>

              <article className="kpi-card gap-4">
                <div className="flex items-center justify-between">
                  <strong className="text-[18px] text-[var(--krds-text)]">추가 관찰</strong>
                  <span className="krds-pill amber gap-1.5">
                    <FigmaIcon name="icon-calendar-dark" size={14} />
                    12월 11일
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-[110px] w-[118px] flex-none overflow-hidden rounded-xl border border-black/10">
                    <div
                      role="img"
                      aria-label="추가 관찰 낙과 사진"
                      className="sample-photo-crop"
                      style={{ backgroundPositionX: "100%" }}
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[13px] text-[var(--krds-muted)]">농민 추정 피해 면적</p>
                    <p className="text-[28px] font-bold text-[var(--krds-text)]">1,800㎡</p>
                    <p className="text-[13px] text-[var(--krds-text-2)]">변색·부패 의심·낙과 · 사진 3장</p>
                  </div>
                </div>
              </article>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="krds-info-box">
                <div className="flex items-center gap-2 font-bold">
                  <FigmaIcon name="icon-file-blue" size={18} />
                  사진에서 관찰된 변화
                </div>
                <p className="text-[14px] leading-relaxed">
                  추가 사진에서 열매가 땅에 떨어진 모습이 보입니다. 변색과 부패 의심은 농민의 기록입니다.
                </p>
              </div>
              <div className="krds-warn-box">
                <div className="flex items-center gap-2 font-bold">
                  <FigmaIcon name="icon-warning-amber" size={18} />
                  동일 대상 확인 불가
                </div>
                <p className="text-[14px] leading-relaxed">
                  다른 과실이나 다른 구역일 수 있어 피해 증가율과 원인을 확정할 수 없습니다. 현장에서 면적과 상태를 확인하세요.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("review-draft")}
              >
                <FigmaIcon name="icon-file-white" size={18} />
                보완 요청서 검토하기
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("case-detail")}
              >
                신고 원본 보기
              </button>
            </div>
          </>
        )}

        {/* 06 · 보완 요청서 초안 (89:750) */}
        {view === "review-draft" && (
          <>
            <div className="official-title-block">
              <h1>추가 자료 검토 결정</h1>
              <p>AI가 작성한 초안을 확인하고 담당자가 검토 결과를 선택합니다.</p>
            </div>
            <KrdsStepper activeStep={2} />

            <div className="kpi-card gap-3 bg-[var(--krds-surface)]">
              <span className="krds-pill amber w-fit">담당자 검토 대기</span>
              <h2 className="text-[18px] font-bold text-[var(--krds-text)]">보완 요청서 초안</h2>
              <p className="text-[15px] leading-relaxed text-[var(--krds-text)]">
                같은 농지에서 나무 전체와 밭 전경을 촬영해 주세요. 피해 범위는 현장에서 측정합니다.
              </p>
              <p className="text-[13px] text-[var(--krds-muted)]">
                농민 제출 자료 · 12월 11일 09:42 · 기존 추정 1,000㎡ / 추가 추정 1,800㎡ · 사진 3장
              </p>
            </div>

            <div className="krds-info-box">
              <strong className="text-[14px]">결정의 의미</strong>
              <p className="text-[14px]">
                수용 시 이번 자료를 검토 자료로 보관합니다. 공식 보완 접수 및 인정은 관할 기관 절차를 따르며, 시연 화면에서 담당자 판단을 기록합니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => {
                  setDecision("extra-check");
                  setView("review-result");
                }}
              >
                추가 확인으로 기록
              </button>
              <button
                type="button"
                className="design-button blue-outline"
                onClick={() => {
                  setDecision("accepted");
                  setView("review-result");
                }}
              >
                자료 수용
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => {
                  setDecision("deferred");
                  setView("review-result");
                }}
              >
                검토 보류
              </button>
              <button
                type="button"
                className="design-button"
                onClick={() => setView("review-compare")}
              >
                사진 비교로 돌아가기
              </button>
            </div>
          </>
        )}

        {/* 07/08/09 · 보완 검토 결과 (89:832, 89:906, 89:981) */}
        {view === "review-result" && (
          <>
            <div className="official-title-block">
              <span className="krds-pill green mb-2">검토 기록 완료</span>
              <h1>{decisionMeta[decision].title}</h1>
              <p>{decisionMeta[decision].desc}</p>
            </div>
            <KrdsStepper activeStep={2} />

            <div className="krds-info-box">
              <strong className="text-[14px]">기존 자료 연결 유지</strong>
              <p className="text-[14px]">
                이 결과는 시연용 담당자 검토 상태입니다. 최초 신고 원본과 이미 승인한 조사 일정은 바뀌지 않습니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("plan")}
              >
                현장조사 계획 열기
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("review-draft")}
              >
                보완 요청서 다시 보기
              </button>
            </div>
          </>
        )}

        {/* 10 · 조사 계획 (89:1055) */}
        {view === "plan" && (
          <>
            <div className="official-title-block">
              <h1>현장조사 계획</h1>
              <p>남원읍 노지감귤 · 방문 예상 60분 · 촬영 증거와 시점별 기록을 바탕으로 작성한 시연 계획</p>
            </div>
            <KrdsStepper activeStep={3} />

            <div className="krds-table-wrap">
              <table className="krds-table">
                <thead>
                  <tr>
                    <th>분류</th>
                    <th>확인할 일</th>
                    <th>근거</th>
                    <th>예상 작업</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">방문 확인</td>
                    <td>농지 위치와 작물이 신고와 일치하는지 확인</td>
                    <td>최초 신고 · 12월 7일</td>
                    <td>위치 및 작물 확인</td>
                  </tr>
                  <tr>
                    <td className="font-bold">증상 확인</td>
                    <td>감귤 상처·변색·부패 의심·낙과 확인</td>
                    <td>추가 관찰 · 12월 11일</td>
                    <td>사진과 대조</td>
                  </tr>
                  <tr>
                    <td className="font-bold">범위 확인</td>
                    <td>피해 범위 직접 측정과 현장 사진 첨부</td>
                    <td>최초·추가 농민 추정</td>
                    <td>측정값 기록</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="krds-warn-box">
              <strong className="text-[14px]">추가 자료가 들어오면 변경을 제안합니다</strong>
              <p className="text-[14px]">
                확정된 팀 배정은 자동 변경하지 않습니다. 담당자가 검토한 뒤에만 새 배정안을 적용합니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("allocation")}
              >
                조사팀 배치안 보기
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("review-compare")}
              >
                사진 비교로 돌아가기
              </button>
            </div>
          </>
        )}

        {/* 11 · 권역별 조사팀 배치안 (89:1167) */}
        {view === "allocation" && (
          <>
            <div className="official-title-block">
              <h1>권역별 조사팀 배치</h1>
              <p>가상 36건 · 조사팀 6개 · 팀당 6건 가정. 오늘 처리 예측은 실제 성과 수치가 아닙니다.</p>
            </div>
            <KrdsStepper activeStep={3} />

            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label muted">균등 배치 처리 예상</span>
                <strong className="kpi-value">30건</strong>
                <span className="kpi-sub">미배정 6건</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label green">추천 배치 처리 예상</span>
                <strong className="kpi-value">36건</strong>
                <span className="kpi-sub">미배정 0건</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">추천 기준</span>
                <strong className="kpi-value">권역 우선</strong>
                <span className="kpi-sub">가용시간과 오래된 대기 고려</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">현재 계획</span>
                <strong className="kpi-value">{allocationApproved ? "승인 완료" : "승인 전"}</strong>
                <span className="kpi-sub">확정 배정에 영향 없음</span>
              </div>
            </div>

            <div className="krds-table-wrap">
              <table className="krds-table">
                <thead>
                  <tr>
                    <th>권역</th>
                    <th>대기 신고</th>
                    <th>균등 배치</th>
                    <th>추천 배치</th>
                    <th>예상 처리</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">남원읍</td>
                    <td>18건</td>
                    <td>2팀 · 12건</td>
                    <td className="font-bold text-[var(--krds-blue-dark)]">3팀</td>
                    <td>18건 처리</td>
                  </tr>
                  <tr>
                    <td className="font-bold">성산읍</td>
                    <td>12건</td>
                    <td>2팀 · 12건</td>
                    <td className="font-bold text-[var(--krds-blue-dark)]">2팀</td>
                    <td>12건 처리</td>
                  </tr>
                  <tr>
                    <td className="font-bold">표선면</td>
                    <td>6건</td>
                    <td>2팀 · 12건</td>
                    <td className="font-bold text-[var(--krds-blue-dark)]">1팀</td>
                    <td>6건 처리</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="krds-warn-box">
              <div className="flex items-center gap-2 font-bold">
                <FigmaIcon name="icon-warning-amber" size={18} />
                변경 승인이 필요합니다
              </div>
              <p className="text-[14px]">
                신고 자료가 추가로 들어온 경우에도 기존 배정은 유지하고, 담당자 확인을 거쳐 이 배치안을 적용합니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("allocation-confirm")}
              >
                배치 승인 내용 확인
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("plan")}
              >
                조사 계획 보기
              </button>
            </div>
          </>
        )}

        {/* 12 · 조사 배정 승인 확인 (89:1304) */}
        {view === "allocation-confirm" && (
          <>
            <div className="official-title-block">
              <h1>이 배치안을 승인할까요?</h1>
              <p>권역과 조사팀의 방문 건수를 검토하세요. 승인하면 시연 배정 결과를 확인할 수 있습니다.</p>
            </div>
            <KrdsStepper activeStep={3} />

            <div className="krds-table-wrap">
              <table className="krds-table">
                <thead>
                  <tr>
                    <th>권역</th>
                    <th>조사팀</th>
                    <th>배정 건수</th>
                    <th>방문 순서</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">남원읍</td>
                    <td>1·2·3팀</td>
                    <td>18건</td>
                    <td>오래 대기한 건부터</td>
                  </tr>
                  <tr>
                    <td className="font-bold">성산읍</td>
                    <td>4·5팀</td>
                    <td>12건</td>
                    <td>권역 내 묶음</td>
                  </tr>
                  <tr>
                    <td className="font-bold">표선면</td>
                    <td>6팀</td>
                    <td>6건</td>
                    <td>권역 내 묶음</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => {
                  setAllocationApproved(true);
                  setView("allocation-done");
                }}
              >
                시연 배치 승인하기
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("allocation")}
              >
                배치안으로 돌아가기
              </button>
            </div>
          </>
        )}

        {/* 13 · 배정 승인 결과 (89:1408) */}
        {view === "allocation-done" && (
          <>
            <div className="official-title-block">
              <span className="krds-pill green mb-2">배정 완료</span>
              <h1>조사팀 배치가 저장됐습니다</h1>
              <p>남원읍 1·2·3팀 · 성산읍 4·5팀 · 표선면 6팀. 아래 방문 목록은 1팀의 시연 예시입니다.</p>
            </div>
            <KrdsStepper activeStep={3} />

            <div className="krds-table-wrap">
              <table className="krds-table">
                <thead>
                  <tr>
                    <th>방문 순서</th>
                    <th>신고번호</th>
                    <th>지역·작물</th>
                    <th>예상 시간</th>
                    <th>상태</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">01</td>
                    <td className="font-bold text-[var(--krds-blue-dark)]">{primaryCase.reportNumber}</td>
                    <td>남원읍 · 노지감귤</td>
                    <td>60분</td>
                    <td>
                      <span className="krds-pill blue">현장 확인</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="font-bold">02</td>
                    <td>JEJU-2026-0004</td>
                    <td>남원읍 · 노지감귤</td>
                    <td>30분</td>
                    <td>
                      <span className="krds-pill neutral">방문 대기</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("ledger-draft")}
              >
                조사대장으로 이동
              </button>
              <Link
                href="/inspector"
                className="design-button blue-outline"
              >
                현장조사 모바일 열기
              </Link>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("dashboard")}
              >
                대시보드로 돌아가기
              </button>
            </div>
          </>
        )}

        {/* 14 · 조사대장 초안 (89:1518) */}
        {view === "ledger-draft" && (
          <>
            <div className="official-title-block">
              <h1>농업피해 조사대장 초안</h1>
              <p>현장 사진과 직접 측정값을 기반으로 작성된 시연 초안입니다. 담당자가 검토한 뒤 확정합니다.</p>
            </div>
            <KrdsStepper activeStep={4} />

            <div className="kpi-grid kpi-grid-3">
              <div className="kpi-card">
                <span className="kpi-label muted">최초 농민 추정</span>
                <strong className="kpi-value">1,000㎡</strong>
                <span className="kpi-sub">12월 7일 최초 신고</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label amber">추가 농민 추정</span>
                <strong className="kpi-value">1,800㎡</strong>
                <span className="kpi-sub">12월 11일 관찰 기록</span>
              </div>
              <div className="kpi-card border-[var(--krds-blue)] bg-[var(--krds-blue-soft)]">
                <span className="kpi-label">현장 직접 측정</span>
                <strong className="kpi-value">1,620㎡</strong>
                <span className="kpi-sub">12월 13일 방문 · 시연값</span>
              </div>
            </div>

            <div className="krds-table-wrap">
              <table className="krds-table">
                <thead>
                  <tr>
                    <th>확인 항목</th>
                    <th>현장 결과</th>
                    <th>연결 근거</th>
                    <th>검토 표시</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">농지와 작물</td>
                    <td>일치</td>
                    <td>현장 사진 E-13-01</td>
                    <td>
                      <span className="krds-pill green">확인됨</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="font-bold">과실 상처·낙과</td>
                    <td>관찰됨</td>
                    <td>현장 사진 E-13-02</td>
                    <td>
                      <span className="krds-pill green">확인됨</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="font-bold">부패 의심</td>
                    <td>확인 어려움</td>
                    <td>추가 관찰 E-11-03</td>
                    <td>
                      <span className="krds-pill amber">추가 확인</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="font-bold">재해 관련성</td>
                    <td>추가 확인 필요</td>
                    <td>최초 신고와 현장 기록</td>
                    <td>
                      <span className="krds-pill neutral">담당자 판단</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("ledger-edit")}
              >
                조사 의견 검토·수정
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("allocation-done")}
              >
                현장 배정 결과 보기
              </button>
            </div>
          </>
        )}

        {/* 15 · 조사 의견 수정 (89:1648) */}
        {view === "ledger-edit" && (
          <>
            <div className="official-title-block">
              <h1>조사 의견 검토</h1>
              <p>현장에서 확인한 사실, 확인이 어려운 사항과 근거 문구를 구분해 검토하세요.</p>
            </div>
            <KrdsStepper activeStep={4} />

            <label className="block space-y-2">
              <span className="text-[14px] font-bold text-[var(--krds-text)]">담당자 의견</span>
              <textarea
                rows={5}
                value={opinionText}
                onChange={(e) => setOpinionText(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--krds-border)] bg-[var(--krds-bg)] p-4 text-[15px] leading-relaxed text-[var(--krds-text)] outline-none focus:border-[var(--krds-blue)]"
              />
            </label>

            <div className="krds-warn-box">
              <strong className="text-[14px]">확정 전에 승인 내용을 검토하세요</strong>
              <p className="text-[14px]">
                시연 단계는 조사대장 확인에 한정됩니다. 재해 인정이나 지원금 지급 결정을 의미하지 않습니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("ledger-confirm")}
              >
                조사대장 확정 확인
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("ledger-draft")}
              >
                초안으로 돌아가기
              </button>
            </div>
          </>
        )}

        {/* 16 · 조사대장 확정 확인 (89:1726) */}
        {view === "ledger-confirm" && (
          <>
            <div className="official-title-block">
              <h1>조사대장을 확정할까요?</h1>
              <p>신고번호, 시연 측정값과 남은 확인 사항을 한 번 더 살펴보세요.</p>
            </div>
            <KrdsStepper activeStep={4} />

            <div className="report-summary border border-[var(--krds-border)]">
              <dl>
                <div>
                  <dt>신고번호</dt>
                  <dd>{primaryCase.reportNumber}</dd>
                </div>
                <div>
                  <dt>현장 측정 면적</dt>
                  <dd>1,620㎡ · 시연값</dd>
                </div>
                <div>
                  <dt>남은 사항</dt>
                  <dd>부패 의심 증상과 재해 관련성 확인 필요</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => {
                  setLedgerConfirmed(true);
                  setView("ledger-done");
                }}
              >
                시연 조사대장 확정
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("ledger-edit")}
              >
                의견으로 돌아가기
              </button>
            </div>
          </>
        )}

        {/* 17 · 조사 완료 (89:1801) */}
        {view === "ledger-done" && (
          <>
            <div className="official-title-block">
              <span className="krds-pill green mb-2">
                {ledgerConfirmed ? "조사대장 확정 완료" : "조사대장 확인"}
              </span>
              <h1>시연 조사대장이 저장됐습니다</h1>
              <p>확정한 내용과 계속 확인할 사항을 같은 신고번호에 보관합니다.</p>
            </div>
            <KrdsStepper activeStep={4} />

            <div className="krds-info-box">
              <strong className="text-[15px]">
                {primaryCase.reportNumber} · 홍길동 농가 · 현장 측정 1,620㎡
              </strong>
              <p className="text-[14px] whitespace-pre-line">{opinionText}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                onClick={() => setView("case-detail")}
              >
                신고 상세 보기
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={() => setView("dashboard")}
              >
                대시보드로 돌아가기
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

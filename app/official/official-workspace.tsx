"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { confirmAllocation, proposeAllocation } from "../actions";
import { formatArea, formatShortDate } from "../lib/format";
import { PHOTO_DAMAGE_STYLE, type PhotoDamageStatus } from "../lib/photo-damage";
import type { Allocation, Report, Team } from "../lib/types";
import { AiAnalysisOverlay } from "../ui/ai-progress-overlay";
import { FigmaIcon } from "../ui/figma-icon";
import { DAMAGE_STYLE, JejuDamageMap, regionDamageLevel } from "./jeju-damage-map";

type OfficialView =
  | "dashboard"
  | "map"
  | "analytics"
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
type MapDisasterFilter = "HAIL" | "STRONG_WIND" | "COLD_DAMAGE";
type MapStatusFilter = "ALL" | "PENDING" | "UNASSIGNED" | "ASSIGNED";

type DemoCase = {
  reportNumber: string;
  region: string;
  regionCrop: string;
  reportedDate: string;
  estimatedArea: string;
  areaChange: string;
  symptoms: string;
  teamLabel: string;
  reviewLabel: string;
  reviewTone: "amber" | "green" | "neutral";
  assignmentLabel: string;
  liveId?: number;
  virtual?: boolean;
  village?: string | null;
  damageAreaM2?: number | null;
  photoDamageStatus?: PhotoDamageStatus;
};

function PhotoDamageLabel({ row }: { row: DemoCase }) {
  const status = row.photoDamageStatus ?? "UNKNOWN";
  return (
    <div title={status === "UNKNOWN" ? undefined : row.symptoms}>
      <span className="font-semibold" style={{ color: PHOTO_DAMAGE_STYLE[status].color }}>
        {PHOTO_DAMAGE_STYLE[status].label}
      </span>
      {status !== "UNKNOWN" && <div className="text-xs text-[var(--krds-text-2)]">{row.symptoms}</div>}
    </div>
  );
}

function CaseDetailsLink({
  row,
  openDemoCase,
  className = "cursor-pointer font-bold text-[var(--krds-blue-dark)] hover:underline",
  children = row.reportNumber,
}: {
  row: DemoCase;
  openDemoCase: () => void;
  className?: string;
  children?: ReactNode;
}) {
  if (row.liveId != null && !row.virtual) {
    return <Link href={`/official/reports/${row.liveId}`} className={className}>{children}</Link>;
  }
  return <button type="button" onClick={openDemoCase} className={className}>{children}</button>;
}

const SEED_CASES: DemoCase[] = [
  {
    reportNumber: "JEJU-2026-0001",
    region: "남원읍",
    regionCrop: "남원읍 · 노지감귤",
    reportedDate: "12월 7일",
    estimatedArea: "1,800㎡",
    areaChange: "1,000㎡ → 1,800㎡ (추가 +800㎡)",
    symptoms: "과피 상처 → 변색·부패 의심·낙과",
    teamLabel: "남원읍 조사 1팀 (예상 60분)",
    reviewLabel: "보완 검토",
    reviewTone: "amber",
    assignmentLabel: "조사 대기",
  },
  {
    reportNumber: "JEJU-2026-0002",
    region: "성산읍",
    regionCrop: "성산읍 · 월동무",
    reportedDate: "12월 8일",
    estimatedArea: "720㎡",
    areaChange: "720㎡ (최초 신고)",
    symptoms: "잎 손상 · 표면 상처",
    teamLabel: "성산읍 조사 4팀 (예상 45분)",
    reviewLabel: "검토 완료",
    reviewTone: "green",
    assignmentLabel: "배정 완료",
  },
  {
    reportNumber: "JEJU-2026-0003",
    region: "표선면",
    regionCrop: "표선면 · 노지감귤",
    reportedDate: "12월 9일",
    estimatedArea: "540㎡",
    areaChange: "540㎡ (최초 신고)",
    symptoms: "과피 상처 · 낙과",
    teamLabel: "표선면 조사 6팀 (예상 40분)",
    reviewLabel: "자료 확인",
    reviewTone: "neutral",
    assignmentLabel: "조사 대기",
  },
];

/** 가상 신고(seed)의 신고인 ID 접두어. Backend DemoReportSeeder와 같다. */
export const VIRTUAL_FARMER_PREFIX = "virtual-farmer-";

const MAP_REGION_NAMES = ["남원읍", "성산읍", "표선면"] as const;
/** 한 팀이 하루에 맡는 기본 건수 (가용 360분 / 기본 60분). 배치 규칙의 가정값과 같다. */
const CASES_PER_TEAM = 6;

function regionStats(cases: { region: string; damageAreaM2?: number | null }[]) {
  const total = cases.length || 1;
  return MAP_REGION_NAMES.map((region) => {
    const inRegion = cases.filter((c) => c.region === region);
    const count = inRegion.length;
    const damageM2 = inRegion.reduce((sum, c) => sum + (c.damageAreaM2 ?? 0), 0);
    const style = DAMAGE_STYLE[regionDamageLevel(damageM2)];
    return {
      region,
      count,
      damageM2,
      percent: Math.round((count / total) * 100),
      level: `피해 ${style.label}`,
      teams: `추천 ${Math.ceil(count / CASES_PER_TEAM)}팀`,
      barColor: style.stroke,
    };
  });
}

/** "서귀포시 남원읍 위미리 (가상 농지 33)"에서 리 이름을 꺼낸다. */
function villageOf(location: string | null | undefined) {
  return location?.match(/\S+리(?=\s|$|\()/)?.[0] ?? null;
}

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

export function OfficialWorkspace({
  liveReports,
  photoDamageByReport,
  teams = [],
  pendingSupplementReportIds = [],
}: {
  liveReports: Report[];
  photoDamageByReport: Record<number, { status: PhotoDamageStatus; symptoms: string }>;
  teams?: Team[];
  pendingSupplementReportIds?: number[];
}) {
  const [allocation, setAllocation] = useState<Allocation | null>(null);
  const [allocationError, setAllocationError] = useState<string | null>(null);
  const [allocationPending, startAllocation] = useTransition();
  const [view, setView] = useState<OfficialView>("dashboard");
  const [decision, setDecision] = useState<ReviewDecision>("accepted");
  const [allocationApproved, setAllocationApproved] = useState(false);
  const [ledgerConfirmed, setLedgerConfirmed] = useState(false);
  const [govSubmissionGenerated, setGovSubmissionGenerated] = useState(false);
  const [mapDisasterFilter, setMapDisasterFilter] = useState<MapDisasterFilter>("HAIL");
  const [mapStatusFilter, setMapStatusFilter] = useState<MapStatusFilter>("ALL");
  const [selectedMapRegion, setSelectedMapRegion] = useState<string>("남원읍");
  const [selectedMapCaseId, setSelectedMapCaseId] = useState<string | null>(null);
  const [opinionText, setOpinionText] = useState(
    "농지와 작물이 신고 내용과 일치합니다. 감귤 상처와 낙과를 현장에서 확인했으며, 실제 측정 면적은 1,620㎡입니다.\n부패 의심 증상과 최초 우박의 관련성은 추가 확인이 필요합니다.",
  );

  const liveCases: DemoCase[] = liveReports
    .filter((r) => r.status !== "DRAFT" && r.reportNumber)
    .map((r) => ({
      reportNumber: r.reportNumber ?? `JEJU-${r.id}`,
      region: r.region ?? "남원읍",
      regionCrop: [r.region ?? "서귀포시", r.cropType ?? "작물 미입력"].join(" · "),
      reportedDate: formatShortDate(r.reportedAt ?? r.createdAt),
      estimatedArea: formatArea(r.initialDamageAreaM2),
      areaChange: r.initialDamageAreaM2 != null
        ? `${formatArea(r.initialDamageAreaM2)} (최초 신고)`
        : "추정 면적 미확인",
      symptoms: photoDamageByReport[r.id]?.symptoms || "미확인",
      teamLabel: r.status === "SUBMITTED" ? "배정 전 (기본 60분 가정)" : "조사팀 배정 완료",
      reviewLabel: pendingSupplementReportIds.includes(r.id) ? "보완 검토" : "접수 완료",
      reviewTone: pendingSupplementReportIds.includes(r.id) ? "amber" : "neutral",
      assignmentLabel: r.status === "SUBMITTED" ? "조사 대기" : "배정 완료",
      liveId: r.id,
      virtual: r.farmerId.startsWith(VIRTUAL_FARMER_PREFIX),
      village: villageOf(r.location),
      damageAreaM2: r.initialDamageAreaM2,
      photoDamageStatus: photoDamageByReport[r.id]?.status,
    }));

  // 백엔드에 신고가 있으면 그 데이터만 쓴다. 비어 있을 때(백엔드 미연결)만 화면 시안용 예시 3건을 보여준다.
  const mergedCases = (liveCases.length > 0 ? liveCases : SEED_CASES).toSorted((a, b) =>
    a.reportNumber.localeCompare(b.reportNumber),
  );
  const primaryCase = mergedCases.find((c) => !c.virtual) ?? mergedCases[0] ?? SEED_CASES[0];
  const totalCases = mergedCases.length;
  const pendingCases = mergedCases.filter((c) => c.reviewTone === "amber");
  const REGION_STATS = regionStats(mergedCases);
  const topRegion = REGION_STATS.toSorted((a, b) => b.count - a.count)[0];
  const regionSummary = REGION_STATS.map((r) => `${r.region} ${r.count}`).join(" · ");
  const recommendedTeams = REGION_STATS.reduce((sum, r) => sum + Math.ceil(r.count / CASES_PER_TEAM), 0);
  const casesInSelectedRegion = mergedCases.filter((c) => c.region === selectedMapRegion);
  const selectedMapCase =
    mergedCases.find((c) => c.reportNumber === selectedMapCaseId) ??
    casesInSelectedRegion.find((c) => !c.virtual) ??
    casesInSelectedRegion[0] ??
    primaryCase;

  // 조사팀 배치 (Figma 89:1167, 89:1304, 89:1408). 백엔드 배치 규칙의 결과를 그대로 보여준다.
  const caseById = new Map(mergedCases.filter((c) => c.liveId).map((c) => [c.liveId as number, c]));
  const teamName = (id: number) => teams.find((t) => t.id === id)?.name.replace("가상 조사팀 ", "") ?? `${id}`;
  const waitingByRegion = (region: string) =>
    mergedCases.filter((c) => c.region === region && c.assignmentLabel === "조사 대기").length;
  // 균등 배치: 6팀을 세 권역에 2팀씩 고정하고 팀당 6건까지 맡기는 단순 비교안 (시뮬레이션).
  const evenTeamsPerRegion = Math.max(1, Math.floor((teams.length || 6) / MAP_REGION_NAMES.length));
  const evenCapacity = evenTeamsPerRegion * CASES_PER_TEAM;
  const evenHandled = MAP_REGION_NAMES.reduce((sum, r) => sum + Math.min(waitingByRegion(r), evenCapacity), 0);
  const waitingTotal = MAP_REGION_NAMES.reduce((sum, r) => sum + waitingByRegion(r), 0);
  const visitsIn = (region: string) =>
    (allocation?.assignments ?? []).filter((a) => caseById.get(a.reportId)?.region === region);
  const teamsIn = (region: string) => [...new Set(visitsIn(region).map((a) => a.teamId))].toSorted((a, b) => a - b);
  const firstTeamVisits = allocation
    ? allocation.assignments
        .filter((a) => a.teamId === allocation.assignments[0]?.teamId)
        .toSorted((a, b) => a.visitOrder - b.visitOrder)
    : [];
  const openAllocation = () => {
    setView("allocation");
    if (allocation?.status === "CONFIRMED") return;
    setAllocationError(null);
    startAllocation(async () => {
      const result = await proposeAllocation();
      if (result.allocation) setAllocation(result.allocation);
      else setAllocationError(result.error ?? "배치안을 만들지 못했습니다.");
    });
  };

  const activeNav = (() => {
    if (view === "dashboard") return "dashboard";
    if (view === "map" || view === "analytics") return "map";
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
      case "map":
        return "홈 > 행정 업무 > 제주 농가 피해 지도 대시보드";
      case "analytics":
        return "홈 > 행정 업무 > 피해 지도 현황 > 피해 원인·통계 분석 및 정부 지원 상신";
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
        return "홈 > 행정 업무 > 조사팀 배치안";
      case "allocation-confirm":
        return "홈 > 행정 업무 > 조사팀 배치 승인";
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
      icon: "icon-clock-muted",
      activeIcon: "icon-clock-blue",
    },
    {
      key: "map",
      label: "피해 지도 현황",
      target: "map" as OfficialView,
      icon: "icon-pin-slate",
      activeIcon: "icon-pin-blue",
    },
    {
      key: "reports",
      label: "신고 목록",
      target: "reports" as OfficialView,
      icon: "icon-file-muted",
      activeIcon: "icon-file-blue",
    },
    {
      key: "review",
      label: "보완 검토",
      target: "review-compare" as OfficialView,
      icon: "icon-gallery-muted",
      activeIcon: "icon-gallery-blue",
    },
    {
      key: "allocation",
      label: "조사팀 배치",
      target: "allocation" as OfficialView,
      icon: "icon-calendar-muted",
      activeIcon: "icon-calendar-blue",
    },
    {
      key: "ledger",
      label: "조사대장",
      target: "ledger-draft" as OfficialView,
      icon: "icon-checklist-muted",
      activeIcon: "icon-checklist-blue",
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
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => (item.target === "allocation" ? openAllocation() : setView(item.target))}
                className={isActive ? "official-nav-item active" : "official-nav-item"}
              >
                <FigmaIcon name={isActive ? item.activeIcon : item.icon} size={20} />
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
        <AiAnalysisOverlay open={allocationPending && view === "allocation"} preset="allocation" />
        <header className="official-topbar">
          <p className="official-breadcrumb">{breadcrumb}</p>
          <span className="official-env-badge">서귀포시 감귤유통과</span>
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
                <strong className="kpi-value">{totalCases}건</strong>
                <span className="kpi-sub">남원읍 · 성산읍 · 표선면</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label amber">추가 자료 검토 대기</span>
                <strong className="kpi-value">{pendingCases.length}건</strong>
                <span className="kpi-sub">오늘 확인할 보완 자료</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">균등 배치 미배정</span>
                <strong className="kpi-value">{waitingTotal - evenHandled}건</strong>
                <span className="kpi-sub">권역별 배정 대기 {waitingTotal}건 중 (시뮬레이션)</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label green">가용 조사팀</span>
                <strong className="kpi-value">{teams.length || 6}팀</strong>
                <span className="kpi-sub">권역별로 배치 가능</span>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
              <div className="krds-info-box justify-center">
                <strong className="text-[16px] text-[var(--krds-text)]">오늘 먼저 볼 신고</strong>
                <p className="text-[15px] font-bold text-[var(--krds-text)]">
                  {primaryCase.reportNumber} &nbsp;·&nbsp;{" "}
                  {primaryCase.regionCrop.replace(" · ", " ")}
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
                      <th>AI 사진 피해 추정</th>
                      <th>자료 검토</th>
                      <th>현장 배정</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[primaryCase, ...mergedCases.filter((c) => c !== primaryCase)].slice(0, 5).map((row) => (
                      <tr key={row.reportNumber}>
                        <td>
                          <CaseDetailsLink row={row} openDemoCase={() => setView("case-detail")} />
                        </td>
                        <td>{row.regionCrop}</td>
                        <td>{row.reportedDate}</td>
                        <td>{row.estimatedArea}</td>
                        <td><PhotoDamageLabel row={row} /></td>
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
                  onClick={openAllocation}
                >
                  <FigmaIcon name="icon-calendar-dark" size={18} />
                  조사팀 배치 현황
                </button>
                <button
                  type="button"
                  className="design-button blue-outline"
                  onClick={() => setView("map")}
                >
                  <FigmaIcon name="icon-pin-blue" size={18} />
                  제주 피해 지도 보기
                </button>
              </div>
              <p className="text-[12px] text-[var(--krds-muted)]">
                * 농민 추정 면적은 참고치이며, 최종 면적은 현장조사 결과에 따릅니다.
              </p>
            </section>
          </>
        )}

        {/* 18 · 공무원 / 제주 피해 지도 대시보드 (152:634) */}
        {view === "map" && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--krds-divider)] pb-4">
              <div>
                <h1 className="text-[28px] font-bold tracking-tight text-[var(--krds-text)]">
                  제주 농가 피해 지도 현황
                </h1>
                <p className="mt-1 text-[15px] text-[var(--krds-text-2)]">
                  2026년 12월 6일 제주 우박 피해 접수 농가({totalCases}건)의 밀집 구역과 현장조사 배정 현황을 지도에서 한눈에 확인합니다.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                  onClick={() => setView("dashboard")}
                >
                  <FigmaIcon name="icon-clock-dark" size={18} />
                  요약 대시보드
                </button>
                <button
                  type="button"
                  className="design-button blue-primary"
                  onClick={() => setView("analytics")}
                >
                  원인·통계 및 정부 건의 →
                </button>
              </div>
            </div>

            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">전체 피해 접수</span>
                <strong className="kpi-value">{totalCases}건</strong>
                <span className="kpi-sub">{regionSummary}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label text-[#dc2626]!">피해 집중 구역</span>
                <strong className="kpi-value text-[#dc2626]!">
                  {topRegion.region} {topRegion.count}건
                </strong>
                <span className="kpi-sub">전체 접수의 {topRegion.percent}% 집중 ({topRegion.level})</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label amber">보완 자료 검토 대기</span>
                <strong className="kpi-value">{pendingCases.length}건</strong>
                <span className="kpi-sub">
                  {pendingCases.length > 0
                    ? `${pendingCases[0].reportNumber} 외 추가 관찰 자료`
                    : "검토할 추가 자료가 없습니다"}
                </span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label green">권역 재배치 추천</span>
                <strong className="kpi-value">
                  {recommendedTeams}팀 · {totalCases}건
                </strong>
                <span className="kpi-sub">
                  {REGION_STATS.map((r) => `${r.region.slice(0, 2)} ${Math.ceil(r.count / CASES_PER_TEAM)}팀`).join(" · ")}
                </span>
              </div>
            </div>

            {/* Filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--krds-border)] bg-[var(--krds-surface)] px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[13px] font-bold text-[var(--krds-text)]">재해 유형</span>
                {(
                  [
                    { id: "HAIL", label: `우박 (${totalCases})` },
                    { id: "STRONG_WIND", label: "강풍 (0)" },
                    { id: "COLD_DAMAGE", label: "냉해 (0)" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={mapDisasterFilter === item.id}
                    onClick={() => setMapDisasterFilter(item.id)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
                      mapDisasterFilter === item.id
                        ? "border-[var(--krds-blue)] bg-[var(--krds-blue-soft)] text-[var(--krds-blue-dark)]"
                        : "border-[var(--krds-border)] bg-[var(--krds-bg)] text-[var(--krds-text-2)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[13px] font-bold text-[var(--krds-text)]">상태</span>
                {(
                  [
                    { id: "ALL", label: "전체" },
                    { id: "PENDING", label: "보완 검토 대기" },
                    { id: "UNASSIGNED", label: "미배정" },
                    { id: "ASSIGNED", label: "배정 완료" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={mapStatusFilter === item.id}
                    onClick={() => setMapStatusFilter(item.id)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
                      mapStatusFilter === item.id
                        ? "border-[var(--krds-blue)] bg-[var(--krds-blue-soft)] text-[var(--krds-blue-dark)]"
                        : "border-[var(--krds-border)] bg-[var(--krds-bg)] text-[var(--krds-text-2)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Map + Detail 2-column layout (Figma 152:634) */}
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <section className="kpi-card gap-3 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[18px] font-bold text-[var(--krds-text)]">
                    제주특별자치도 농가 피해 분포 지도
                  </h2>
                  <span className="text-[12px] text-[var(--krds-muted)]">
                    신고 점은 AI 사진 추정, 읍면 색은 농민 추정 면적 합계
                  </span>
                </div>

                <JejuDamageMap
                  cases={mergedCases.map((c) => ({
                    id: c.reportNumber,
                    region: c.region,
                    label: `${c.reportNumber} · ${c.regionCrop} · ${PHOTO_DAMAGE_STYLE[c.photoDamageStatus ?? "UNKNOWN"].label}`,
                    village: c.village,
                    damageAreaM2: c.damageAreaM2,
                    photoDamageStatus: c.photoDamageStatus ?? "UNKNOWN",
                  }))}
                  selectedRegion={selectedMapRegion}
                  selectedCaseId={selectedMapCase.reportNumber}
                  onSelectRegion={(region) => {
                    setSelectedMapRegion(region);
                    setSelectedMapCaseId(null);
                  }}
                  onSelectCase={setSelectedMapCaseId}
                />

                {/* Interactive region quick-select pills */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-col gap-1.5 text-[12px] text-[var(--krds-text-2)]">
                    <div className="flex flex-wrap items-center gap-3">
                      <strong className="font-bold text-[var(--krds-text)]">점 · AI 사진 피해 추정</strong>
                      {Object.entries(PHOTO_DAMAGE_STYLE).map(([status, { color, label }]) => (
                        <span key={status} className="inline-flex items-center gap-1.5">
                          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                          {label}
                        </span>
                      ))}
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#256ef4]" />
                        선택 농가
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <strong className="font-bold text-[var(--krds-text)]">읍면 · 추정 피해 면적 합계</strong>
                      {(["severe", "caution", "minor"] as const).map((level) => (
                        <span key={level} className="inline-flex items-center gap-1.5">
                          <span
                            className="inline-block h-2.5 w-3.5 rounded-sm border"
                            style={{ background: DAMAGE_STYLE[level].fill, borderColor: DAMAGE_STYLE[level].stroke }}
                          />
                          {DAMAGE_STYLE[level].label}{" "}
                          {level === "severe" ? "(2ha 이상)" : level === "caution" ? "(1~2ha)" : "(1ha 미만)"}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {REGION_STATS.map((r) => (
                      <button
                        key={r.region}
                        type="button"
                        onClick={() => setSelectedMapRegion(r.region)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[12px] font-bold transition ${
                          selectedMapRegion === r.region
                            ? "border-[var(--krds-blue)] bg-[var(--krds-blue-soft)] text-[var(--krds-blue-dark)]"
                            : "border-[var(--krds-border)] bg-[var(--krds-bg)] text-[var(--krds-text-2)]"
                        }`}
                      >
                        {r.region} {r.count}건
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <aside className="flex flex-col gap-4">
                <section className="kpi-card gap-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[17px] font-bold text-[var(--krds-text)]">선택 농가 상세</h2>
                    <span className={`krds-pill ${selectedMapCase.reviewTone}`}>
                      {selectedMapCase.reviewLabel === "보완 검토"
                        ? "보완 검토 대기"
                        : selectedMapCase.reviewLabel}
                    </span>
                  </div>

                  <div className="report-summary border border-[var(--krds-divider)] bg-[var(--krds-surface)] p-4">
                    <dl className="gap-2.5!">
                      <div>
                        <dt className="text-[13px]!">신고번호</dt>
                        <dd className="text-[13px]!">{selectedMapCase.reportNumber}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px]!">농지 · 작물</dt>
                        <dd className="text-[13px]!">서귀포시 {selectedMapCase.regionCrop}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px]!">신고 피해 변화</dt>
                        <dd className="text-[13px]!">{selectedMapCase.areaChange}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px]!">AI 사진 피해 추정</dt>
                        <dd className="text-[13px]! font-medium!"><PhotoDamageLabel row={selectedMapCase} /></dd>
                      </div>
                      <div>
                        <dt className="text-[13px]!">현장 배정</dt>
                        <dd className="text-[13px]! font-medium!">{selectedMapCase.teamLabel}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <CaseDetailsLink
                      row={selectedMapCase}
                      className="design-button blue-primary text-[14px]"
                      openDemoCase={() => setView("case-detail")}
                    >
                      <FigmaIcon name="icon-file-white" size={16} />
                      사건 상세 열기
                    </CaseDetailsLink>
                    <button
                      type="button"
                      className="design-button blue-outline text-[14px]"
                      onClick={() => setView("review-compare")}
                    >
                      <FigmaIcon name="icon-gallery-blue" size={16} />
                      보완 자료 비교
                    </button>
                  </div>
                </section>

                <section className="kpi-card gap-3 p-5">
                  <h2 className="text-[17px] font-bold text-[var(--krds-text)]">
                    권역별 피해 집중 · 조사팀 배치
                  </h2>
                  <div className="space-y-3">
                    {REGION_STATS.map((r) => (
                      <button
                        key={r.region}
                        type="button"
                        onClick={() => setSelectedMapRegion(r.region)}
                        className="block w-full cursor-pointer space-y-1.5 text-left"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-[13px]">
                          <strong className="text-[var(--krds-text)]">
                            {r.region} ({r.level})
                          </strong>
                          <span className="text-[12px] text-[var(--krds-muted)]">
                            {r.count}건 · {r.percent}% · {r.teams}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--krds-divider)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${r.percent}%`, background: r.barColor }}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="design-button mt-1 w-full border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                    onClick={openAllocation}
                  >
                    <FigmaIcon name="icon-calendar-dark" size={18} />
                    권역별 조사팀 배치안 보기
                  </button>
                </section>
              </aside>
            </div>
          </>
        )}

        {/* 19 · 공무원 / 피해 원인·통계 분석 & 정부 지원 상신 (217:702) */}
        {view === "analytics" && (() => {
          const openFieldCount = mergedCases.filter((c) => c.regionCrop.includes("노지감귤")).length;
          const houseCount = mergedCases.filter((c) => c.regionCrop.includes("하우스")).length;
          const radishCount = Math.max(0, totalCases - openFieldCount - houseCount);
          const pctOf = (count: number) => (totalCases > 0 ? Math.round((count / totalCases) * 100) : 0);
          const openFieldPct = pctOf(openFieldCount);
          const housePct = pctOf(houseCount);
          const radishPct = Math.max(0, 100 - openFieldPct - housePct);
          const cropRows = [
            {
              name: "노지감귤 (남원읍·표선면 집중)",
              count: openFieldCount,
              pct: openFieldPct,
              color: "#de3412",
            },
            {
              name: "하우스감귤 (비닐 파손 동반)",
              count: houseCount,
              pct: housePct,
              color: "#d63d4a",
            },
            {
              name: "월동무 (성산읍 집중)",
              count: radishCount,
              pct: radishPct,
              color: "#256ef4",
            },
          ];
          const highRateCount = Math.max(1, Math.round(totalCases * 0.39));
          const midRateCount = Math.max(1, Math.round(totalCases * 0.47));
          const lowRateCount = Math.max(0, totalCases - highRateCount - midRateCount);
          const insuredCount = Math.round(totalCases * 0.58);
          const uninsuredCount = Math.max(0, totalCases - insuredCount);

          return (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="official-title-block">
                  <h1>피해 원인 · 통계 분석 및 정부 지원 상신</h1>
                  <p>
                    제주 피해 지도({totalCases}건 · 1,650ha+) 데이터를 원인·작물·피해율별로 집계해
                    농식품부·행안부 복구계획 상신안을 자동 생성합니다.
                  </p>
                </div>
                <button
                  type="button"
                  className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                  onClick={() => setView("map")}
                >
                  ← 제주 피해 지도
                </button>
              </div>

              <div className="kpi-grid">
                <div className="kpi-card">
                  <span className="kpi-label text-[#0b50d0]!">국가 지원 기준 판정</span>
                  <strong className="kpi-value">1,650ha+</strong>
                  <span className="kpi-sub">우박 30ha 기준 초과 · 국고 지원 충족</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label text-[#de3412]!">예상 국고 복구비 (2026)</span>
                  <strong className="kpi-value">약 5.8억 원</strong>
                  <span className="kpi-sub">과수 농약대 333원/㎡ · 대파대 1,614원/㎡</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label amber">보험 · 중복 제외 분류</span>
                  <strong className="kpi-value">
                    가입 {insuredCount} · 미가입 {uninsuredCount}
                  </strong>
                  <span className="kpi-sub">중복 배제 자동 분류 · 생계비 예외 적용</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label green">정부 지원 상신 준비</span>
                  <strong className="kpi-value">4 / 4종 완료</strong>
                  <span className="kpi-sub">NDMS 집계 · 단가표 · 수매 · 융자 건의</span>
                </div>
              </div>

              <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_476px]">
                {/* 좌측 통계 열 */}
                <div className="flex flex-col gap-4">
                  <section className="kpi-card gap-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-[16px] font-bold text-[var(--krds-text)]">
                        재해 원인 및 확산 패턴 분석
                      </h2>
                      <span className="rounded bg-[#ecf2fe] px-2.5 py-1 text-[11.5px] font-bold text-[#0b50d0]">
                        기상청 레이더 · 현장조사 연계
                      </span>
                    </div>
                    <div className="space-y-1.5 rounded-lg bg-[#f4f5f6] px-4 py-3 text-[12.5px] leading-relaxed">
                      <p className="font-bold text-[var(--krds-text)]">
                        • 직접 원인: 2026년 12월 6일 서귀포 동부권(남원·표선·성산) 국지성 대형 우박 1시간 집중 낙하
                      </p>
                      <p className="text-[var(--krds-text-2)]">
                        • 2차 확산: 수확기 노지감귤 과피 타박 후 5일 내 변색·부패·낙과 진행(+800㎡ 추가 신고) 및 하우스 비닐 파손 동시 발생
                      </p>
                    </div>
                  </section>

                  <section className="kpi-card flex-1 gap-4 p-5">
                    <h2 className="text-[15.5px] font-bold text-[var(--krds-text)]">
                      작물별 피해 분포 (전체 {totalCases}건 · 1,650ha 기준)
                    </h2>

                    <div className="space-y-3.5">
                      {cropRows.map((row) => (
                        <div key={row.name} className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                            <strong className="text-[var(--krds-text)]">{row.name}</strong>
                            <span className="text-[var(--krds-text-2)]">
                              {row.count}건 · {row.pct}%
                            </span>
                          </div>
                          <div className="h-[9px] overflow-hidden rounded bg-[#e6e8ea]">
                            <div
                              className="h-full rounded transition-all"
                              style={{ width: `${Math.min(100, Math.max(6, row.pct))}%`, background: row.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <hr className="border-[var(--krds-divider)]" />

                    <h3 className="text-[15px] font-bold text-[var(--krds-text)]">
                      농가 피해율 구간별 지원 적격 자동 분류
                    </h3>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <div className="rounded-lg bg-[#fdece8] p-3">
                        <p className="text-[11.5px] font-bold text-[#b42318]">피해율 50% 이상</p>
                        <p className="mt-1 text-[16px] font-bold text-[var(--krds-text)]">
                          {highRateCount}건 (39%)
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-[var(--krds-text-2)]">
                          복구비 + 정책자금 2년 감면 + 생계비
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#ecf2fe] p-3">
                        <p className="text-[11.5px] font-bold text-[#0b50d0]">피해율 30~49%</p>
                        <p className="mt-1 text-[16px] font-bold text-[var(--krds-text)]">
                          {midRateCount}건 (47%)
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-[var(--krds-text-2)]">
                          복구비 + 정책자금 1년 감면 + 1.8% 융자
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f4f5f6] p-3">
                        <p className="text-[11.5px] font-bold text-[var(--krds-text-2)]">피해율 30% 미만</p>
                        <p className="mt-1 text-[16px] font-bold text-[var(--krds-text)]">
                          {lowRateCount}건 (14%)
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-[var(--krds-text-2)]">
                          국가 지원 원칙 제외 · 사유 안내 대상
                        </p>
                      </div>
                    </div>
                  </section>
                </div>

                {/* 우측 정부 지원제도 상신 · 복구계획 초안 */}
                <section className="kpi-card gap-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[16px] font-bold text-[var(--krds-text)]">
                      중앙정부 지원 상신 초안 (AX)
                    </h2>
                    <span className="rounded bg-[#e8f5e9] px-2.5 py-1 text-[11.5px] font-bold text-[#0b6e3a]">
                      농식품부 · 행안부 제출용
                    </span>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[var(--krds-text-2)]">
                    농민 신고·현장조사·2026 단가 데이터를 하나로 취합해 정부 지원 건의서와 NDMS
                    복구계획을 자동 구성합니다.
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-[#f4f5f6] px-3 py-2.5 text-[11.5px]">
                    <span className="font-bold text-[#0b6e3a]">1. 서귀포시 집계 (완료)</span>
                    <span className="text-[#8a949e]">→</span>
                    <span className="font-bold text-[#0b50d0]">
                      {govSubmissionGenerated ? "2. 제주도 취합 (완료)" : "2. 제주도 취합 (진행)"}
                    </span>
                    <span className="text-[#8a949e]">→</span>
                    <span className={govSubmissionGenerated ? "font-bold text-[#0b50d0]" : "text-[#58616a]"}>
                      {govSubmissionGenerated ? "3. 중앙부처 상신 (준비됨)" : "3. 중앙부처 상신"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {[
                      {
                        title: "NDMS 사유재산 피해 집계표",
                        desc: `${totalCases}건 지번별 피해물량 · 농작물재해보험 중복 배제 반영 완료`,
                        tag: "자동 생성",
                      },
                      {
                        title: "2026 복구비 국고 요청 산출서",
                        desc: "과수 농약대(333원/㎡)·대파대(1,614원/㎡) 기준 약 5.8억 원",
                        tag: "단가 적용",
                      },
                      {
                        title: "감귤 시장격리(가공용 수매) 건의",
                        desc: "상품성 상실 노지감귤 수매 및 산지 폐기 별도 지원 요청",
                        tag: "제주 특화",
                      },
                      {
                        title: "정책자금 감면 · 경영자금 요청",
                        desc: "피해율 30%/50% 구간별 1~2년 감면 및 1.8% 융자 대상 명단",
                        tag: "금융 연계",
                      },
                    ].map((doc) => (
                      <div
                        key={doc.title}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#d8dce0] bg-white px-3 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-bold text-[var(--krds-text)]">{doc.title}</p>
                          <p className="mt-0.5 text-[11.5px] text-[#58616a]">{doc.desc}</p>
                        </div>
                        <span className="shrink-0 rounded bg-[#ecf2fe] px-2 py-1 text-[11px] font-bold text-[#0b50d0]">
                          {doc.tag}
                        </span>
                      </div>
                    ))}
                  </div>

                  {govSubmissionGenerated && (
                    <div className="rounded-lg border border-[#b7e4c7] bg-[#eaf7ee] px-3 py-2.5 text-[12px] font-medium text-[#0b6e3a]">
                      복구계획 상신안 4종 초안이 생성되었습니다. 담당 부서 결재 후 제주특별자치도 및
                      중앙부처(NDMS)로 제출할 수 있습니다.
                    </div>
                  )}

                  <div className="rounded-lg border border-[#f2d27a] bg-[#fff8e1] px-3 py-2.5 text-[11.5px] leading-relaxed text-[#5d4600]">
                    최종 국고 지원 규모와 특별 지원 여부는 제주특별자치도 취합 및 농식품부·행안부 합동
                    심의를 거쳐 확정됩니다.
                  </div>

                  <div className="mt-auto flex gap-2.5 pt-1">
                    <button
                      type="button"
                      className="design-button blue-primary flex-1 text-[13.5px]"
                      onClick={() => setGovSubmissionGenerated(true)}
                    >
                      {govSubmissionGenerated ? "상신안 초안 생성 완료 ✓" : "정부 복구계획 상신안 생성"}
                    </button>
                    <button
                      type="button"
                      className="design-button border border-[#58616a] bg-white px-4 text-[13.5px]"
                      onClick={() => setView("ledger-draft")}
                    >
                      조사대장
                    </button>
                  </div>
                </section>
              </div>
            </>
          );
        })()}

        {/* 02 & 03 · 신고 목록 / 보완 검토 대기 (89:250, 89:385) */}
        {(view === "reports" || view === "reports-pending") && (
          <>
            <div className="official-title-block">
              <h1>{view === "reports-pending" ? "보완 검토 대기" : "피해 신고 목록"}</h1>
              <p>
                {view === "reports-pending"
                  ? "추가 사진과 관찰 내용이 들어온 신고를 확인하세요."
                  : `신고번호와 권역, 각 단계의 처리 상태를 확인합니다. (총 ${totalCases}건)`}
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
                onClick={openAllocation}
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
                    <th>AI 사진 피해 추정</th>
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
                        <CaseDetailsLink row={row} openDemoCase={() => setView("case-detail")} />
                      </td>
                      <td>{row.regionCrop}</td>
                      <td>{row.reportedDate}</td>
                      <td>{row.estimatedArea}</td>
                      <td><PhotoDamageLabel row={row} /></td>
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
              {view === "reports-pending" ? (
                <button
                  type="button"
                  className="design-button blue-primary"
                  onClick={() => setView("review-compare")}
                >
                  비교 자료 확인하기
                </button>
              ) : (
                <CaseDetailsLink
                  row={primaryCase}
                  className="design-button blue-primary"
                  openDemoCase={() => setView("case-detail")}
                >
                  첫 번째 신고 열기
                </CaseDetailsLink>
              )}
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
              <p>신고인 홍길동 · 12월 6일 우박 발생 · 12월 7일 최초 신고</p>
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
              <p>같은 신고번호에 연결된 두 시점 자료입니다. 촬영 대상과 피해 범위를 비교해 주세요.</p>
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
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/figma/citrus-day5-rot.png"
                      alt="추가 관찰 변색·부패 의심 과실 사진"
                      className="h-full w-full object-cover"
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
                보완 접수 및 인정은 관할 기관 절차를 따르며, 아래에서 담당자 판단을 기록합니다.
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
                담당자 검토 상태가 저장되었습니다. 최초 신고 원본과 확정된 조사 일정은 유지됩니다.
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
              <p>남원읍 노지감귤 · 방문 예상 60분 · 제출 사진과 시점별 기록을 바탕으로 작성한 조사 계획</p>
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
                onClick={openAllocation}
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
              <p>
                미배정 신고 {waitingTotal}건 · 가용 조사팀 {teams.length || 6}팀 기준 권역별 추천 배치안입니다.
                균등 배치 수치는 비교용 시뮬레이션입니다.
              </p>
            </div>
            <KrdsStepper activeStep={3} />

            {allocationError && <p className="krds-warn-box text-[14px]">{allocationError}</p>}

            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label muted">균등 배치 처리 예상</span>
                <strong className="kpi-value">{evenHandled}건</strong>
                <span className="kpi-sub">미배정 {waitingTotal - evenHandled}건 (권역마다 {evenTeamsPerRegion}팀 고정)</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label green">추천 배치 처리 예상</span>
                <strong className="kpi-value">
                  {allocationPending ? "계산 중" : allocation ? `${allocation.assignments.length}건` : "-"}
                </strong>
                <span className="kpi-sub">
                  미배정 {allocation ? allocation.unassignedReportIds.length : "-"}건
                </span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">추천 기준</span>
                <strong className="kpi-value">권역 우선</strong>
                <span className="kpi-sub">가용시간과 오래된 대기 고려</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">현재 계획</span>
                <strong className="kpi-value">
                  {allocation?.status === "CONFIRMED" ? "승인 완료" : "승인 전"}
                </strong>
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
                  {MAP_REGION_NAMES.map((region) => (
                    <tr key={region}>
                      <td className="font-bold">{region}</td>
                      <td>{waitingByRegion(region)}건</td>
                      <td>
                        {evenTeamsPerRegion}팀 · {Math.min(waitingByRegion(region), evenCapacity)}건
                      </td>
                      <td className="font-bold text-[var(--krds-blue-dark)]">
                        {allocation ? `${teamsIn(region).length}팀` : "-"}
                      </td>
                      <td>{allocation ? `${visitsIn(region).length}건 처리` : "-"}</td>
                    </tr>
                  ))}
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
                disabled={!allocation || allocation.assignments.length === 0 || allocationPending}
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
              <p>권역과 조사팀의 방문 건수를 검토하세요. 승인하면 현장조사팀에 즉시 배정됩니다.</p>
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
                  {MAP_REGION_NAMES.map((region) => (
                    <tr key={region}>
                      <td className="font-bold">{region}</td>
                      <td>{teamsIn(region).map(teamName).join("·") || "-"}팀</td>
                      <td>{visitsIn(region).length}건</td>
                      <td>오래 대기한 건부터 권역 내 묶음</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="design-button blue-primary"
                disabled={!allocation || allocationPending}
                onClick={() => {
                  if (!allocation) return;
                  if (allocation.status === "CONFIRMED") {
                    setView("allocation-done");
                    return;
                  }
                  setAllocationError(null);
                  startAllocation(async () => {
                    const result = await confirmAllocation(allocation.id);
                    if (result.allocation) {
                      setAllocation(result.allocation);
                      setAllocationApproved(true);
                      setView("allocation-done");
                    } else {
                      setAllocationError(result.error ?? "배치안을 승인하지 못했습니다.");
                    }
                  });
                }}
              >
                {allocationPending ? "승인하는 중입니다" : "조사팀 배치 승인하기"}
              </button>
              <button
                type="button"
                className="design-button border border-[var(--krds-border)] bg-[var(--krds-bg)]"
                onClick={openAllocation}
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
              <p>
                {MAP_REGION_NAMES.map((r) => `${r} ${teamsIn(r).map(teamName).join("·")}팀`).join(" · ")}에 배정이
                완료되었습니다. ({firstTeamVisits[0] ? teamName(firstTeamVisits[0].teamId) : "1"}팀 방문 목록)
              </p>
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
                  {firstTeamVisits.map((visit) => {
                    const c = caseById.get(visit.reportId);
                    return (
                      <tr key={visit.reportId}>
                        <td className="font-bold">{String(visit.visitOrder).padStart(2, "0")}</td>
                        <td
                          className={
                            c && !c.virtual ? "font-bold text-[var(--krds-blue-dark)]" : undefined
                          }
                        >
                          {c?.reportNumber ?? visit.reportId}
                        </td>
                        <td>{c?.regionCrop ?? "-"}</td>
                        <td>{visit.estimatedMinutes}분</td>
                        <td>
                          <span className={visit.visitOrder === 1 ? "krds-pill blue" : "krds-pill neutral"}>
                            {visit.visitOrder === 1 ? "현장 확인" : "방문 대기"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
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
              <Link href="/inspector" className="design-button blue-outline">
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
              <p>현장 사진과 직접 측정값을 기반으로 작성된 조사대장 초안입니다. 담당자가 검토한 뒤 확정합니다.</p>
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
                <span className="kpi-sub">12월 13일 현장 측정</span>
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
              <span className="text-[14px] font-bold text-[var(--krds-text)]">담당자 검토 의견</span>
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
                조사대장 확정 후 관할 기관의 재해 인정 및 지원 절차가 이어집니다.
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
              <p>신고번호, 현장 측정값과 남은 확인 사항을 최종 검토해 주세요.</p>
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
                  <dd>1,620㎡ (현장 측정)</dd>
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
                조사대장 확정하기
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
              <h1>조사대장이 확정·저장됐습니다</h1>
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

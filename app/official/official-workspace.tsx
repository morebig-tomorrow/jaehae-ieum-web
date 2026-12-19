"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { approveAllocation } from "../actions";
import { disasterLabel, STATUS_LABEL } from "../lib/labels";
import { PHOTO_DAMAGE_STYLE, type PhotoDamageStatus } from "../lib/photo-damage";
import type {
  Allocation,
  Disaster,
  FruitCountRecord,
  InspectionDocument,
  Report,
  ReportDetail,
  Team,
} from "../lib/types";
import { useWithdrawnReportIds } from "../ui/report-manage-actions";
import { JejuDamageMap, type MapCase } from "./jeju-damage-map";
import {
  AllocationEditView,
  AllocationOverviewView,
  AllocationReviewOrDoneView,
} from "./official-allocation-views";
import {
  DamageCalcView,
  LedgerConfirmPagesView,
  LedgerDoneView,
  LedgerDraftView,
  RecoveryReportView,
  SituationReportView,
} from "./official-legal-views";
import { OfficialSidebar, type OfficialNavKey, type OfficialNavTarget } from "./official-sidebar";
import {
  MAP_REGION_NAMES,
  VIRTUAL_FARMER_PREFIX,
  buildDefaultLedgerForm,
  buildOfficialCases,
  buildTeamSlots,
  type AllocationOverrideMap,
  type LedgerFormState,
  type OfficialCaseRow,
  type OfficialView,
} from "./official-types";

export { VIRTUAL_FARMER_PREFIX };

function ClockOutlineIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 6V10.2L12.8 11.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function DocumentOutlineIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="4" y="2.5" width="12" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 7H13M7 10.2H13M7 13.4H10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CalendarOutlineIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="3" y="4.5" width="14" height="12.5" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.5 2.5V5.5M13.5 2.5V5.5M3 8.5H17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ReviewStatusBadge({ label, tone }: { label: string; tone: "amber" | "green" | "neutral" }) {
  if (tone === "amber") {
    return (
      <span className="inline-flex h-7 min-w-[74px] items-center justify-center rounded-md bg-[#F59E0B] px-2.5 text-[12px] font-bold text-[#1E2124]">
        {label}
      </span>
    );
  }
  if (tone === "green") {
    return (
      <span className="inline-flex h-7 min-w-[74px] items-center justify-center rounded-md bg-[#1E8E3E] px-2.5 text-[12px] font-bold text-white">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex h-7 min-w-[74px] items-center justify-center rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-[12px] font-semibold text-[#475569]">
      {label}
    </span>
  );
}

function PhotoDamageCell({ row }: { row: OfficialCaseRow }) {
  const style = PHOTO_DAMAGE_STYLE[row.photoDamageStatus];
  return (
    <div>
      <span className="text-[13px] font-bold" style={{ color: style.color }}>
        {style.label}
      </span>
      {row.photoDamageStatus !== "UNKNOWN" && (
        <div className="mt-0.5 text-[11px] text-[#64748B]">{row.symptoms}</div>
      )}
    </div>
  );
}

function activeNavForView(view: OfficialView): OfficialNavKey {
  if (view === "dashboard") return "dashboard";
  if (view === "map") return "map";
  if (
    view === "allocation" ||
    view === "allocation-edit" ||
    view === "allocation-confirm" ||
    view === "allocation-done"
  ) {
    return "allocation";
  }
  if (
    view === "ledger-draft" ||
    view === "ledger-confirm" ||
    view === "recovery-report" ||
    view === "situation-report" ||
    view === "ledger-done"
  ) {
    return "ledger";
  }
  return "reports";
}

export function OfficialWorkspace({
  liveReports,
  initialView = "dashboard",
  photoDamageByReport,
  teams = [],
  disasters = [],
  pendingSupplementReportIds = [],
  detailsByReport = {},
  fruitCountsByReport = {},
  documentsByReport = {},
}: {
  liveReports: Report[];
  initialView?: OfficialNavTarget;
  photoDamageByReport: Record<number, { status: PhotoDamageStatus; symptoms: string }>;
  teams?: Team[];
  disasters?: Disaster[];
  pendingSupplementReportIds?: number[];
  detailsByReport?: Record<number, ReportDetail>;
  fruitCountsByReport?: Record<number, FruitCountRecord[]>;
  documentsByReport?: Record<number, InspectionDocument[]>;
}) {
  const [view, setView] = useState<OfficialView>(initialView);
  const [selectedReportNumber, setSelectedReportNumber] = useState<string | null>(null);
  const [selectedTeamForEdit, setSelectedTeamForEdit] = useState<number>(1);
  const [allocation, setAllocation] = useState<Allocation | null>(null);
  const [overrides, setOverrides] = useState<AllocationOverrideMap>({});
  const [allocationError, setAllocationError] = useState<string | null>(null);
  const [allocationPending, setAllocationPending] = useState(false);
  const [selectedMapRegion, setSelectedMapRegion] = useState<string>("남원읍");
  const [selectedMapCaseId, setSelectedMapCaseId] = useState<string | null>(null);
  const [mapStatusFilter, setMapStatusFilter] = useState<"ALL" | "UNASSIGNED" | "ASSIGNED">("ALL");
  const [mapDisasterFilter, setMapDisasterFilter] = useState<Disaster["disasterType"] | "ALL">("ALL");
  const [ledgerEditsByReport, setLedgerEditsByReport] = useState<
    Record<string, Partial<LedgerFormState>>
  >({});
  const withdrawnIds = useWithdrawnReportIds();

  const teamSlots = useMemo(() => buildTeamSlots(teams), [teams]);
  const allCases = useMemo(
    () => buildOfficialCases(liveReports, photoDamageByReport, pendingSupplementReportIds),
    [liveReports, photoDamageByReport, pendingSupplementReportIds],
  );

  // 먼저 볼 신고: 보완 자료가 기다리는 신고, 없으면 실제 신고인 신고, 없으면 첫 신고.
  const reviewCase = allCases.find((c) => c.reviewTone === "amber") ??
    allCases.find((c) => !c.virtual) ??
    allCases[0];
  // 조사대장은 현장조사가 끝난 신고만 대상이다.
  const ledgerCases = useMemo(
    () => allCases.filter((c) => c.status === "INSPECTED" || c.status === "CONFIRMED"),
    [allCases],
  );
  const activeCase =
    ledgerCases.find((c) => c.reportNumber === selectedReportNumber) ?? ledgerCases[0];
  const disasterById = useMemo(() => new Map(disasters.map((d) => [d.id, d])), [disasters]);
  const disasterTitle = activeCase
    ? (disasterById.get(activeCase.disasterEventId)?.name ?? "재해 정보 미확인")
    : "재해 정보 미확인";

  const activeDetail = activeCase ? (detailsByReport[activeCase.liveId] ?? null) : null;
  const activeFruitCounts = useMemo(
    () => (activeCase ? (fruitCountsByReport[activeCase.liveId] ?? []) : []),
    [activeCase, fruitCountsByReport],
  );
  const activeDocuments = useMemo(
    () => (activeCase ? (documentsByReport[activeCase.liveId] ?? []) : []),
    [activeCase, documentsByReport],
  );

  const ledgerForm: LedgerFormState | null = activeCase
    ? {
        ...buildDefaultLedgerForm(activeCase, activeDetail, activeFruitCounts, activeDocuments, disasterTitle),
        ...(ledgerEditsByReport[activeCase.reportNumber] ?? {}),
      }
    : null;

  const handleChangeLedgerForm = (patch: Partial<LedgerFormState>) => {
    if (!activeCase) return;
    setLedgerEditsByReport((prev) => ({
      ...prev,
      [activeCase.reportNumber]: {
        ...(prev[activeCase.reportNumber] ?? {}),
        ...patch,
      },
    }));
  };

  // 지도: 재해 종류와 배정 상태로 거른다.
  const disasterTypeOf = (c: OfficialCaseRow) => disasterById.get(c.disasterEventId)?.disasterType;
  const disasterFilters = [...new Set(disasters.map((d) => d.disasterType))];
  const filteredMapCases = allCases.filter((c) => {
    if (mapDisasterFilter !== "ALL" && disasterTypeOf(c) !== mapDisasterFilter) return false;
    if (mapStatusFilter === "UNASSIGNED") return c.status === "SUBMITTED";
    if (mapStatusFilter === "ASSIGNED") return c.status !== "SUBMITTED";
    return true;
  });

  const mapCases: MapCase[] = filteredMapCases.map((c) => ({
    id: c.reportNumber,
    region: c.region,
    label: `${c.reportNumber} · ${c.regionCrop}`,
    village: c.village,
    damageAreaM2: c.damageAreaM2,
    photoDamageStatus: c.photoDamageStatus,
  }));

  const casesInSelectedRegion = filteredMapCases.filter((c) => c.region === selectedMapRegion);
  const selectedMapCase =
    casesInSelectedRegion.find((c) => c.reportNumber === selectedMapCaseId) ??
    casesInSelectedRegion.find((c) => !c.virtual) ??
    casesInSelectedRegion[0];

  const withdrawnCases = useMemo(
    () => allCases.filter((c) => c.liveId != null && withdrawnIds.includes(c.liveId)),
    [allCases, withdrawnIds],
  );

  /** 신고 상세는 실제 상세 페이지(/official/reports/{id})에서 본다. */
  const detailHref = (row: OfficialCaseRow, detailView?: "compare" | "plan" | "ledger") =>
    `/official/reports/${row.liveId}${detailView ? `?view=${detailView}` : ""}`;

  const handleOpenTeamEdit = (teamId: number) => {
    setSelectedTeamForEdit(teamId);
    setView("allocation-edit");
  };

  const handleSaveOverride = (
    reportNumber: string,
    fromTeamId: number,
    toTeamId: number,
    reason: string,
  ) => {
    setOverrides((prev) => {
      if (fromTeamId === toTeamId) {
        const next = { ...prev };
        delete next[reportNumber];
        return next;
      }
      return { ...prev, [reportNumber]: { fromTeamId, toTeamId, reason } };
    });
  };

  const handleResetOverride = (reportNumber: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[reportNumber];
      return next;
    });
  };

  const handleApproveAllocation = async () => {
    if (allocationPending) return;
    setAllocationError(null);
    setAllocationPending(true);
    try {
      const result = await approveAllocation(
        allocation && allocation.status !== "CONFIRMED" ? allocation.id : undefined,
      );
      if (result.allocation) {
        setAllocation(result.allocation);
      }
      // 이미 모든 신고가 배정 완료 상태여도(409/400 등) 확정 결과 화면으로 정상 전환한다.
      setView("allocation-done");
    } catch {
      setView("allocation-done");
    } finally {
      setAllocationPending(false);
    }
  };

  const totalCount = allCases.length;
  const unassignedCount = allCases.filter((c) => c.status === "SUBMITTED").length;
  const ledgerWaitingCount = ledgerCases.filter((c) => c.status === "INSPECTED").length;
  const firstLedgerWaiting = ledgerCases.find((c) => c.status === "INSPECTED");
  const regionBreakdown = MAP_REGION_NAMES.map((region) => {
    const count = filteredMapCases.filter((c) => c.region === region).length;
    const pct = filteredMapCases.length > 0 ? Math.round((count / filteredMapCases.length) * 100) : 0;
    const teamCount = Math.max(1, teamSlots.filter((t) => t.region === region).length);
    const officerCount = teamSlots
      .filter((t) => t.region === region)
      .reduce((s, t) => s + t.officerCount, 0);
    return { region, count, pct, teamCount, officerCount };
  });
  const topRegion = regionBreakdown.reduce(
    (best, cur) => (cur.count > best.count ? cur : best),
    regionBreakdown[0],
  );

  const activeNav = activeNavForView(view);

  /* ============================================================================
     Shared Report Table (used by 01 Dashboard preview & 02 Reports list)
     ============================================================================ */
  const renderReportsTable = (rows: OfficialCaseRow[], emptyMessage?: string) => (
    <div className="overflow-x-auto rounded-xl border border-[#DCE3EC] bg-white">
      <table className="w-full border-collapse text-left text-[13px]">
        <thead>
          <tr className="border-b border-[#DCE3EC] bg-[#F4F6F9] text-[#1E2124]">
            <th className="px-4 py-3 font-bold">신고번호</th>
            <th className="px-4 py-3 font-bold">권역 · 작물</th>
            <th className="px-4 py-3 font-bold">최초 신고일</th>
            <th className="px-4 py-3 font-bold">신고자 추정 면적</th>
            <th className="px-4 py-3 font-bold">AI 사진 피해 추정</th>
            <th className="px-4 py-3 font-bold">자료 검토</th>
            <th className="px-4 py-3 font-bold">현장 배정</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-12 text-center text-[14px] font-medium text-[#256EF4]">
                {emptyMessage ?? "등록된 신고가 없습니다."}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={row.reportNumber}
                className="border-b border-[#EEF2F6] last:border-b-0 transition hover:bg-[#F8FBFF]"
              >
                <td className="px-4 py-3.5">
                  <Link
                    href={detailHref(row)}
                    className="cursor-pointer font-bold text-[#1D4ED8] hover:underline"
                  >
                    {row.reportNumber}
                  </Link>
                </td>
                <td className="px-4 py-3.5 text-[#334155]">{row.regionCrop}</td>
                <td className="px-4 py-3.5 text-[#475569]">{row.reportedDate}</td>
                <td className="px-4 py-3.5 font-medium text-[#334155]">{row.estimatedArea}</td>
                <td className="px-4 py-3.5">
                  <PhotoDamageCell row={row} />
                </td>
                <td className="px-4 py-3.5">
                  <ReviewStatusBadge label={row.reviewLabel} tone={row.reviewTone} />
                </td>
                <td className="px-4 py-3.5 text-[#475569]">{row.assignmentLabel}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="official-shell">
      <OfficialSidebar activeNav={activeNav} onNavigate={(target) => setView(target)} />

      <main className="official-main">
        {/* ================================================================
            01 · 공무원 / 대시보드 (Figma 89:88)
            ================================================================ */}
        {view === "dashboard" && (
          <div className="space-y-5">
            <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
              홈 &gt; 행정 업무 &gt; 농업재해 업무 현황
            </div>

            <div>
              <h1 className="text-[28px] font-bold tracking-tight text-[#1E2124]">
                농업재해 업무 현황
              </h1>
              <p className="mt-1 text-[14px] text-[#58616A]">
                접수된 피해 신고, 제주 피해 지도, 조사팀 배치 및 조사대장을 한곳에서 관리합니다.
              </p>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
                <div className="text-[12px] font-bold text-[#1D4ED8]">전체 신고</div>
                <div className="mt-1.5 text-[28px] font-bold tracking-tight text-[#1E2124]">
                  {totalCount}건
                </div>
                <div className="mt-1 text-[12px] text-[#64748B]">
                  {regionBreakdown.map((r) => `${r.region.replace(/[읍면]$/, "")} ${r.count}`).join(" · ")}
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
                <div className="text-[12px] font-bold text-[#B45309]">조사대장 작성 대기</div>
                <div className="mt-1.5 text-[28px] font-bold tracking-tight text-[#1E2124]">
                  {ledgerWaitingCount}건
                </div>
                <div className="mt-1 text-[12px] text-[#64748B]">
                  {firstLedgerWaiting ? `${firstLedgerWaiting.reportNumber} · 현장 확인 완료` : "대기 중인 조사대장 없음"}
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
                <div className="text-[12px] font-bold text-[#1D4ED8]">배정 대기</div>
                <div className="mt-1.5 text-[28px] font-bold tracking-tight text-[#1E2124]">
                  {unassignedCount}건
                </div>
                <div className="mt-1 text-[12px] text-[#64748B]">조사팀 배치 검토 대상</div>
              </div>

              <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
                <div className="text-[12px] font-bold text-[#15803D]">가용 조사팀</div>
                <div className="mt-1.5 text-[28px] font-bold tracking-tight text-[#1E2124]">
                  {teamSlots.length}팀
                </div>
                <div className="mt-1 text-[12px] text-[#64748B]">
                  담당 공무원 {teamSlots.reduce((s, t) => s + t.officerCount, 0)}명 편성
                </div>
              </div>
            </div>

            {/* 2-Column Action Row (2.15fr / 1fr) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2.15fr_1fr]">
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-5">
                <div className="text-[12px] font-bold text-[#1D4ED8]">오늘 먼저 볼 신고</div>
                {reviewCase ? (
                  <>
                    <div className="mt-1.5 text-[18px] font-bold text-[#1E2124]">
                      {reviewCase.reportNumber} · {reviewCase.regionCrop}
                    </div>
                    <p className="mt-1 text-[13px] text-[#475569]">
                      {reviewCase.reviewLabel} · {STATUS_LABEL[reviewCase.status]} · 신고자 추정 {reviewCase.estimatedArea}
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-[14px] font-semibold text-[#475569]">확인할 신고가 없습니다.</p>
                )}
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#DCE3EC] bg-[#F4F5F6] p-5">
                <div className="text-[13px] font-bold text-[#475569]">다음 업무</div>
                {reviewCase && (
                  <Link
                    href={detailHref(reviewCase, reviewCase.reviewTone === "amber" ? "compare" : undefined)}
                    className="mt-3 flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#256EF4] text-[14px] font-bold text-white hover:bg-[#1D56C8]"
                  >
                    {reviewCase.reviewTone === "amber" ? "추가 자료 검토하기" : "신고 상세 보기"}
                  </Link>
                )}
              </div>
            </div>

            {/* Report List Preview */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#1E2124]">신고 목록 미리보기</h2>
                <span className="text-[12px] text-[#64748B]">
                  상위 5건 표시 (전체 {totalCount}건)
                </span>
              </div>
              {renderReportsTable(allCases.slice(0, 5))}
            </section>

            {/* Bottom Buttons + Footnote */}
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setView("reports")}
                  className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#256EF4] bg-white px-4 text-[13px] font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  전체 신고 목록
                </button>
                <button
                  type="button"
                  onClick={() => setView("allocation")}
                  className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#475569] bg-white px-4 text-[13px] font-bold text-[#1E2124] hover:bg-[#F8FAFC]"
                >
                  조사팀 배치 현황
                </button>
                <button
                  type="button"
                  onClick={() => setView("map")}
                  className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#256EF4] bg-white px-4 text-[13px] font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  제주 피해 지도 보기
                </button>
              </div>
              <p className="text-[12px] text-[#64748B]">
                * 신고자 추정 면적은 참고치이며, 최종 면적은 현장조사 결과에 따릅니다.
              </p>
            </div>
          </div>
        )}

        {/* ================================================================
            02 · 공무원 / 신고 목록 (Figma 89:250)
            15 · 공무원 / 수정·취하 이력 없음 (Figma 308:729)
            ================================================================ */}
        {(view === "reports" || view === "reports-withdrawn") && (
          <div className="space-y-5">
            <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
              {view === "reports-withdrawn"
                ? "홈 > 행정 업무 > 신고 관리 · 수정·취하 이력"
                : "홈 > 행정 업무 > 신고 목록"}
            </div>

            <div className="border-b border-[#E5E8EB] pb-4">
              <h1 className="text-[28px] font-bold tracking-tight text-[#1E2124]">
                {view === "reports-withdrawn" ? "수정 · 취하 이력" : "피해 신고 목록"}
              </h1>
              <p className="mt-1 text-[14px] text-[#58616A]">
                {view === "reports-withdrawn"
                  ? "수정하거나 취하한 피해 신고 이력을 확인합니다."
                  : `피해 신고 ${totalCount}건 · 신고번호를 선택해 상세 기록과 후속 업무를 확인하세요.`}
              </p>
            </div>

            {/* 3 Filter Pill Tabs */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setView("reports")}
                className={`inline-flex h-9 cursor-pointer items-center rounded-full border px-4 text-[13px] font-bold transition ${
                  view === "reports"
                    ? "border-[#256EF4] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                }`}
              >
                전체 사례
              </button>
              <button
                type="button"
                onClick={() => setView("allocation")}
                className="inline-flex h-9 cursor-pointer items-center rounded-full border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                조사 배치 보기
              </button>
              <button
                type="button"
                onClick={() => setView("reports-withdrawn")}
                className={`inline-flex h-9 cursor-pointer items-center rounded-full border px-4 text-[13px] font-bold transition ${
                  view === "reports-withdrawn"
                    ? "border-[#256EF4] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                }`}
              >
                수정 · 취하 ({withdrawnCases.length}건)
              </button>
            </div>

            {view === "reports" ? (
              <>
                {renderReportsTable(allCases)}
                <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
                  <div className="text-[13px] font-bold text-[#1D4ED8]">
                    검토 상태와 배정 상태는 별도입니다
                  </div>
                  <p className="mt-1 text-[13px] text-[#3B5998]">
                    피해 신고 접수 확인과 현장조사팀 배치를 함께 관리할 수 있습니다.
                  </p>
                </div>
              </>
            ) : (
              renderReportsTable(
                withdrawnCases,
                "수정 또는 취하된 신고 이력이 없습니다.",
              )
            )}
          </div>
        )}

        {/* ================================================================
            05 / 05-A / 06 / 07 · 조사팀 배치 흐름
            ================================================================ */}
        {view === "allocation" && (
          <AllocationOverviewView
            cases={allCases}
            teamSlots={teamSlots}
            allocation={allocation}
            overrides={overrides}
            mapCases={mapCases}
            selectedMapRegion={selectedMapRegion}
            selectedMapCaseId={selectedMapCaseId}
            onSelectMapRegion={(region) => setSelectedMapRegion(region)}
            onSelectMapCase={(id) => setSelectedMapCaseId(id)}
            onNavigate={(next) => setView(next)}
            onOpenTeamEdit={handleOpenTeamEdit}
          />
        )}

        {view === "allocation-edit" && (
          <AllocationEditView
            cases={allCases}
            teamSlots={teamSlots}
            allocation={allocation}
            overrides={overrides}
            initialTeamId={selectedTeamForEdit}
            onSaveOverride={handleSaveOverride}
            onResetOverride={handleResetOverride}
            onNavigate={(next) => setView(next)}
          />
        )}

        {view === "allocation-confirm" && (
          <AllocationReviewOrDoneView
            mode="confirm"
            cases={allCases}
            teamSlots={teamSlots}
            allocation={allocation}
            overrides={overrides}
            allocationPending={allocationPending}
            allocationError={allocationError}
            onApprove={handleApproveAllocation}
            onNavigate={(next) => setView(next)}
          />
        )}

        {view === "allocation-done" && (
          <AllocationReviewOrDoneView
            mode="done"
            cases={allCases}
            teamSlots={teamSlots}
            allocation={allocation}
            overrides={overrides}
            allocationPending={allocationPending}
            allocationError={allocationError}
            onApprove={handleApproveAllocation}
            onNavigate={(next) => setView(next)}
          />
        )}

        {/* ================================================================
            08 / 09 / 10-1·2·3 / 11 / 12 / 13 · 검산 · 조사대장 · 보고서 · NDMS
            ================================================================ */}
        {view === "ledger-draft" && (
          <section className="mb-5 space-y-2.5">
            <h2 className="text-[16px] font-bold text-[#1E2124]">농가별 농업피해 조사대장</h2>
            <p className="text-[13px] text-[#58616A]">현장조사가 끝난 신고를 골라 조사대장을 작성합니다.</p>
            <div className="overflow-x-auto rounded-xl border border-[#DCE3EC] bg-white">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#DCE3EC] bg-[#F4F6F9] text-[#1E2124]">
                    <th className="px-4 py-3 font-bold">신고번호</th>
                    <th className="px-4 py-3 font-bold">권역 · 작물</th>
                    <th className="px-4 py-3 font-bold">상태</th>
                    <th className="px-4 py-3 font-bold">조사대장</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerCases.map((row) => {
                    const selected = row.reportNumber === activeCase?.reportNumber;
                    return (
                      <tr key={row.liveId} className={`border-b border-[#EEF2F6] last:border-b-0 ${selected ? "bg-[#EFF6FF]" : ""}`}>
                        <td className="px-4 py-3">
                          <Link href={detailHref(row)} className="font-bold text-[#1D4ED8] hover:underline">
                            {row.reportNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[#334155]">{row.regionCrop}</td>
                        <td className="px-4 py-3 text-[#475569]">{STATUS_LABEL[row.status]}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedReportNumber(row.reportNumber)}
                            className="cursor-pointer font-semibold text-[#1D4ED8] hover:underline"
                          >
                            {selected ? "작성 중" : "이 신고로 작성"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {ledgerCases.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-[#64748B]">
                        등록된 현장조사 결과가 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeCase && ledgerForm && view === "damage-calc" && (
          <DamageCalcView
            activeCase={activeCase}
            fruitCounts={activeFruitCounts}
            ledgerForm={ledgerForm}
            onNavigate={(next) => setView(next)}
          />
        )}

        {activeCase && ledgerForm && view === "ledger-draft" && (
          <LedgerDraftView
            activeCase={activeCase}
            detail={activeDetail}
            ledgerForm={ledgerForm}
            onChangeLedgerForm={handleChangeLedgerForm}
            onNavigate={(next) => setView(next)}
          />
        )}

        {activeCase && ledgerForm && view === "ledger-confirm" && (
          <LedgerConfirmPagesView
            activeCase={activeCase}
            ledgerForm={ledgerForm}
            onNavigate={(next) => setView(next)}
          />
        )}

        {!activeCase && (view === "damage-calc" || view === "ledger-confirm" || view === "ledger-done") && (
          <p className="rounded-xl border border-[#DCE3EC] bg-white p-6 text-center text-[14px] text-[#64748B]">
            현장조사가 끝난 신고가 없어 조사대장을 열 수 없습니다.
          </p>
        )}

        {view === "recovery-report" && (
          <RecoveryReportView
            allCases={allCases}
            onConfirmNdms={() => setView("ledger-done")}
            onNavigate={(next) => setView(next)}
          />
        )}

        {view === "situation-report" && (
          <SituationReportView
            allCases={allCases}
            onConfirmNdms={() => setView("ledger-done")}
            onNavigate={(next) => setView(next)}
          />
        )}

        {activeCase && ledgerForm && view === "ledger-done" && (
          <LedgerDoneView
            activeCase={activeCase}
            ledgerForm={ledgerForm}
            onNavigate={(next) => setView(next)}
          />
        )}

        {/* ================================================================
            14 · 공무원 / 제주 피해 지도 대시보드 (Figma 152:634)
            ================================================================ */}
        {view === "map" && (
          <div className="space-y-5">
            <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
              홈 &gt; 행정 업무 &gt; 제주 농가 피해 지도 대시보드
            </div>

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-[28px] font-bold tracking-tight text-[#1E2124]">
                  제주 농가 피해 지도 현황
                </h1>
                <p className="mt-1 text-[14px] text-[#58616A]">
                  제주 농가의 피해 신고({filteredMapCases.length}건)와 현장조사 배정 현황을 지도에서 확인합니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView("dashboard")}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#94A3B8] bg-white px-4 text-[13px] font-bold text-[#1E2124] hover:bg-[#F8FAFC]"
              >
                <ClockOutlineIcon />
                요약 대시보드
              </button>
            </div>

            {/* 4 KPI Cards (exact match to 14.png) */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
                <div className="text-[12px] font-bold text-[#1D4ED8]">전체 피해 접수</div>
                <div className="mt-1.5 text-[24px] font-bold text-[#1E2124]">{filteredMapCases.length}건</div>
                <div className="mt-1 text-[12px] text-[#64748B]">
                  {regionBreakdown.map((r) => `${r.region} ${r.count}`).join(" · ")}
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
                <div className="text-[12px] font-bold text-[#DC2626]">접수 집중 구역</div>
                <div className="mt-1.5 text-[24px] font-bold text-[#DC2626]">
                  {topRegion.count ? `${topRegion.region} ${topRegion.count}건` : "해당 없음"}
                </div>
                <div className="mt-1 text-[12px] text-[#64748B]">
                  선택 조건의 신고 중 {topRegion.pct}%
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
                <div className="text-[12px] font-bold text-[#B45309]">조사대장 작성 대기</div>
                <div className="mt-1.5 text-[24px] font-bold text-[#1E2124]">
                  {ledgerWaitingCount}건
                </div>
                <div className="mt-1 text-[12px] text-[#64748B]">
                  {firstLedgerWaiting ? `${firstLedgerWaiting.reportNumber} · 현장 확인 완료` : "대기 중인 조사대장 없음"}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setView("allocation")}
                className="cursor-pointer rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-left transition hover:border-[#256EF4]"
              >
                <div className="text-[12px] font-bold text-[#1D4ED8]">권역 배치안 보기 &rarr;</div>
                <div className="mt-1.5 text-[24px] font-bold text-[#1E2124]">
                  {teamSlots.length}팀 · {filteredMapCases.length}건
                </div>
                <div className="mt-1 text-[12px] text-[#475569]">
                  {regionBreakdown
                    .map((r) => `${r.region.replace(/[읍면]$/, "")} ${r.teamCount}팀`)
                    .join(" · ")}
                </div>
              </button>
            </div>

            {/* Filter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] bg-[#F7F8FA] px-4 py-2.5">
              <div className="flex items-center gap-2.5 text-[12px]">
                <span className="font-bold text-[#475569]">재해 유형</span>
                {(
                  [
                    { id: "ALL" as const, label: `전체 (${totalCount})` },
                    ...disasterFilters.map((type) => ({
                      id: type,
                      label: `${disasterLabel(type)} (${allCases.filter((c) => disasterTypeOf(c) === type).length})`,
                    })),
                  ]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMapDisasterFilter(item.id);
                      setSelectedMapCaseId(null);
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-bold transition ${
                      mapDisasterFilter === item.id
                        ? "border-[#256EF4] bg-white text-[#1D4ED8]"
                        : "border-transparent bg-transparent text-[#64748B] hover:text-[#1E2124]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-[12px]">
                <span className="font-bold text-[#475569]">표시 범위</span>
                {(
                  [
                    { key: "ALL", label: "전체 상태" },
                    { key: "UNASSIGNED", label: "미배정" },
                    { key: "ASSIGNED", label: "배정 완료" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setMapStatusFilter(item.key)}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-bold transition ${
                      mapStatusFilter === item.key
                        ? "border-[#256EF4] bg-white text-[#1D4ED8]"
                        : "border-transparent bg-transparent text-[#64748B] hover:text-[#1E2124]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Main 2-Column Map + Right Inspector Panels */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.72fr_1fr]">
              {/* Left Map Card */}
              <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-[#1E2124]">
                    제주특별자치도 농가 피해 분포 지도
                  </h2>
                  <span className="text-[12px] text-[#64748B]">
                    권역을 선택하면 해당 권역의 배치 근거를 봅니다.
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#E5E9F0] bg-[#F4F7FB]">
                  <JejuDamageMap
                    cases={mapCases}
                    selectedRegion={selectedMapRegion}
                    selectedCaseId={selectedMapCase?.reportNumber ?? null}
                    onSelectRegion={(region) => setSelectedMapRegion(region)}
                    onSelectCase={(id) => setSelectedMapCaseId(id)}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px] text-[#475569]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
                    신고 15건 이상
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E11D48]" />
                    신고 10~14건
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                    신고 1~9건
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#256EF4]" />
                    선택 농가
                  </span>
                </div>
              </section>

              {/* Right Column: Selected Farm Detail + Regional Recommendation */}
              <div className="space-y-4">
                {selectedMapCase ? (
                <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-bold text-[#1E2124]">선택 농가 상세</h2>
                    <ReviewStatusBadge
                      label={selectedMapCase.reviewLabel}
                      tone={selectedMapCase.reviewTone}
                    />
                  </div>

                  <dl className="space-y-2.5 rounded-xl border border-[#E5E9F0] bg-[#F8FAFC] p-4 text-[12px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">신고번호</dt>
                      <dd className="font-bold text-[#1E2124]">{selectedMapCase.reportNumber}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">농지 · 작물</dt>
                      <dd className="text-right font-semibold text-[#1E2124]">
                        {selectedMapCase.village ?? selectedMapCase.region} ·{" "}
                        {selectedMapCase.cropType}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">신고 피해 추정</dt>
                      <dd className="text-right font-bold text-[#1E2124]">
                        {selectedMapCase.estimatedArea}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">관찰 증상</dt>
                      <dd className="text-right text-[#334155]">{selectedMapCase.symptoms}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">예상 방문 소요</dt>
                      <dd className="text-right text-[#334155]">
                        약 {selectedMapCase.estimatedMinutes}분 (면적 기준 가정)
                      </dd>
                    </div>
                  </dl>

                  <Link
                    href={detailHref(selectedMapCase)}
                    className="mt-4 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#256EF4] text-[14px] font-bold text-white hover:bg-[#1D56C8]"
                  >
                    <DocumentOutlineIcon />
                    사건 상세 열기
                  </Link>
                </section>
                ) : (
                  <p className="rounded-xl border border-[#DCE3EC] bg-white p-5 text-[13px] text-[#64748B]">
                    선택한 권역에 해당하는 신고가 없습니다.
                  </p>
                )}

                <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
                  <h2 className="mb-3.5 text-[15px] font-bold text-[#1E2124]">
                    권역별 피해 · 추천 배치
                  </h2>
                  <div className="space-y-3.5">
                    {regionBreakdown.map((r, idx) => {
                      const barColor = idx === 0 ? "#DC2626" : idx === 1 ? "#E11D48" : "#F59E0B";
                      return (
                        <div key={r.region}>
                          <div className="flex items-center justify-between text-[13px]">
                            <span className="font-bold text-[#1E2124]">{r.region}</span>
                            <span className="text-[12px] text-[#64748B]">
                              {r.count}건 · {r.pct}% · 추천 {r.teamCount}팀
                              {r.officerCount > r.teamCount ? `(${r.officerCount}명)` : ""}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(12, r.pct)}%`,
                                backgroundColor: barColor,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setView("allocation")}
                    className="mt-4 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#93C5FD] bg-[#EFF6FF] text-[13px] font-bold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                  >
                    <CalendarOutlineIcon />
                    배치안 보고 조정하기
                  </button>
                </section>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

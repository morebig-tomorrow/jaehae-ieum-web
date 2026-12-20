"use client";

import { useMemo, useState } from "react";
import type { Allocation } from "../lib/types";
import { JejuDamageMap, type MapCase } from "./jeju-damage-map";
import {
  MAP_REGION_NAMES,
  REASSIGN_REASONS,
  TEAM_SURVEY_LIMIT_MINUTES,
  UNASSIGNED_TEAM_ID,
  assignCasesToTeams,
  teamMinutes,
  type AllocationOverrideMap,
  type OfficialCaseRow,
  type OfficialView,
  type TeamSlotMeta,
} from "./official-types";

function CheckCircleIcon({ color = "#16A34A", size = 16 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="10" cy="10" r="9" fill={color} />
      <path
        d="M6.2 10.2L8.7 12.7L13.8 7.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AllocationStepPill({ step }: { step: 2 | 3 }) {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-full border border-[#DCE3EC] bg-white px-4 py-2 text-[12px] font-semibold">
      <span className="inline-flex items-center gap-1.5 text-[#15803D]">
        <CheckCircleIcon color="#16A34A" size={15} />
        1 배정안
      </span>
      <span className="h-[1px] w-4 bg-[#CBD5E1]" />
      {step === 2 ? (
        <>
          <span className="inline-flex items-center gap-1.5 text-[#1D4ED8]">
            <span className="h-2 w-2 rounded-full bg-[#256EF4]" />
            2 승인 전 검토
          </span>
          <span className="h-[1px] w-4 bg-[#CBD5E1]" />
          <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
            <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />
            3 배정 확정
          </span>
        </>
      ) : (
        <>
          <span className="inline-flex items-center gap-1.5 text-[#15803D]">
            <CheckCircleIcon color="#16A34A" size={15} />
            2 승인 검토
          </span>
          <span className="h-[1px] w-4 bg-[#CBD5E1]" />
          <span className="inline-flex items-center gap-1.5 text-[#15803D]">
            <CheckCircleIcon color="#16A34A" size={15} />
            3 배정 확정
          </span>
        </>
      )}
    </div>
  );
}

/* ============================================================================
   05 · 공무원 / 조사팀별 방문 농가 배치안 (Figma 89:1167)
   ============================================================================ */
export function AllocationOverviewView({
  cases,
  teamSlots,
  allocation,
  overrides,
  mapCases,
  selectedMapRegion,
  selectedMapCaseId,
  onSelectMapRegion,
  onSelectMapCase,
  onNavigate,
  onOpenTeamEdit,
}: {
  cases: OfficialCaseRow[];
  teamSlots: TeamSlotMeta[];
  allocation: Allocation | null;
  overrides: AllocationOverrideMap;
  mapCases: MapCase[];
  selectedMapRegion: string | null;
  selectedMapCaseId: string | null;
  onSelectMapRegion: (region: string) => void;
  onSelectMapCase: (id: string) => void;
  onNavigate: (view: OfficialView) => void;
  onOpenTeamEdit: (teamId: number) => void;
}) {
  const byTeam = useMemo(
    () => assignCasesToTeams(cases, teamSlots, allocation, overrides),
    [cases, teamSlots, allocation, overrides],
  );
  const totalAssigned = cases.length;
  const totalOfficers = teamSlots.reduce((sum, t) => sum + t.officerCount, 0);
  const inspectedCount = cases.filter(
    (c) => c.status === "INSPECTED" || c.status === "CONFIRMED",
  ).length;
  const pendingLedgerCases = cases.filter((c) => c.status === "INSPECTED");

  const regionCounts = MAP_REGION_NAMES.map((region) => ({
    region,
    count: cases.filter((c) => c.region === region).length,
    teams: teamSlots.filter((t) => t.region === region).map((t) => t.shortName),
  }));

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사팀 배치
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">
            조사팀별 방문 농가 배치안
          </h1>
          <p className="mt-1 text-[14px] text-[#58616A]">
            신고 접수 위치와 농가 밀집 구역에 맞춰 현장조사반과 담당 공무원을 배치했습니다.
          </p>
        </div>
        <span className="inline-flex h-9 items-center rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-4 text-[13px] font-bold text-[#1D4ED8]">
          현장조사반 {teamSlots.length}팀 · 담당 공무원 {totalOfficers}명
        </span>
      </div>

      {/* 3 KPI cards with thin progress bars (matches 05.png) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-bold text-[#475569]">배정 대상 농가</div>
          <div className="mt-1.5 text-[24px] font-bold tracking-tight text-[#1E2124]">
            {totalAssigned}농가
          </div>
          <div className="mt-0.5 text-[12px] text-[#64748B]">
            {regionCounts.map((r) => `${r.region} ${r.count}`).join(" · ")}
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E9F0]">
            <div className="h-full w-full rounded-full bg-[#256EF4]" />
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-bold text-[#475569]">편성 현장조사반</div>
          <div className="mt-1.5 text-[24px] font-bold tracking-tight text-[#1E2124]">
            {teamSlots.length}팀 · {totalOfficers}명
          </div>
          <div className="mt-0.5 text-[12px] text-[#64748B]">
            구역별 담당 공무원 편성 · 균등 배정
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E9F0]">
            <div className="h-full w-[88%] rounded-full bg-[#0F9D8A]" />
          </div>
        </div>

        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
          <div className="text-[12px] font-bold text-[#1D4ED8]">현장조사 진행 연계</div>
          <div className="mt-1.5 text-[24px] font-bold tracking-tight text-[#1D4ED8]">
            {inspectedCount}건 완료 · {pendingLedgerCases.length}건 대기
          </div>
          <div className="mt-0.5 text-[12px] text-[#3B6AC9]">
            {pendingLedgerCases[0]
              ? `${pendingLedgerCases[0].reportNumber} · 조사대장 확인 대기`
              : "조사대장 확인 대기 없음"}
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#DBEAFE]">
            <div
              className="h-full rounded-full bg-[#256EF4]"
              style={{ width: `${totalAssigned > 0 ? Math.round((inspectedCount / totalAssigned) * 100) : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2-Column Main: Left Map + Legend, Right Team Summary List */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.12fr_1fr]">
        {/* Left Card */}
        <section className="flex flex-col rounded-xl border border-[#DCE3EC] bg-white p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#1E2124]">
              권역 · 리(마을) 농가 분포 지도
            </h2>
            <span className="rounded-full border border-[#DCE3EC] bg-[#F8FAFC] px-3 py-1 text-[12px] font-semibold text-[#475569]">
              {regionCounts.map((r) => `${r.region.replace(/[읍면]$/, "")} ${r.count}`).join(" · ")}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F0] bg-[#F4F7FB]">
            <JejuDamageMap
              cases={mapCases}
              selectedRegion={selectedMapRegion}
              selectedCaseId={selectedMapCaseId}
              onSelectRegion={onSelectMapRegion}
              onSelectCase={onSelectMapCase}
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {regionCounts.map((r, idx) => {
              const dotColor = idx === 0 ? "#256EF4" : idx === 1 ? "#0F9D8A" : "#1B9E4B";
              const isSelected = selectedMapRegion === r.region;
              return (
                <button
                  key={r.region}
                  type="button"
                  onClick={() => onSelectMapRegion(r.region)}
                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition ${
                    isSelected
                      ? "border-[#256EF4] bg-[#EFF6FF]"
                      : "border-[#E5E9F0] bg-[#F8FAFC] hover:border-[#CBD5E1]"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#1E2124]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    {r.region}
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#64748B]">
                    {r.count}농가 · {r.teams.length > 0 ? r.teams.join("·") : "지원팀"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Card: Team List */}
        <section className="flex flex-col rounded-xl border border-[#DCE3EC] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#1E2124]">
              조사팀별 담당 공무원 · 배정 농가 요약
            </h2>
            <span className="text-[12px] text-[#64748B]">팀 선택 시 상세 수정</span>
          </div>

          <div className="flex flex-1 flex-col gap-2.5">
            {teamSlots.map((team) => {
              const items = byTeam.get(team.id) ?? [];
              return (
                <div
                  key={team.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E9F0] bg-[#FAFBFC] px-4 py-3 transition hover:border-[#93C5FD] hover:bg-[#F8FBFF]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: team.color }}
                      />
                      <span className="text-[14px] font-bold text-[#1E2124]">{team.name}</span>
                      <span className="rounded bg-[#EEF2F7] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
                        공무원 {team.officerCount}명
                      </span>
                    </div>
                    <div className="mt-1 truncate text-[12px] text-[#475569]">
                      {team.villageLabel} · 담당 {team.officerNames}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className="text-[15px] font-bold tabular-nums"
                      style={{ color: team.color }}
                    >
                      {items.length}농가
                    </span>
                    <span className="text-[12px] font-semibold tabular-nums text-[#64748B]">
                      {teamMinutes(items)}/{TEAM_SURVEY_LIMIT_MINUTES}분
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenTeamEdit(team.id)}
                      className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-[12px] font-semibold text-[#334155] hover:border-[#256EF4] hover:text-[#1D4ED8]"
                    >
                      상세 &rsaquo;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("map")}
            className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#256EF4] bg-white px-4 text-[13px] font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
          >
            제주 피해 지도 크게 보기
          </button>
          <button
            type="button"
            onClick={() => onNavigate("reports")}
            className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
          >
            전체 신고 목록
          </button>
        </div>
        <button
          type="button"
          onClick={() => onOpenTeamEdit(teamSlots[0]?.id ?? 1)}
          className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-[#256EF4] px-5 text-[13px] font-bold text-white hover:bg-[#1D56C8]"
        >
          농가별 배정 확인·수정
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   05-A · 농가별 배정 확인·수정 (Figma 555:698)
   ============================================================================ */
export function AllocationEditView({
  cases,
  teamSlots,
  allocation,
  overrides,
  initialTeamId,
  onSaveOverride,
  onResetOverride,
  onNavigate,
}: {
  cases: OfficialCaseRow[];
  teamSlots: TeamSlotMeta[];
  allocation: Allocation | null;
  overrides: AllocationOverrideMap;
  initialTeamId: number;
  onSaveOverride: (reportNumber: string, fromTeamId: number, toTeamId: number, reason: string) => void;
  onResetOverride: (reportNumber: string) => void;
  onNavigate: (view: OfficialView) => void;
}) {
  const [selectedTeamId, setSelectedTeamId] = useState<number>(
    teamSlots.some((t) => t.id === initialTeamId) ? initialTeamId : (teamSlots[0]?.id ?? 1),
  );
  const byTeam = useMemo(
    () => assignCasesToTeams(cases, teamSlots, allocation, overrides),
    [cases, teamSlots, allocation, overrides],
  );
  const unassignedEntries = byTeam.get(UNASSIGNED_TEAM_ID) ?? [];
  const showingUnassigned = selectedTeamId === UNASSIGNED_TEAM_ID;
  const activeTeam = showingUnassigned
    ? undefined
    : (teamSlots.find((t) => t.id === selectedTeamId) ?? teamSlots[0]);
  const teamEntries = byTeam.get(showingUnassigned ? UNASSIGNED_TEAM_ID : (activeTeam?.id ?? 1)) ?? [];
  const minutesOf = (teamId: number) => teamMinutes(byTeam.get(teamId) ?? []);

  const [selectedReportNumber, setSelectedReportNumber] = useState<string>(
    teamEntries[0]?.row.reportNumber ?? "",
  );
  const selectedEntry =
    teamEntries.find((e) => e.row.reportNumber === selectedReportNumber) ?? teamEntries[0] ?? null;

  const [targetTeamId, setTargetTeamId] = useState<number>(
    selectedEntry?.assignedTeamId ?? activeTeam?.id ?? 1,
  );
  const [reason, setReason] = useState<string>(REASSIGN_REASONS[0]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSelectTeam = (teamId: number) => {
    setSelectedTeamId(teamId);
    const nextList = byTeam.get(teamId) ?? [];
    const first = nextList[0];
    setSelectedReportNumber(first?.row.reportNumber ?? "");
    setTargetTeamId(first?.assignedTeamId ?? teamId);
    setSavedNotice(null);
  };

  const handleSelectFarm = (reportNumber: string, currentTeamId: number) => {
    setSelectedReportNumber(reportNumber);
    setTargetTeamId(currentTeamId);
    setSavedNotice(null);
  };

  const totalTeamMinutes = teamMinutes(teamEntries);
  // 선택한 농가를 옮겼을 때 그 팀의 조사시간 합계. 지금 팀이면 그대로다.
  const minutesAfterMove = (teamId: number) =>
    selectedEntry == null || selectedEntry.assignedTeamId === teamId
      ? minutesOf(teamId)
      : minutesOf(teamId) + selectedEntry.row.estimatedMinutes;
  const canMoveTo = (teamId: number) => minutesAfterMove(teamId) <= TEAM_SURVEY_LIMIT_MINUTES;
  const targetFits = canMoveTo(targetTeamId);

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사팀 배치 &gt; 농가별 배정
      </div>

      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">
          농가별 배정 확인·수정
        </h1>
        <p className="mt-1 text-[14px] text-[#58616A]">
          팀별 방문 농가 목록을 확인하고, 동선이나 조사 시간에 따라 배정 팀을 조정한 뒤 승인 전 검토로 반영합니다.
          팀마다 예상 조사시간은 {TEAM_SURVEY_LIMIT_MINUTES}분 이내로 편성합니다.
        </p>
      </div>

      {/* Team Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {teamSlots.map((team) => {
          const active = team.id === activeTeam?.id;
          const count = (byTeam.get(team.id) ?? []).length;
          return (
            <button
              key={team.id}
              type="button"
              onClick={() => handleSelectTeam(team.id)}
              className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-[13px] font-bold transition ${
                active
                  ? "border-[#256EF4] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#DCE3EC] bg-white text-[#475569] hover:border-[#94A3B8]"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: team.color }}
              />
              {team.name}
              <span className="text-[12px] font-semibold opacity-80">
                ({count} · {minutesOf(team.id)}분)
              </span>
            </button>
          );
        })}
        {unassignedEntries.length > 0 && (
          <button
            type="button"
            onClick={() => handleSelectTeam(UNASSIGNED_TEAM_ID)}
            className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-[13px] font-bold transition ${
              showingUnassigned
                ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]"
                : "border-[#FECACA] bg-white text-[#B91C1C] hover:border-[#F87171]"
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            미배정
            <span className="text-[12px] font-semibold opacity-80">({unassignedEntries.length})</span>
          </button>
        )}
      </div>

      {/* 2-Column Split */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
        {/* Left: Team Farm Table */}
        <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-[#1E2124]">
                {showingUnassigned ? "미배정 농가" : `${activeTeam?.name} · ${activeTeam?.villageLabel}`}
              </h2>
              <p className="text-[12px] text-[#64748B]">
                {showingUnassigned
                  ? `모든 팀이 예상 조사시간 ${TEAM_SURVEY_LIMIT_MINUTES}분을 채워 넣지 못한 농가입니다. 다음 날로 이월하거나 시간이 남는 팀으로 옮기세요.`
                  : `담당 공무원 ${activeTeam?.officerCount}명 · ${activeTeam?.officerNames}`}
              </p>
            </div>
            {showingUnassigned ? (
              <span className="text-[13px] font-bold text-[#B91C1C]">
                {teamEntries.length}농가 · 조사 {totalTeamMinutes}분
              </span>
            ) : (
              <div className="min-w-[180px] text-right">
                <span className="text-[13px] font-bold text-[#1D4ED8]">
                  {teamEntries.length}농가 · 예상 조사 {totalTeamMinutes}분 / {TEAM_SURVEY_LIMIT_MINUTES}분
                </span>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E9F0]">
                  <div
                    className="h-full rounded-full bg-[#256EF4]"
                    style={{ width: `${Math.min(100, Math.round((totalTeamMinutes / TEAM_SURVEY_LIMIT_MINUTES) * 100))}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#E5E9F0]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E5E9F0] bg-[#F8FAFC] text-[#475569]">
                  <th className="px-3.5 py-2.5 font-bold">농가 · 신고번호</th>
                  <th className="px-3.5 py-2.5 font-bold">농가 위치</th>
                  <th className="px-3.5 py-2.5 font-bold">예상 조사</th>
                  <th className="px-3.5 py-2.5 font-bold">상태</th>
                </tr>
              </thead>
              <tbody>
                {teamEntries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[#64748B]">
                      이 팀에 배정된 농가가 없습니다.
                    </td>
                  </tr>
                ) : (
                  teamEntries.map((entry) => {
                    const isSelected = selectedEntry?.row.reportNumber === entry.row.reportNumber;
                    return (
                      <tr
                        key={entry.row.reportNumber}
                        onClick={() => handleSelectFarm(entry.row.reportNumber, entry.assignedTeamId)}
                        className={`cursor-pointer border-b border-[#EEF2F6] last:border-b-0 transition ${
                          isSelected ? "bg-[#EFF6FF]" : "hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <td className="px-3.5 py-3">
                          <div className="font-bold text-[#1E2124]">{entry.row.farmerName}</div>
                          <div className="text-[12px] font-semibold text-[#1D4ED8]">
                            {entry.row.reportNumber}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 text-[#475569]">
                          {entry.row.region} {entry.row.village ?? ""}
                        </td>
                        <td className="px-3.5 py-3 font-semibold text-[#334155]">
                          {entry.row.estimatedMinutes}분
                        </td>
                        <td className="px-3.5 py-3">
                          {entry.assignedTeamId === UNASSIGNED_TEAM_ID ? (
                            <span className="inline-flex rounded bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                              미배정
                            </span>
                          ) : entry.overridden ? (
                            <span className="inline-flex rounded bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                              팀 변경됨
                            </span>
                          ) : (
                            <span className="inline-flex rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
                              {entry.row.assignmentLabel}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Selected Farm Detail & Reassignment Panel */}
        <section className="flex flex-col rounded-xl border border-[#DCE3EC] bg-white p-5">
          {selectedEntry ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[16px] font-bold text-[#1E2124]">
                    {selectedEntry.row.farmerName} ({selectedEntry.row.reportNumber})
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {selectedEntry.row.regionCrop}
                  </p>
                </div>
                <span className="rounded-md bg-[#F59E0B] px-2.5 py-1 text-[11px] font-bold text-[#1E2124]">
                  {selectedEntry.row.reviewLabel}
                </span>
              </div>

              <dl className="mt-4 space-y-2 rounded-xl border border-[#E5E9F0] bg-[#F8FAFC] p-4 text-[13px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">농가 위치</dt>
                  <dd className="text-right font-semibold text-[#1E2124]">
                    {selectedEntry.row.location}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">경작 면적</dt>
                  <dd className="text-right font-semibold text-[#1E2124]">
                    {selectedEntry.row.cultivationAreaM2
                      ? `${selectedEntry.row.cultivationAreaM2.toLocaleString("ko-KR")}㎡`
                      : "미확인"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">예상 조사</dt>
                  <dd className="text-right font-semibold text-[#1E2124]">
                    약 {selectedEntry.row.estimatedMinutes}분
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">현재 배정</dt>
                  <dd className="text-right font-bold text-[#1D4ED8]">
                    {teamSlots.find((t) => t.id === selectedEntry.assignedTeamId)?.name ?? "미배정"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">배정 이유</dt>
                  <dd className="text-right text-[#475569]">{selectedEntry.reason}</dd>
                </div>
              </dl>

              <div className="mt-4">
                <div className="text-[12px] font-bold text-[#334155]">변경할 팀</div>
                <div
                  className="mt-2 grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${Math.min(teamSlots.length, 6) || 1}, minmax(0, 1fr))` }}
                >
                  {teamSlots.map((team) => {
                    const active = targetTeamId === team.id;
                    const fits = canMoveTo(team.id);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        disabled={!fits}
                        title={fits ? undefined : `옮기면 ${minutesAfterMove(team.id)}분이 되어 ${TEAM_SURVEY_LIMIT_MINUTES}분을 넘어요`}
                        onClick={() => {
                          setTargetTeamId(team.id);
                          setSavedNotice(null);
                        }}
                        className={`flex h-12 flex-col items-center justify-center rounded-lg border text-[12px] font-bold transition ${
                          !fits
                            ? "cursor-not-allowed border-[#E5E9F0] bg-[#F8FAFC] text-[#A0AEC0]"
                            : active
                              ? "cursor-pointer border-[#256EF4] bg-[#256EF4] text-white"
                              : "cursor-pointer border-[#CBD5E1] bg-white text-[#334155] hover:border-[#256EF4]"
                        }`}
                      >
                        {team.shortName}
                        <span className="text-[10px] font-semibold opacity-80">
                          {fits ? `${TEAM_SURVEY_LIMIT_MINUTES - minutesOf(team.id)}분 남음` : "시간 초과"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4">
                <div className="text-[12px] font-bold text-[#334155]">변경 이유</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {REASSIGN_REASONS.map((item) => {
                    const active = reason === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setReason(item)}
                        className={`h-8 cursor-pointer rounded-full border px-3 text-[12px] font-semibold transition ${
                          active
                            ? "border-[#256EF4] bg-[#EFF6FF] text-[#1D4ED8]"
                            : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#94A3B8]"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p
                className={`mt-2 text-[12px] font-semibold ${targetFits ? "text-[#475569]" : "text-[#B91C1C]"}`}
              >
                {teamSlots.find((t) => t.id === targetTeamId)?.name ?? "선택한 팀"} 예상 조사{" "}
                {minutesAfterMove(targetTeamId)}분 / {TEAM_SURVEY_LIMIT_MINUTES}분
                {targetFits ? "" : " · 시간이 넘어 옮길 수 없어요"}
              </p>

              {savedNotice && (
                <div className="mt-3 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[12px] font-semibold text-[#15803D]">
                  {savedNotice}
                </div>
              )}

              <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    onResetOverride(selectedEntry.row.reportNumber);
                    setTargetTeamId(selectedEntry.baseTeamId);
                    setSavedNotice("초기 배정으로 되돌렸습니다.");
                  }}
                  className="h-10 cursor-pointer rounded-lg border border-[#CBD5E1] bg-white text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                >
                  선택 초기화
                </button>
                <button
                  type="button"
                  disabled={!targetFits || targetTeamId === UNASSIGNED_TEAM_ID}
                  onClick={() => {
                    onSaveOverride(
                      selectedEntry.row.reportNumber,
                      selectedEntry.baseTeamId,
                      targetTeamId,
                      reason,
                    );
                    const nextTeamName =
                      teamSlots.find((t) => t.id === targetTeamId)?.name ?? `${targetTeamId}팀`;
                    setSavedNotice(`${nextTeamName} 배정 변경을 검토안에 반영했습니다.`);
                  }}
                  className="h-10 cursor-pointer rounded-lg bg-[#256EF4] text-[13px] font-bold text-white hover:bg-[#1D56C8] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
                >
                  검토안에 반영
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-[13px] text-[#64748B]">
              좌측 목록에서 농가를 선택하세요.
            </div>
          )}
        </section>
      </div>

      {/* Bottom Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => onNavigate("allocation")}
          className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
        >
          배치도로 돌아가기
        </button>
        <button
          type="button"
          onClick={() => onNavigate("allocation-confirm")}
          className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-[#256EF4] px-5 text-[13px] font-bold text-white hover:bg-[#1D56C8]"
        >
          승인 전 검토
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   06 · 조사팀 배정 승인 전 검토 (Figma 89:1304)
   07 · 조사팀 배정 확정 결과 (Figma 89:1408)
   ============================================================================ */
export function AllocationReviewOrDoneView({
  mode,
  cases,
  teamSlots,
  allocation,
  overrides,
  allocationPending,
  allocationError,
  onApprove,
  onNavigate,
}: {
  mode: "confirm" | "done";
  cases: OfficialCaseRow[];
  teamSlots: TeamSlotMeta[];
  allocation: Allocation | null;
  overrides: AllocationOverrideMap;
  allocationPending: boolean;
  allocationError: string | null;
  onApprove: () => void;
  onNavigate: (view: OfficialView) => void;
}) {
  const byTeam = useMemo(
    () => assignCasesToTeams(cases, teamSlots, allocation, overrides),
    [cases, teamSlots, allocation, overrides],
  );
  const totalAssigned = cases.length;
  const totalOfficers = teamSlots.reduce((sum, t) => sum + t.officerCount, 0);
  const inspectedCount = cases.filter(
    (c) => c.status === "INSPECTED" || c.status === "CONFIRMED",
  ).length;
  const firstLedgerWaiting = cases.find((c) => c.status === "INSPECTED");
  const unassignedCount = (byTeam.get(UNASSIGNED_TEAM_ID) ?? []).length;

  const regionSummary = MAP_REGION_NAMES.map(
    (region) =>
      `${region.replace(/[읍면]$/, "")} ${cases.filter((c) => c.region === region).length}`,
  ).join(" · ");

  const overrideEntries = Object.entries(overrides).filter(
    ([, item]) => item.fromTeamId !== item.toTeamId,
  );

  const isDone = mode === "done";

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사팀 배치 &gt; {isDone ? "배정 확정" : "승인 전 검토"}
      </div>

      {/* Header + 3-Step Pill */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">
            {isDone
              ? `${teamSlots.length}팀의 배정이 확정됐습니다`
              : "조사팀별 농가 배정 승인 전 검토"}
          </h1>
          <p className="mt-1 text-[14px] text-[#58616A]">
            {isDone
              ? "승인한 팀별 농가 수와 변경 내역을 확인할 수 있습니다."
              : "팀별 배정 농가 수와 예상 조사 시간, 담당자가 변경한 항목을 확인한 뒤 승인하세요."}
          </p>
        </div>
        <AllocationStepPill step={isDone ? 3 : 2} />
      </div>

      {allocationError && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#B91C1C]">
          {allocationError}
        </div>
      )}

      {/* Top Horizontal Summary Card + Segmented Team Distribution Bar */}
      <section
        className={`rounded-xl border p-5 ${
          isDone
            ? "border-[#BBF7D0] bg-[#F0FDF4]"
            : "border-[#DCE3EC] bg-white"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {isDone && <CheckCircleIcon color="#16A34A" size={32} />}
            <div>
              <div
                className={`text-[15px] font-bold ${
                  isDone ? "text-[#15803D]" : "text-[#1D4ED8]"
                }`}
              >
                {isDone
                  ? `조사팀 ${teamSlots.length}개 · 배정 확정`
                  : `전체 ${totalAssigned}농가 · 조사팀 ${teamSlots.length}개`}
              </div>
              <div className="mt-0.5 text-[12px] text-[#64748B]">
                {isDone
                  ? `접수 위치 기준 ${regionSummary} · 승인된 팀별 방문 배정 결과입니다.`
                  : `접수 위치 기준 ${regionSummary}`}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">배정 농가</div>
              <div
                className={`text-[18px] font-bold ${
                  isDone ? "text-[#15803D]" : "text-[#1D4ED8]"
                }`}
              >
                {totalAssigned}농가
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">편성 인력</div>
              <div className="text-[18px] font-bold text-[#1E2124]">
                {teamSlots.length}팀 · {totalOfficers}명
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">조사 완료</div>
              <div className="text-[18px] font-bold text-[#1D4ED8]">{inspectedCount}건</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">이월 건수</div>
              <div className="text-[18px] font-bold text-[#15803D]">{unassignedCount}건</div>
            </div>
          </div>
        </div>

        {/* Segmented Bar (exact match to 06.png & 07.png) */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {teamSlots.map((team) => {
            const count = (byTeam.get(team.id) ?? []).length;
            const weight = Math.max(1, count);
            return (
              <div
                key={team.id}
                style={{
                  backgroundColor: team.color,
                  flexGrow: weight,
                  flexBasis: "120px",
                }}
                className="flex h-8 items-center justify-between rounded-md px-3 text-[12px] font-bold text-white"
              >
                <span className="truncate">
                  {team.name} · {count}농가
                </span>
                {team.officerCount > 1 && (
                  <span className="ml-2 shrink-0 text-[11px] font-medium opacity-90">
                    공무원 {team.officerCount}명
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3x2 Grid of Team Cards + 6th Summary Checklist Card */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teamSlots.map((team) => {
          const items = byTeam.get(team.id) ?? [];
          const minutes = teamMinutes(items);
          const sampleNames = items
            .slice(0, 2)
            .map((e) => `${e.row.farmerName} (${e.row.reportNumber.slice(-4)})`)
            .join(" · ");
          const hasCompleted = items.some(
            (e) => e.row.status === "INSPECTED" || e.row.status === "CONFIRMED",
          );
          const pct = Math.min(100, Math.round((items.length / Math.max(1, totalAssigned)) * 280));

          return (
            <div
              key={team.id}
              className="flex flex-col rounded-xl border border-[#DCE3EC] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: team.color }}
                  />
                  <span className="text-[14px] font-bold text-[#1E2124]">{team.name}</span>
                  <span className="rounded bg-[#EEF2F7] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
                    공무원 {team.officerCount}명
                  </span>
                </div>
                {isDone ? (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[12px] font-bold"
                    style={{ backgroundColor: team.softBg, color: team.badgeText }}
                  >
                    {items.length}농가
                  </span>
                ) : (
                  <span className="text-[17px] font-bold" style={{ color: team.color }}>
                    {items.length}농가
                  </span>
                )}
              </div>

              <div className="mt-3 text-[14px] font-bold text-[#1E2124]">{team.villageLabel}</div>
              <div className="text-[12px] text-[#64748B]">
                담당 공무원 {team.officerCount}명 · {team.officerNames}
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(20, pct)}%`, backgroundColor: team.color }}
                />
              </div>

              <div className="mt-3 rounded-lg bg-[#F8FAFC] px-3 py-2.5 text-[12px]">
                <div className="truncate font-semibold text-[#334155]">
                  {hasCompleted ? "조사 완료" : "상세 확인"}: {sampleNames || "배정 대기"}
                </div>
                <div className="mt-0.5 text-[#64748B]">
                  예상 조사 {minutes}분 / {TEAM_SURVEY_LIMIT_MINUTES}분
                </div>
              </div>
            </div>
          );
        })}

        {/* 6th Card: Checklist (06) or Next Steps (07) */}
        <div
          className={`flex flex-col justify-between rounded-xl border p-4 ${
            isDone
              ? "border-[#BFDBFE] bg-[#F5F9FF]"
              : "border-[#DCE3EC] bg-[#F8FAFC]"
          }`}
        >
          <div>
            <h3
              className={`text-[14px] font-bold ${
                isDone ? "text-[#1D4ED8]" : "text-[#1E2124]"
              }`}
            >
              {isDone ? "다음 업무 안내" : "승인 전 확인"}
            </h3>
            <ul className="mt-3 space-y-2.5 text-[12px] text-[#334155]">
              {isDone ? (
                <>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon color="#16A34A" size={16} />
                    <span>팀별 방문 목록을 현장조사 모바일에 전달</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon color="#16A34A" size={16} />
                    <span>
                      {firstLedgerWaiting
                        ? `${firstLedgerWaiting.reportNumber} 조사대장 검토 대기`
                        : "조사대장 검토 대기 없음"}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon color="#16A34A" size={16} />
                    <span>완료된 조사 건의 조사대장 확인·보완 진행</span>
                  </li>
                </>
              ) : (
                <>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon color="#16A34A" size={16} />
                    <span>
                      배정 농가 수 합계 {totalAssigned - unassignedCount}건 · 미배정 {unassignedCount}건
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon color="#16A34A" size={16} />
                    <span>
                      팀마다 예상 조사시간 {TEAM_SURVEY_LIMIT_MINUTES}분 이내
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon color="#16A34A" size={16} />
                    <span>변경한 농가의 조사 및 이동 시간을 확인</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon color="#16A34A" size={16} />
                    <span>상세 시간이 없는 농가는 별도 확인 필요</span>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Modified Assignments Box */}
      <section
        className={`rounded-xl border p-4 ${
          isDone
            ? "border-[#BBF7D0] bg-[#F0FDF4]"
            : "border-[#BFDBFE] bg-[#EFF6FF]"
        }`}
      >
        <div
          className={`text-[13px] font-bold ${
            isDone ? "text-[#15803D]" : "text-[#1D4ED8]"
          }`}
        >
          {isDone ? "승인된 배정 변경 내역" : "담당자가 수정한 배정"}
        </div>
        {overrideEntries.length === 0 ? (
          <p className="mt-1.5 text-[13px] text-[#475569]">
            초기 배정안에서 팀이 변경된 농가가 없습니다.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-[13px] text-[#334155]">
            {overrideEntries.map(([reportNumber, item]) => {
              const fromName = teamSlots.find((t) => t.id === item.fromTeamId)?.name ?? `${item.fromTeamId}팀`;
              const toName = teamSlots.find((t) => t.id === item.toTeamId)?.name ?? `${item.toTeamId}팀`;
              return (
                <li key={reportNumber} className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#1E2124]">{reportNumber}</span>
                  <span>
                    {fromName} → {toName}
                  </span>
                  <span className="rounded bg-white/80 px-2 py-0.5 text-[12px] text-[#475569]">
                    사유: {item.reason}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          {isDone ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate("allocation")}
                className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                배치도로 돌아가기
              </button>
              <button
                type="button"
                onClick={() => onNavigate("map")}
                className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                피해 지도 보기
              </button>
              <button
                type="button"
                onClick={() => onNavigate("dashboard")}
                className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                대시보드
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate("allocation-edit")}
                className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                배정안 수정하기
              </button>
              <button
                type="button"
                onClick={() => onNavigate("map")}
                className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                피해 지도 보기
              </button>
            </>
          )}
        </div>

        {isDone ? (
          <button
            type="button"
            onClick={() => onNavigate("ledger-draft")}
            className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-[#256EF4] px-5 text-[13px] font-bold text-white hover:bg-[#1D56C8]"
          >
            조사대장 확인·보완으로 이동
          </button>
        ) : (
          <button
            type="button"
            disabled={allocationPending}
            onClick={onApprove}
            className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-[#256EF4] px-6 text-[13px] font-bold text-white hover:bg-[#1D56C8] disabled:opacity-60"
          >
            {allocationPending ? "승인 처리 중..." : "배정 승인"}
          </button>
        )}
      </div>
    </div>
  );
}

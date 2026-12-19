import type {
  Allocation,
  FruitCountRecord,
  InspectionDocument,
  InspectionPlan,
  Report,
  ReportDetail,
  Team,
} from "../lib/types";
import type { PhotoDamageStatus } from "../lib/photo-damage";
import { formatArea, formatShortDate } from "../lib/format";

/** 가상 신고(seed)의 신고인 ID 접두어. Backend DemoReportSeeder와 같다. */
export const VIRTUAL_FARMER_PREFIX = "virtual-farmer-";

export type OfficialView =
  | "dashboard"
  | "map"
  | "reports"
  | "reports-withdrawn"
  | "case-detail"
  | "plan"
  | "allocation"
  | "allocation-edit"
  | "allocation-confirm"
  | "allocation-done"
  | "damage-calc"
  | "ledger-draft"
  | "ledger-confirm"
  | "recovery-report"
  | "situation-report"
  | "ledger-done";

export type OfficialCaseRow = {
  reportNumber: string;
  region: string;
  cropType: string;
  regionCrop: string;
  location: string;
  village: string | null;
  reportedDate: string;
  estimatedArea: string;
  cultivationAreaM2: number | null;
  damageAreaM2: number | null;
  symptoms: string;
  reviewLabel: "접수 확인" | "검토 완료" | "자료 확인";
  reviewTone: "amber" | "green" | "neutral";
  assignmentLabel: string;
  status: Report["status"];
  liveId?: number;
  virtual: boolean;
  photoDamageStatus: PhotoDamageStatus;
  farmerName: string;
  estimatedMinutes: number;
};

export type TeamSlotMeta = {
  id: number;
  shortName: string;
  name: string;
  region: string;
  villageLabel: string;
  officerCount: number;
  officerNames: string;
  color: string;
  softBg: string;
  badgeText: string;
  permittedRegions: string[];
  availableMinutes: number;
};

export type AllocationOverride = {
  fromTeamId: number;
  toTeamId: number;
  reason: string;
};

export type AllocationOverrideMap = Record<string, AllocationOverride>;

export type LedgerFormState = {
  disasterNamePeriod: string;
  inspectionDate: string;
  farmerName: string;
  residentIdMasked: string;
  address: string;
  familySummary: string;
  studentSummary: string;
  officerSignatures: string;
  cultivationAreaM2: number;
  convertedDamageM2: number;
  ownershipSummary: string;
  policyLoanSummary: string;
  livestockStatus: string;
  livestockAmount: string;
  facilitySummary: string;
  facilityInstalled: string;
  facilityDamage: string;
  uploadedPdfName: string | null;
};

export const TEAM_STYLE_PRESETS = [
  {
    villageLabel: "남원읍 남원리",
    region: "남원읍",
    officerCount: 1,
    officerNames: "이○○",
    color: "#256EF4",
    softBg: "#EFF6FF",
    badgeText: "#1D4ED8",
  },
  {
    villageLabel: "남원읍 위미·하례리",
    region: "남원읍",
    officerCount: 2,
    officerNames: "박○○·김○○",
    color: "#4B83F6",
    softBg: "#EFF6FF",
    badgeText: "#1D4ED8",
  },
  {
    villageLabel: "성산읍 신산리",
    region: "성산읍",
    officerCount: 1,
    officerNames: "최○○",
    color: "#0F9D8A",
    softBg: "#ECFDF5",
    badgeText: "#047857",
  },
  {
    villageLabel: "성산읍 삼달리",
    region: "성산읍",
    officerCount: 1,
    officerNames: "오○○",
    color: "#23B09D",
    softBg: "#ECFDF5",
    badgeText: "#047857",
  },
  {
    villageLabel: "표선면 표선리",
    region: "표선면",
    officerCount: 1,
    officerNames: "윤○○",
    color: "#1B9E4B",
    softBg: "#ECFDF5",
    badgeText: "#15803D",
  },
  {
    villageLabel: "남원·성산 지원반",
    region: "남원읍",
    officerCount: 1,
    officerNames: "강○○",
    color: "#0E7490",
    softBg: "#ECFEFF",
    badgeText: "#0E7490",
  },
] as const;

export const FARMER_DEMO_NAMES = [
  "홍길동",
  "한○○",
  "양○○",
  "김영수",
  "고○○",
  "장○○",
  "부○○",
  "송○○",
  "강○○",
  "정○○",
  "현○○",
  "오○○",
] as const;

export const REASSIGN_REASONS = [
  "이동 동선 조정",
  "조사 시간 조정",
  "방문 일정 조정",
] as const;

export const MAP_REGION_NAMES = ["남원읍", "성산읍", "표선면"] as const;

/** "서귀포시 남원읍 위미리 (가상 농지 33)"에서 리 이름을 꺼낸다. */
export function villageOf(location: string | null | undefined) {
  return location?.match(/\S+리(?=\s|$|\()/)?.[0] ?? null;
}

export function buildTeamSlots(teams: Team[]): TeamSlotMeta[] {
  const regionRank = (region?: string) => {
    if (region === "남원읍") return 0;
    if (region === "성산읍") return 1;
    if (region === "표선면") return 2;
    return 3;
  };

  const source =
    teams.length > 0
      ? teams
          .slice(0, 5)
          .toSorted(
            (a, b) =>
              regionRank(a.permittedRegions[0]) - regionRank(b.permittedRegions[0]) ||
              a.id - b.id,
          )
      : TEAM_STYLE_PRESETS.slice(0, 5).map((preset, idx) => ({
          id: idx + 1,
          name: `조사 ${idx + 1}팀`,
          availableMinutes: 480,
          permittedRegions: [preset.region],
        }));

  return source.map((team, idx) => {
    const preset = TEAM_STYLE_PRESETS[idx % TEAM_STYLE_PRESETS.length];
    const primaryRegion = team.permittedRegions[0] ?? preset.region;
    return {
      id: team.id,
      shortName: `${idx + 1}팀`,
      name: `조사 ${idx + 1}팀`,
      region: primaryRegion,
      villageLabel:
        primaryRegion === preset.region ? preset.villageLabel : `${primaryRegion} 담당 구역`,
      officerCount: preset.officerCount,
      officerNames: preset.officerNames,
      color: preset.color,
      softBg: preset.softBg,
      badgeText: preset.badgeText,
      permittedRegions: team.permittedRegions.length > 0 ? team.permittedRegions : [preset.region],
      availableMinutes: team.availableMinutes,
    };
  });
}

export function buildOfficialCases(
  liveReports: Report[],
  photoDamageByReport: Record<number, { status: PhotoDamageStatus; symptoms: string }>,
  pendingSupplementReportIds: number[],
): OfficialCaseRow[] {
  const submitted = liveReports
    .filter((r) => r.status !== "DRAFT" && r.reportNumber)
    .toSorted((a, b) => (a.reportNumber ?? "").localeCompare(b.reportNumber ?? ""));

  if (submitted.length === 0) {
    return [
      {
        reportNumber: "JEJU-2026-0001",
        region: "남원읍",
        cropType: "노지감귤",
        regionCrop: "남원읍 · 노지감귤",
        location: "서귀포시 남원읍 남원리 123-4",
        village: "남원리",
        reportedDate: "12월 7일",
        estimatedArea: "1,650㎡",
        cultivationAreaM2: 4950,
        damageAreaM2: 1650,
        symptoms: "우박 낙과 · 파엽 · 하우스 비닐 파손",
        reviewLabel: "접수 확인",
        reviewTone: "amber",
        assignmentLabel: "현장조사 완료 · 1팀",
        status: "INSPECTED",
        virtual: false,
        photoDamageStatus: "OBSERVED",
        farmerName: "홍길동",
        estimatedMinutes: 60,
      },
      {
        reportNumber: "JEJU-2026-0002",
        region: "성산읍",
        cropType: "월동무",
        regionCrop: "성산읍 · 월동무",
        location: "서귀포시 성산읍 신산리 421",
        village: "신산리",
        reportedDate: "12월 8일",
        estimatedArea: "720㎡",
        cultivationAreaM2: 2400,
        damageAreaM2: 720,
        symptoms: "잎 손상 · 표면 상처",
        reviewLabel: "검토 완료",
        reviewTone: "green",
        assignmentLabel: "배정 완료",
        status: "ASSIGNED",
        virtual: false,
        photoDamageStatus: "OBSERVED",
        farmerName: "한○○",
        estimatedMinutes: 45,
      },
      {
        reportNumber: "JEJU-2026-0003",
        region: "표선면",
        cropType: "노지감귤",
        regionCrop: "표선면 · 노지감귤",
        location: "서귀포시 표선면 표선리 119",
        village: "표선리",
        reportedDate: "12월 9일",
        estimatedArea: "540㎡",
        cultivationAreaM2: 1800,
        damageAreaM2: 540,
        symptoms: "과피 상처 · 낙과",
        reviewLabel: "자료 확인",
        reviewTone: "neutral",
        assignmentLabel: "조사 대기",
        status: "SUBMITTED",
        virtual: false,
        photoDamageStatus: "SUSPECTED",
        farmerName: "양○○",
        estimatedMinutes: 40,
      },
    ];
  }

  return submitted.map((r, idx) => {
    const isVirtual = r.farmerId.startsWith(VIRTUAL_FARMER_PREFIX);
    const hasPending = pendingSupplementReportIds.includes(r.id);
    let reviewLabel: OfficialCaseRow["reviewLabel"] = "자료 확인";
    let reviewTone: OfficialCaseRow["reviewTone"] = "neutral";
    if (r.status === "CONFIRMED" || r.status === "INSPECTED") {
      reviewLabel = "검토 완료";
      reviewTone = "green";
    } else if (!isVirtual || hasPending || idx === 0) {
      reviewLabel = "접수 확인";
      reviewTone = "amber";
    } else if (idx % 3 === 1) {
      reviewLabel = "검토 완료";
      reviewTone = "green";
    }

    const assignmentLabel =
      r.status === "CONFIRMED"
        ? "전산 확정"
        : r.status === "INSPECTED"
          ? "현장조사 완료"
          : r.status === "IN_PROGRESS"
            ? "현장조사 중"
            : r.status === "ASSIGNED"
              ? "배정 완료"
              : "조사 대기";

    const region = r.region ?? "남원읍";
    const cropType = r.cropType ?? "노지감귤";
    const photoInfo = photoDamageByReport[r.id];

    return {
      reportNumber: r.reportNumber ?? `JEJU-${r.id}`,
      region,
      cropType,
      regionCrop: `${region} · ${cropType}`,
      location: r.location ?? `서귀포시 ${region}`,
      village: villageOf(r.location),
      reportedDate: formatShortDate(r.reportedAt ?? r.createdAt),
      estimatedArea: formatArea(r.initialDamageAreaM2),
      cultivationAreaM2: r.cultivationAreaM2,
      damageAreaM2: r.initialDamageAreaM2,
      symptoms: photoInfo?.symptoms || "우박 낙과 · 과피 상처",
      reviewLabel,
      reviewTone,
      assignmentLabel,
      status: r.status,
      liveId: r.id,
      virtual: isVirtual,
      photoDamageStatus: photoInfo?.status ?? (idx % 4 === 0 ? "OBSERVED" : idx % 4 === 1 ? "SUSPECTED" : "UNKNOWN"),
      farmerName: !isVirtual ? "홍길동" : FARMER_DEMO_NAMES[(idx + 1) % FARMER_DEMO_NAMES.length],
      estimatedMinutes: r.initialDamageAreaM2 != null && r.initialDamageAreaM2 >= 1500 ? 60 : 45,
    };
  });
}

/** 팀 하나가 하루에 맡는 예상 조사시간 상한(분). 이동시간은 넣지 않은 조사시간 합계다. */
export const TEAM_SURVEY_LIMIT_MINUTES = 360;

/** 조사시간 상한 때문에 어느 팀에도 넣지 못한 농가를 담는 자리. */
export const UNASSIGNED_TEAM_ID = 0;

export type TeamAssignmentEntry = {
  row: OfficialCaseRow;
  baseTeamId: number;
  assignedTeamId: number;
  reason: string;
  overridden: boolean;
};

export function teamMinutes(entries: TeamAssignmentEntry[]) {
  return entries.reduce((sum, e) => sum + e.row.estimatedMinutes, 0);
}

/**
 * 실시간 신고 목록과 백엔드 배치안(있을 경우) + 담당자 수정 오버라이드를 결합해
 * 팀별 배정 농가 목록을 만든다. 팀마다 예상 조사시간 합계가
 * TEAM_SURVEY_LIMIT_MINUTES를 넘지 않게 채우고, 어디에도 들어가지 않는 농가는
 * UNASSIGNED_TEAM_ID 목록에 둔다.
 */
export function assignCasesToTeams(
  cases: OfficialCaseRow[],
  teams: TeamSlotMeta[],
  allocation: Allocation | null,
  overrides: AllocationOverrideMap,
): Map<number, TeamAssignmentEntry[]> {
  const map = new Map<number, TeamAssignmentEntry[]>();
  for (const t of teams) map.set(t.id, []);
  map.set(UNASSIGNED_TEAM_ID, []);
  if (teams.length === 0) return map;

  const allocByReport = new Map<number, number>();
  if (allocation) {
    for (const visit of allocation.assignments) {
      allocByReport.set(visit.reportId, visit.teamId);
    }
  }

  const load = new Map<number, number>(teams.map((t) => [t.id, 0]));
  const fits = (teamId: number, minutes: number) =>
    (load.get(teamId) ?? 0) + minutes <= TEAM_SURVEY_LIMIT_MINUTES;
  const place = (entry: TeamAssignmentEntry) => {
    map.get(entry.assignedTeamId)?.push(entry);
    if (entry.assignedTeamId !== UNASSIGNED_TEAM_ID) {
      load.set(entry.assignedTeamId, (load.get(entry.assignedTeamId) ?? 0) + entry.row.estimatedMinutes);
    }
  };
  const regionTeams = (region: string) => {
    const matching = teams.filter((t) => t.region === region || t.permittedRegions.includes(region));
    return matching.length > 0 ? matching : teams;
  };

  // 기본 팀: 백엔드 배치안이 있으면 그 팀, 없으면 권역 안에서 차례로 돌린다.
  const regionCounters: Record<string, number> = {};
  const withBase = cases.map((row) => {
    let baseTeamId = row.liveId != null ? allocByReport.get(row.liveId) : undefined;
    if (baseTeamId == null || !map.has(baseTeamId) || baseTeamId === UNASSIGNED_TEAM_ID) {
      const pool = regionTeams(row.region);
      const idx = regionCounters[row.region] ?? 0;
      regionCounters[row.region] = idx + 1;
      baseTeamId = pool[idx % pool.length].id;
    }
    return { row, baseTeamId };
  });

  // 담당자가 직접 옮긴 농가를 먼저 넣는다. 화면에서 상한을 넘는 변경은 막는다.
  const rest: typeof withBase = [];
  for (const item of withBase) {
    const override = overrides[item.row.reportNumber];
    if (override && map.has(override.toTeamId) && override.toTeamId !== UNASSIGNED_TEAM_ID) {
      place({
        ...item,
        assignedTeamId: override.toTeamId,
        reason: override.reason,
        overridden: override.toTeamId !== item.baseTeamId,
      });
    } else {
      rest.push(item);
    }
  }

  for (const { row, baseTeamId } of rest) {
    const minutes = row.estimatedMinutes;
    const done = row.status === "INSPECTED" || row.status === "CONFIRMED";
    let assignedTeamId = baseTeamId;
    let reason = done ? "현장조사 완료 · 권역 담당 배치" : `${row.region} 리(마을) 밀집 구역 균등 배치`;

    if (!fits(baseTeamId, minutes)) {
      const byLoad = (a: TeamSlotMeta, b: TeamSlotMeta) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0);
      const sameRegion = regionTeams(row.region).filter((t) => fits(t.id, minutes)).toSorted(byLoad)[0];
      const anyTeam = teams.filter((t) => fits(t.id, minutes)).toSorted(byLoad)[0];
      if (sameRegion) {
        assignedTeamId = sameRegion.id;
        reason = `기본 팀 조사시간 ${TEAM_SURVEY_LIMIT_MINUTES}분 초과 · 같은 권역 팀으로 조정`;
      } else if (anyTeam) {
        assignedTeamId = anyTeam.id;
        reason = `권역 팀 조사시간 ${TEAM_SURVEY_LIMIT_MINUTES}분 초과 · 다른 권역 팀 지원`;
      } else {
        assignedTeamId = UNASSIGNED_TEAM_ID;
        reason = `모든 팀이 조사시간 ${TEAM_SURVEY_LIMIT_MINUTES}분을 채워 미배정`;
      }
    }

    place({ row, baseTeamId, assignedTeamId, reason, overridden: false });
  }

  return map;
}

export function buildDefaultLedgerForm(
  activeCase: OfficialCaseRow,
  activeDetail: ReportDetail | null,
  activeFruitCounts: FruitCountRecord[],
  activeDocuments: InspectionDocument[],
  disasterTitle: string,
): LedgerFormState {
  const latestDoc = activeDocuments[activeDocuments.length - 1];
  const cultArea = activeDetail?.report.cultivationAreaM2 ?? activeCase.cultivationAreaM2 ?? 4950;
  const totalCultArea = cultArea >= 4000 ? cultArea : 4950;

  // 실측 표본 데이터 기반 피해율 계산 (없으면 표준 시연값 44.7% · 2,211㎡)
  const confirmedCounts = activeFruitCounts.filter((c) => c.confirmed != null);
  let convertedM2 = latestDoc?.content.inspection?.inspectedDamageAreaM2 ?? 2211;
  if (confirmedCounts.length > 0) {
    const avgFallenRate =
      confirmedCounts.reduce((acc, c) => {
        const f = c.confirmed?.fallenCount ?? 0;
        const a = c.confirmed?.attachedCount ?? 0;
        return acc + (f + a > 0 ? f / (f + a) : 0);
      }, 0) / confirmedCounts.length;
    const concurrentRate = Math.min(1, avgFallenRate + (1 - avgFallenRate) * 0.25);
    convertedM2 = Math.round(totalCultArea * concurrentRate);
  }

  return {
    disasterNamePeriod: `2026.12.06 ${disasterTitle.replace(/^2026년\s*12월\s*/, "서귀포시 ")}`,
    inspectionDate: "2026. 12. 13.",
    farmerName: activeCase.farmerName,
    residentIdMasked: "750101-1******",
    address: activeCase.location.includes("가상")
      ? "서귀포시 남원읍 남원리 123-4"
      : activeCase.location,
    familySummary: "계 3명 (남 2 · 여 1)",
    studentSummary: "계 0명 (해당 없음)",
    officerSignatures: "읍·면·동장 김○○ · 공무원 이○○",
    cultivationAreaM2: totalCultArea,
    convertedDamageM2: convertedM2,
    ownershipSummary: `소유 ${totalCultArea.toLocaleString("ko-KR")}㎡ · 임차 0㎡`,
    policyLoanSummary: "계 15,000 천원 (농축산경영자금)",
    livestockStatus: "해당 없음 (감귤 과수 농가)",
    livestockAmount: "0 마리 / 0 천원",
    facilitySummary: "비닐하우스 · 남원리 125-1",
    facilityInstalled: "1,650 ㎡ / 2019년",
    facilityDamage: "650㎡ (39%) · 1,240만원",
    uploadedPdfName: null,
  };
}

export type SharedCaseContext = {
  activeCase: OfficialCaseRow;
  activeDetail: ReportDetail | null;
  activePlan: InspectionPlan | null;
  activeFruitCounts: FruitCountRecord[];
  activeDocuments: InspectionDocument[];
  allCases: OfficialCaseRow[];
  teamSlots: TeamSlotMeta[];
  disasterTitle: string;
};

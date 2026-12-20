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
  reviewLabel: "보완 검토" | "검토 완료" | "접수 완료";
  reviewTone: "amber" | "green" | "neutral";
  assignmentLabel: string;
  status: Report["status"];
  liveId: number;
  disasterEventId: number;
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
  cultivationAreaM2: number | null;
  convertedDamageM2: number | null;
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

  // 팀 데이터가 없으면 팀을 지어내지 않고 빈 목록을 돌려준다.
  // 백엔드에 등록된 팀을 모두 쓴다. 일부만 쓰면 권역을 맡을 팀이 모자라 미배정이 생긴다.
  const source = teams
    .toSorted(
      (a, b) =>
        regionRank(a.permittedRegions[0]) - regionRank(b.permittedRegions[0]) || a.id - b.id,
    );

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

  return submitted.map((r) => {
    const isVirtual = r.farmerId.startsWith(VIRTUAL_FARMER_PREFIX);
    const hasPending = pendingSupplementReportIds.includes(r.id);
    // 검토 상태는 실제 데이터로만 정한다: 보완 자료 대기, 현장조사 이후, 그 밖의 접수.
    let reviewLabel: OfficialCaseRow["reviewLabel"] = "접수 완료";
    let reviewTone: OfficialCaseRow["reviewTone"] = "neutral";
    if (hasPending) {
      reviewLabel = "보완 검토";
      reviewTone = "amber";
    } else if (r.status === "CONFIRMED" || r.status === "INSPECTED") {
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
    const cropType = r.cropType ?? "작물 미입력";
    const photoInfo = photoDamageByReport[r.id];

    return {
      reportNumber: r.reportNumber ?? `JEJU-${r.id}`,
      disasterEventId: r.disasterEventId,
      region,
      cropType,
      regionCrop: `${region} · ${cropType}`,
      location: r.location ?? `서귀포시 ${region}`,
      village: villageOf(r.location),
      reportedDate: formatShortDate(r.reportedAt ?? r.createdAt),
      estimatedArea: formatArea(r.initialDamageAreaM2),
      cultivationAreaM2: r.cultivationAreaM2,
      damageAreaM2: r.initialDamageAreaM2,
      symptoms: photoInfo?.symptoms || "미확인",
      reviewLabel,
      reviewTone,
      assignmentLabel,
      status: r.status,
      liveId: r.id,
      virtual: isVirtual,
      photoDamageStatus: photoInfo?.status ?? "UNKNOWN",
      // 신고 데이터에 신고인 이름이 없어 이름을 지어내지 않는다.
      farmerName: isVirtual ? `가상 농가 ${r.farmerId.slice(VIRTUAL_FARMER_PREFIX.length)}` : "신고인 미확인",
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
  const cultArea = activeDetail?.report.cultivationAreaM2 ?? activeCase.cultivationAreaM2 ?? null;

  // 현장 확인 피해면적: 조사대장 문서 값, 없으면 확정된 표본 카운트로 계산한다. 둘 다 없으면 미확인.
  const confirmedCounts = activeFruitCounts.filter((c) => c.confirmed != null);
  let convertedM2: number | null = latestDoc?.content.inspection?.inspectedDamageAreaM2 ?? null;
  if (convertedM2 == null && confirmedCounts.length > 0 && cultArea != null) {
    const avgFallenRate =
      confirmedCounts.reduce((acc, c) => {
        const f = c.confirmed?.fallenCount ?? 0;
        const a = c.confirmed?.attachedCount ?? 0;
        return acc + (f + a > 0 ? f / (f + a) : 0);
      }, 0) / confirmedCounts.length;
    convertedM2 = Math.round(cultArea * avgFallenRate);
  }

  // 확인되지 않은 항목은 빈칸으로 두고 담당자가 채운다.
  return {
    disasterNamePeriod: disasterTitle,
    inspectionDate: "",
    farmerName: activeCase.farmerName,
    residentIdMasked: "",
    address: activeCase.location,
    familySummary: "",
    studentSummary: "",
    officerSignatures: "",
    cultivationAreaM2: cultArea,
    convertedDamageM2: convertedM2,
    ownershipSummary: "",
    policyLoanSummary: "",
    livestockStatus: "",
    livestockAmount: "",
    facilitySummary: "",
    facilityInstalled: "",
    facilityDamage: "",
    uploadedPdfName: null,
  };
}

/** 면적 숫자를 표시한다. 값이 없으면 0이 아니라 미확인으로 보여준다. */
export function formatLedgerM2(value: number | null) {
  return value == null ? "미확인" : value.toLocaleString("ko-KR");
}

/** 농가 피해율(%) 문자열. 면적 중 하나라도 없으면 미확인. */
export function ledgerDamageRate(form: Pick<LedgerFormState, "cultivationAreaM2" | "convertedDamageM2">) {
  const { cultivationAreaM2: a, convertedDamageM2: b } = form;
  return a != null && b != null && a > 0 ? ((b / a) * 100).toFixed(1) : "미확인";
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

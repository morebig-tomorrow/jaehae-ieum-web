/**
 * 「자연재난 구호 및 복구 비용 부담기준 등에 관한 규정」 [별지 제1호서식] <개정 2025. 11. 27.>
 * 자연재난 피해신고서 구조화 데이터 모델.
 * - 온보딩·농지대장·AI 사진 분석으로 채울 수 있는 항목은 자동 입력하고,
 *   회색 음영 칸(확정 피해물량·피해 구분·피해 원인)은 담당 공무원 현지 확인 영역으로 비워 둔다.
 */

export type HousingType =
  | "OWNER_RESIDENT"
  | "OWNER_NONRESIDENT"
  | "TENANT"
  | "PUBLIC_RENTAL";

export type MobileCarrier = "SKT" | "KT" | "LGU+" | "OTHER";

export type LegalReporterRelation =
  | "SELF"
  | "FAMILY"
  | "VILLAGE_HEAD"
  | "NEIGHBOR";

export interface OfficialDisasterReportSupplement {
  /** 1. 피해자 정보 보완 항목 */
  housingType: HousingType | "";
  familyCount: string;
  highSchoolCount: string;
  mobileCarrier: MobileCarrier | "";
  /** 2. 피해 내용 간접지원 항목 */
  loanRequested: boolean;
  publicLandUsed: boolean;
  /** 3. 간접 지원 (7개 항목) */
  cityGasUsed: boolean;
  ownsVehicle: boolean;
  publicHousingRequested: boolean;
  crisisFamilySupportRequested: boolean;
  healthInsuranceArrears: boolean;
  fineDeferralRequested: boolean;
  disasterLossDeductionRequested: boolean;
  /** 4. 확인 사항 (3개 항목 + 보험 가입 의사 + 신고인 관계) */
  sameHouseholdReported: boolean;
  sameHouseholdDetail: string;
  otherRegionReported: boolean;
  otherRegionDetail: string;
  stormInsuranceEnrolled: boolean;
  stormInsuranceIntent: boolean;
  reporterRelation: LegalReporterRelation;
  reporterName: string;
  /** 제3쪽 법정 동의서 */
  agreedPublicData: boolean;
  agreedPersonalInfo: boolean;
  agreedThirdPartyIndirect: boolean;
  agreedThirdPartyRelief: boolean;
  agreedThirdPartyNotify: boolean;
  submittedAt?: string;
}

export const HOUSING_TYPE_OPTIONS: readonly { value: HousingType; label: string }[] = [
  { value: "OWNER_RESIDENT", label: "소유자(실거주)" },
  { value: "OWNER_NONRESIDENT", label: "소유자(미거주)" },
  { value: "TENANT", label: "세입자" },
  { value: "PUBLIC_RENTAL", label: "공공임대 세입자" },
];

export const MOBILE_CARRIER_OPTIONS: readonly { value: MobileCarrier; label: string }[] = [
  { value: "SKT", label: "SKT" },
  { value: "KT", label: "KT" },
  { value: "LGU+", label: "LGU+" },
  { value: "OTHER", label: "알뜰폰·기타" },
];

export const REPORTER_RELATION_OPTIONS: readonly {
  value: LegalReporterRelation;
  label: string;
}[] = [
  { value: "SELF", label: "본인" },
  { value: "FAMILY", label: "가족" },
  { value: "VILLAGE_HEAD", label: "이장·통장" },
  { value: "NEIGHBOR", label: "이웃" },
];

export const INDIRECT_SUPPORT_ITEMS: readonly {
  key: keyof Pick<
    OfficialDisasterReportSupplement,
    | "cityGasUsed"
    | "ownsVehicle"
    | "publicHousingRequested"
    | "crisisFamilySupportRequested"
    | "healthInsuranceArrears"
    | "fineDeferralRequested"
    | "disasterLossDeductionRequested"
  >;
  label: string;
  hint?: string;
}[] = [
  { key: "cityGasUsed", label: "도시가스 사용 여부" },
  { key: "ownsVehicle", label: "자동차 소유 여부" },
  {
    key: "publicHousingRequested",
    label: "공공주택 임대 신청 희망",
    hint: "재난구호법상 긴급 주거지원 대상",
  },
  {
    key: "crisisFamilySupportRequested",
    label: "위기가족 긴급지원 희망",
    hint: "가족돌봄·심리·정서 지원 등",
  },
  { key: "healthInsuranceArrears", label: "건강보험료 체납 여부" },
  {
    key: "fineDeferralRequested",
    label: "과태료 징수 유예 희망",
    hint: "현재 부과된 과태료가 있는 경우",
  },
  {
    key: "disasterLossDeductionRequested",
    label: "재해손실 공제 신청 희망",
    hint: "자연재난으로 상속재산이 훼손된 경우",
  },
];

export function createDefaultSupplement(
  reporterName: string,
  agreedFromOnboarding = true,
): OfficialDisasterReportSupplement {
  return {
    housingType: "OWNER_RESIDENT",
    familyCount: "",
    highSchoolCount: "",
    mobileCarrier: "",
    loanRequested: false,
    publicLandUsed: false,
    cityGasUsed: false,
    ownsVehicle: false,
    publicHousingRequested: false,
    crisisFamilySupportRequested: false,
    healthInsuranceArrears: false,
    fineDeferralRequested: false,
    disasterLossDeductionRequested: false,
    sameHouseholdReported: false,
    sameHouseholdDetail: "",
    otherRegionReported: false,
    otherRegionDetail: "",
    stormInsuranceEnrolled: false,
    stormInsuranceIntent: false,
    reporterRelation: "SELF",
    reporterName,
    agreedPublicData: agreedFromOnboarding,
    agreedPersonalInfo: agreedFromOnboarding,
    agreedThirdPartyIndirect: true,
    agreedThirdPartyRelief: true,
    agreedThirdPartyNotify: true,
  };
}

export function housingTypeLabel(value: HousingType | ""): string {
  return HOUSING_TYPE_OPTIONS.find((item) => item.value === value)?.label ?? "미선택";
}

export function reporterRelationLabel(value: LegalReporterRelation): string {
  return REPORTER_RELATION_OPTIONS.find((item) => item.value === value)?.label ?? "본인";
}

export function parseOfficialSupplement(
  raw: string | undefined,
): OfficialDisasterReportSupplement | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<OfficialDisasterReportSupplement>;
    if (!parsed || typeof parsed !== "object") return null;
    const base = createDefaultSupplement(
      typeof parsed.reporterName === "string" ? parsed.reporterName : "",
    );
    return { ...base, ...parsed };
  } catch {
    return null;
  }
}

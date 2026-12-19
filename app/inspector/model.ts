/**
 * 현장조사 화면의 입력 상태와 피해율 계산.
 * 계산 기준은 현장조사 시안(Figma 91:87)의 09-1 화면을 따른다.
 */

import type { InspectionChecklistResult, InspectionInput, Report } from "../lib/types";

export type Step =
  | "home"
  | "visit"
  | "evidence"
  | "farmland"
  | "mismatch"
  | "symptoms"
  | "zones"
  | "items"
  | "sample"
  | "rate"
  | "support"
  | "photos"
  | "review"
  | "ledger"
  | "preview"
  | "submitted"
  | "results"
  | "drafts";

export type Mark = "있음" | "없음" | "확인 어려움";

/** 적격 확인: 정상 / 문제 있음 / 아직 확인 안 함 */
export type Eligibility = "ok" | "issue" | null;

/** 지금 열어 둔 방문의 표시용 정보 */
export type Case = {
  report: Report;
  name: string;
  region: string;
  crop: string;
  location: string;
  number: string;
  disaster: string;
  parcels: Parcel[];
};

export type Photo = { revision: string; url: string; file?: File; evidenceId?: number };

export type Angle = "front" | "back" | "ground";
export const ANGLES: { key: Angle; short: string; label: string; hint: string }[] = [
  { key: "front", short: "앞면 · 착과", label: "앞면 · 착과 확인", hint: "정면 나무 전체" },
  { key: "back", short: "뒷면 · 착과", label: "뒷면 · 착과 확인", hint: "반대편 나무 전체" },
  { key: "ground", short: "바닥 · 낙과", label: "바닥 · 낙과 확인", hint: "나무 아래 바닥" },
];

export const LEAF_SIDES = ["동쪽", "서쪽", "남쪽", "북쪽"] as const;

export type Zone = {
  fallen: string;
  attached: string;
  leaf: [string, string, string, string];
  photos: Partial<Record<Angle | "leaf", Photo>>;
  /** 지금 사진 세 장으로 만든 과실 카운트 기록. 사진을 바꾸면 지운다. */
  countId?: number;
  countState: "none" | "ai" | "retake" | "failed";
  note?: string;
  saved: boolean;
};

export type Ledger = {
  surveyDate: string;
  farmerName: string;
  address: string;
  family: string;
  students: string;
  officials: string;
  tenure: string;
  loan: string;
  livestock: string;
  facility: string;
  consentAdmin: boolean;
  consentPrivacy: boolean;
  signature: boolean;
};

export type Survey = {
  landCheck: InspectionChecklistResult["value"];
  mismatchStatus: string;
  mismatchMemo: string;
  symptoms: Partial<Record<SymptomId, Mark>>;
  eligibility: Partial<Record<EligibilityId, Eligibility>>;
  variety: { group: string; age: string; standardYield: string };
  zones: Zone[];
  /** 표본조사를 하지 않는 필지의 피해율(%)과, 면적을 모르는 필지의 면적(㎡) */
  rates: Record<number, string>;
  areas: Record<number, string>;
  extras: Photo[];
  ledger: Ledger;
  inspectorName: string;
};

export type SymptomId = "damage" | "fruit" | "leaf" | "branch" | "facility";
export type EligibilityId = "timing" | "cause" | "excluded" | "insurance" | "registry";

export const ELIGIBILITY: { id: EligibilityId; label: string; ok: string; issue: string }[] = [
  { id: "timing", label: "기상특보 · 피해 시점 일치", ok: "일치 확인", issue: "불일치" },
  { id: "cause", label: "병해충·관리소홀 등 자연재해 외 원인", ok: "해당 없음", issue: "해당 있음" },
  { id: "excluded", label: "2년↑ 휴경·불법시설·무허가 과원 여부", ok: "해당 없음", issue: "제외 대상" },
  { id: "insurance", label: "농작물재해보험 가입·중복 수령 여부", ok: "미가입 확인", issue: "가입 확인" },
  { id: "registry", label: "농업경영체 등록 · 소유/임차 일치", ok: "일치 확인", issue: "불일치" },
];

export function symptomItems(parcelList: Parcel[], usesFruitSampling: boolean): { id: SymptomId; label: string }[] {
  if (!usesFruitSampling) return [{ id: "damage", label: "신고한 피해 증상 확인" }];
  const facility = parcelList[1];
  return [
    { id: "fruit", label: "과실 타박 · 낙과 발생 (10% 초과 시 산정)" },
    { id: "leaf", label: "잎 찢어짐(파엽) · 낙엽 (20% 초과 적용)" },
    { id: "branch", label: "가지 껍질 손상 · 꺾임 여부 (주지·부주지)" },
    { id: "facility", label: facility ? `시설 피복 파손 여부 (필지 2 · ${facility.name})` : "하우스 비닐 피복 파손 여부" },
  ];
}

export function emptyZone(): Zone {
  return { fallen: "", attached: "", leaf: ["", "", "", ""], photos: {}, countState: "none", saved: false };
}

export function emptySurvey(report: Report | null, today: string): Survey {
  return {
    landCheck: null,
    mismatchStatus: "확인 어려움",
    mismatchMemo: "",
    symptoms: {},
    eligibility: {},
    variety: { group: "", age: "", standardYield: "" },
    zones: Array.from({ length: 5 }, emptyZone),
    rates: {},
    areas: {},
    extras: [],
    ledger: {
      surveyDate: today,
      farmerName: "",
      address: report?.location ?? "",
      family: "",
      students: "",
      officials: "",
      tenure: "",
      loan: "",
      livestock: "",
      facility: "",
      consentAdmin: false,
      consentPrivacy: false,
      signature: false,
    },
    inspectorName: "",
  };
}

/** 첫 필지가 감귤류인 경우 표본 실측을 적용한다. */
export function isCitrusCrop(name: string | null | undefined) {
  return /감귤|만감류|온주밀감|한라봉|천혜향|레드향|황금향|카라향/.test(name ?? "");
}

/** 신고서의 피해 항목을 필지로 본다. 항목이 없으면 신고 전체가 한 필지다. */
export type Parcel = { itemNo: number; name: string; areaM2: number | null; reportedM2: number | null };

export function parcels(report: Report | null): Parcel[] {
  if (!report) return [];
  const items = report.damageItems ?? [];
  if (!items.length) {
    return [{ itemNo: 0, name: report.cropType ?? "작물 미확인", areaM2: report.cultivationAreaM2, reportedM2: report.initialDamageAreaM2 }];
  }
  return items.map((item) => ({
    itemNo: item.itemNo,
    name: item.facilityName,
    areaM2: item.totalAreaM2 ?? (items.length === 1 ? report.cultivationAreaM2 : null),
    reportedM2: item.reportedQuantity?.unit === "㎡" ? item.reportedQuantity.value : null,
  }));
}

/** 빈 칸과 범위를 벗어난 값은 null */
export function toNumber(value: string | undefined, max = Number.MAX_SAFE_INTEGER): number | null {
  if (value == null || value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= max ? number : null;
}

function average(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value != null);
  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
}

export function zoneFallenRate(zone: Zone): number | null {
  const fallen = toNumber(zone.fallen);
  const attached = toNumber(zone.attached);
  if (fallen == null || attached == null || fallen + attached === 0) return null;
  return fallen / (fallen + attached);
}

export function zoneLeafRate(zone: Zone): number | null {
  const sides = zone.leaf.map((value) => toNumber(value, 100));
  return sides.every((value) => value != null) ? average(sides)! / 100 : null;
}

export type ParcelResult = Parcel & { area: number | null; rate: number | null; convertedM2: number | null };

export function summarize(survey: Survey, parcelList: Parcel[], usesFruitSampling: boolean) {
  const fallenRate = usesFruitSampling ? average(survey.zones.map(zoneFallenRate)) : null;
  const leafRate = usesFruitSampling ? average(survey.zones.map(zoneLeafRate)) : null;
  // 낙과는 10%, 낙엽·파엽은 20%를 넘을 때만 반영한다.
  const fallenApplied = fallenRate != null && fallenRate > 0.1 ? fallenRate : 0;
  const leafApplied = leafRate != null && leafRate > 0.2 ? leafRate : 0;
  const combined = fallenApplied + (1 - fallenApplied) * leafApplied;
  // 0.475가 47.4999…로 계산돼도 48%가 되도록 소수 둘째 자리에서 한 번 정리한다.
  const sampleRate = fallenRate == null || leafRate == null ? null : Math.round(Math.round(combined * 10000) / 100);

  const results: ParcelResult[] = parcelList.map((parcel, index) => {
    const area = parcel.areaM2 ?? toNumber(survey.areas[parcel.itemNo]);
    const rate = usesFruitSampling && index === 0 ? sampleRate : toNumber(survey.rates[parcel.itemNo], 100);
    return { ...parcel, area, rate, convertedM2: area != null && rate != null ? Math.round((area * rate) / 100) : null };
  });
  const complete = results.length > 0 && results.every((parcel) => parcel.convertedM2 != null);
  const totalAreaM2 = complete ? results.reduce((sum, parcel) => sum + parcel.area!, 0) : null;
  const convertedM2 = complete ? results.reduce((sum, parcel) => sum + parcel.convertedM2!, 0) : null;
  const farmRate = totalAreaM2 && convertedM2 != null ? Math.round((convertedM2 / totalAreaM2) * 1000) / 10 : null;
  return { usesFruitSampling, fallenRate, leafRate, sampleRate, parcels: results, totalAreaM2, convertedM2, farmRate };
}

export type Summary = ReturnType<typeof summarize>;

export function percent(rate: number | null, digits = 1) {
  return rate == null ? "미확인" : `${(rate * 100).toFixed(digits)}%`;
}

export function allPhotos(survey: Survey, usesFruitSampling: boolean): { sample: Photo[]; extra: Photo[] } {
  return {
    sample: usesFruitSampling ? survey.zones.flatMap((zone) => Object.values(zone.photos).filter((photo): photo is Photo => Boolean(photo))) : [],
    extra: survey.extras,
  };
}

const MARK_VALUE: Record<Mark, InspectionChecklistResult["value"]> = {
  있음: "CONFIRMED",
  없음: "NOT_CONFIRMED",
  "확인 어려움": "UNABLE_TO_CONFIRM",
};

/**
 * 백엔드 조사 결과 요청을 만든다.
 * 조사대장의 성명·가족·서명·융자는 저장할 필드가 없고 문서 생성 AI에도 전달되므로 넣지 않는다.
 */
export function buildInspection(survey: Survey, parcelList: Parcel[], inspectorName: string, usesFruitSampling: boolean): InspectionInput {
  const summary = summarize(survey, parcelList, usesFruitSampling);
  const sampleIds = allPhotos(survey, usesFruitSampling).sample.map(({ evidenceId }) => evidenceId!).filter(Boolean);
  const rows: InspectionChecklistResult[] = [
    { itemId: "C-01", label: "농지와 작물 일치", value: survey.landCheck, memo: survey.mismatchMemo || undefined },
  ];

  for (const { id, label } of symptomItems(parcelList, usesFruitSampling)) {
    const mark = survey.symptoms[id];
    rows.push({ itemId: `S-${id}`, label, value: mark ? MARK_VALUE[mark] : null });
  }
  for (const { id, label, ok, issue } of ELIGIBILITY) {
    const state = survey.eligibility[id];
    rows.push({
      itemId: `E-${id}`,
      label,
      value: state === "ok" ? "CONFIRMED" : state === "issue" ? "MISMATCH" : null,
      memo: state === "ok" ? ok : state === "issue" ? issue : undefined,
    });
  }

  const { group, age, standardYield } = survey.variety;
  if (usesFruitSampling && (group || age || standardYield)) {
    rows.push({
      itemId: "V-01",
      label: "감귤 품종·수령·표준수확량",
      value: "CONFIRMED",
      memo: [group, age, standardYield].map((value) => value || "미확인").join(" · "),
    });
  }

  (usesFruitSampling ? survey.zones : []).forEach((zone, index) => {
    const no = index + 1;
    const fallen = toNumber(zone.fallen);
    const attached = toNumber(zone.attached);
    // 과실 카운트 기록이 있는 구역은 백엔드가 확정값을 조사대장에 싣는다.
    if (zone.countId == null && fallen != null && attached != null) {
      rows.push(
        { itemId: `Z-${no}-FALLEN`, label: `${no}구역 낙과 수`, value: "CONFIRMED", measuredValue: fallen, measuredUnit: "개" },
        { itemId: `Z-${no}-ATTACHED`, label: `${no}구역 착과 수`, value: "CONFIRMED", measuredValue: attached, measuredUnit: "개" },
      );
    }
    const leaf = zoneLeafRate(zone);
    if (leaf != null) {
      rows.push({
        itemId: `Z-${no}-LEAF`,
        label: `${no}구역 낙엽·파엽율`,
        value: "CONFIRMED",
        measuredValue: Math.round(leaf * 1000) / 10,
        measuredUnit: "%",
        memo: `${LEAF_SIDES.map((side, i) => `${side} ${zone.leaf[i]}%`).join(" · ")} (조사자 직접 입력)`,
      });
    }
  });

  for (const parcel of summary.parcels) {
    rows.push({
      itemId: `R-${parcel.itemNo}`,
      label: `${parcel.name} 필지 피해율`,
      value: parcel.rate == null ? null : "CONFIRMED",
      measuredValue: parcel.rate,
      measuredUnit: "%",
      damageItemNo: parcel.itemNo || undefined,
    });
  }
  rows.push({ itemId: "R-FARM", label: "농가 단위 피해율", value: summary.farmRate == null ? null : "CONFIRMED", measuredValue: summary.farmRate, measuredUnit: "%" });

  const { consentAdmin, consentPrivacy, signature } = survey.ledger;
  rows.push({
    itemId: "L-CONSENT",
    label: "필수 동의서·농가 연명 서명",
    value: consentAdmin && consentPrivacy && signature ? "CONFIRMED" : null,
  });

  const timing = survey.eligibility.timing;
  return {
    inspectorName,
    checklistResults: rows,
    inspectedDamageAreaM2: summary.convertedM2,
    relevanceNote: timing === "ok" ? "기상특보·피해 시점 일치 확인" : timing === "issue" ? "기상특보·피해 시점 불일치" : "추가 확인 필요",
    itemResults: summary.parcels
      .filter((parcel) => parcel.itemNo > 0)
      .map((parcel) => ({
        damageItemNo: parcel.itemNo,
        inspectedQuantity: parcel.convertedM2 == null ? null : { value: parcel.convertedM2, unit: "㎡" },
        evidenceIds: parcel.itemNo === parcelList[0]?.itemNo ? sampleIds : [],
      })),
  };
}

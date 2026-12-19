"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError, api } from "./lib/api";
import { DEMO_FARMER_ID } from "./lib/demo";
import { getFarmlandDirectory } from "./lib/farmland";
import { toKstIso } from "./lib/format";
import type { Allocation, Farmland, FormState } from "./lib/types";

/**
 * 농민 화면의 Server Action. 로그인이 없는 MVP라 권한 검사는 없다(백엔드 미결 사항 8번).
 * 실패는 throw하지 않고 폼 상태로 돌려준다. 성공하면 화면 전체를 다시 그린다.
 */

const PHOTO_SLOTS = 3;
const DAMAGE_ITEM_NUMBERS = Array.from({ length: 10 }, (_, index) => index + 1);

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

/** 빈 값은 0이 아니라 미입력(undefined)으로 보낸다. */
function area(formData: FormData, name: string) {
  const value = text(formData, name);
  return value === undefined ? undefined : Number(value);
}

function quantity(formData: FormData, prefix: string, itemNo: number) {
  const value = area(formData, `${prefix}Value${itemNo}`) ?? null;
  const unit = text(formData, `${prefix}Unit${itemNo}`) ?? null;
  return value == null && unit == null ? null : { value, unit };
}

function damageItems(formData: FormData) {
  if (!formData.has("damageItemsPresent")) return undefined;
  return DAMAGE_ITEM_NUMBERS.flatMap((itemNo) => {
    const facilityName = text(formData, `facilityName${itemNo}`);
    return facilityName ? [{
      itemNo,
      facilityName,
      totalAreaM2: area(formData, `totalArea${itemNo}`) ?? null,
      reportedQuantity: quantity(formData, "reported", itemNo),
    }] : [];
  });
}

function itemEstimates(formData: FormData) {
  return DAMAGE_ITEM_NUMBERS.flatMap((itemNo) => {
    const reportedQuantity = quantity(formData, "estimate", itemNo);
    return reportedQuantity?.value != null ? [{ itemNo, reportedQuantity }] : [];
  });
}

function symptoms(formData: FormData) {
  const checked = formData.getAll("symptoms").filter((v): v is string => typeof v === "string");
  const other = (text(formData, "otherSymptoms") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...checked, ...other];
}

/** 폼의 사진 칸을 순서대로 백엔드에 올리고 사진 ID를 돌려준다. */
async function uploadPhotos(formData: FormData, key: string) {
  const ids: number[] = [];
  for (let i = 0; i < PHOTO_SLOTS; i++) {
    const file = formData.get(`photo${i}`);
    if (!(file instanceof File) || file.size === 0) continue;
    const damageItemNo = text(formData, `photoDamageItem${i}`);
    const revision = text(formData, `photoRevision${i}`);
    const suffix = revision && /^[0-9a-f]{32}$/i.test(revision) ? revision : damageItemNo ?? "unknown";
    const evidence = await api.uploadEvidence(
      file, text(formData, `photoSubject${i}`) ?? "", `${key}:photo:${i}:${suffix}`, damageItemNo,
    );
    ids.push(evidence.id);
  }
  return ids;
}

/** 다시 보여줄 입력값. 파일은 브라우저가 다시 채울 수 없어서 뺀다. */
function keep(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  formData.forEach((value, name) => {
    if (typeof value === "string" && !name.startsWith("$")) values[name] = value;
  });
  values.symptoms = formData.getAll("symptoms").join(",");
  return values;
}

function failure(error: unknown, formData?: FormData): FormState {
  const message = error instanceof ApiError ? error.message : "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
  return { error: message, values: formData ? keep(formData) : undefined };
}

/** AI 검토는 실패해도 신고를 막지 않는다. 결과(실패 포함)는 백엔드에 남는다. */
async function tryReview(reportId: number) {
  try {
    await api.reviewReport(reportId);
  } catch {
    // 신고 상세 화면이 마지막 검토 상태를 보여준다.
  }
}

function farmlandFields(parcel: Farmland) {
  return {
    location: parcel.address,
    region: parcel.region,
    cropType: parcel.cropType,
    cultivationAreaM2: parcel.cultivationAreaM2,
  };
}

export async function createReport(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = text(formData, "idempotencyKey") ?? crypto.randomUUID();
  let reportId: number;
  let hasPhotos: boolean;
  try {
    const hasPhotoInput = Array.from({ length: PHOTO_SLOTS }, (_, i) => formData.get(`photo${i}`))
      .some((value) => value instanceof File && value.size > 0);
    if (!hasPhotoInput) {
      return { error: "피해 사진을 한 장 이상 꼭 올려 주세요." };
    }

    const [clock, farmland] = await Promise.all([
      api.clock(),
      getFarmlandDirectory(DEMO_FARMER_ID).catch(() => null),
    ]);
    const parcel = farmland?.parcels.length === 1 ? farmland.parcels[0] : undefined;
    const evidenceIds = await uploadPhotos(formData, key);
    const detail = await api.createReport(
      {
        disasterEventId: Number(text(formData, "disasterEventId")),
        farmerId: DEMO_FARMER_ID,
        ...(parcel ? farmlandFields(parcel) : {}),
        observedAt: clock.now,
        evidenceIds,
      },
      key,
    );
    reportId = detail.report.id;
    hasPhotos = detail.initialObservation.evidences.length > 0;
  } catch (error) {
    return failure(error, formData);
  }
  if (hasPhotos) await tryReview(reportId);
  revalidatePath("/", "layout");
  redirect(`/reports/${reportId}?step=confirm`);
}

export async function applyDraftFarmland(
  reportId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const farmland = await getFarmlandDirectory(DEMO_FARMER_ID);
    const parcel = farmland.parcels.find((item) => item.id === text(formData, "parcelId"));
    if (!parcel) return { error: "신고할 등록 농지를 선택해 주세요." };
    const { report } = await api.report(reportId);
    if (report.farmerId !== DEMO_FARMER_ID || report.status !== "DRAFT") {
      return { error: "수정할 수 있는 신고 초안을 찾지 못했습니다." };
    }
    const updated = await api.updateReport(reportId, farmlandFields(parcel));
    if (updated.initialObservation.evidences.length > 0) await tryReview(reportId);
  } catch (error) {
    return failure(error, formData);
  }
  revalidatePath("/", "layout");
  return undefined;
}

export async function addEvidence(reportId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const key = text(formData, "idempotencyKey") ?? crypto.randomUUID();
  try {
    const evidenceIds = await uploadPhotos(formData, key);
    if (evidenceIds.length === 0) return { error: "올릴 사진을 골라 주세요." };
    await api.updateReport(reportId, { evidenceIds });
  } catch (error) {
    return failure(error);
  }
  await tryReview(reportId);
  revalidatePath("/", "layout");
  return undefined;
}

export async function reviewReport(reportId: number): Promise<FormState> {
  try {
    await api.reviewReport(reportId);
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/", "layout");
  return undefined;
}

/** 추가 촬영이 어려운 사유를 같은 신고에 저장하고 제출 확인으로 넘어간다 (Figma 88:463). */
export async function saveSupplementReason(
  reportId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const choice = text(formData, "reason");
  const reason = choice === "custom" ? text(formData, "customReason") : choice;
  if (!reason) return { error: "보완이 어려운 이유를 골라 주세요.", values: keep(formData) };
  try {
    await api.updateReport(reportId, { supplementUnavailableReason: reason });
  } catch (error) {
    return failure(error, formData);
  }
  revalidatePath("/", "layout");
  redirect(`/reports/${reportId}?step=confirm`);
}

export async function submitReport(reportId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  try {
    await api.submitReport(reportId, text(formData, "supplementUnavailableReason"));
  } catch (error) {
    return failure(error, formData);
  }
  revalidatePath("/", "layout");
  redirect(`/reports/${reportId}/receipt`);
}

export async function addObservation(reportId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const key = text(formData, "idempotencyKey") ?? crypto.randomUUID();
  let observationId: number;
  try {
    const evidenceIds = await uploadPhotos(formData, key);
    const observedAt = toKstIso(text(formData, "observedAt") ?? "");
    if (!observedAt) return { error: "피해를 본 날짜를 입력해 주세요.", values: keep(formData) };
    const observation = await api.addObservation(
      reportId,
      {
        observedAt,
        description: text(formData, "description"),
        symptoms: symptoms(formData),
        estimatedDamageAreaM2: area(formData, "estimatedDamageAreaM2"),
        itemEstimates: itemEstimates(formData),
        evidenceIds,
      },
      key,
    );
    observationId = observation.id;
  } catch (error) {
    return failure(error, formData);
  }
  // 이전 사진과의 비교도 신고를 막지 않는다. 실패하면 상세 화면에서 다시 요청할 수 있다.
  try {
    await api.analyzeObservation(observationId);
  } catch {
    // 결과는 타임라인에 FAILED로 남는다.
  }
  revalidatePath("/", "layout");
  redirect(`/reports/${reportId}/observations/${observationId}/saved`);
}

export async function analyzeObservation(observationId: number): Promise<FormState> {
  try {
    await api.analyzeObservation(observationId);
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/", "layout");
  return undefined;
}

export async function advanceClock(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    await api.advanceClock(Number(formData.get("days") ?? 1));
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/", "layout");
  return undefined;
}

export async function resetClock(): Promise<FormState> {
  try {
    await api.resetClock();
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/", "layout");
  return undefined;
}

export async function updateReport(reportId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  try {
    await api.updateReport(reportId, {
      location: text(formData, "location"),
      region: text(formData, "region"),
      cropType: text(formData, "cropType"),
      cultivationAreaM2: area(formData, "cultivationAreaM2"),
      initialDamageAreaM2: area(formData, "initialDamageAreaM2"),
      damageItems: damageItems(formData),
      observedAt: toKstIso(text(formData, "observedAt") ?? ""),
      description: text(formData, "description"),
      symptoms: symptoms(formData),
    });
  } catch (error) {
    return failure(error, formData);
  }
  await tryReview(reportId);
  revalidatePath("/", "layout");
  redirect(`/reports/${reportId}`);
}

/** 관리자 화면: 지금 미배정 신고로 권역별 배치안을 만든다. 승인 전에는 아무것도 확정하지 않는다. */
export async function proposeAllocation(): Promise<{ allocation?: Allocation; error?: string }> {
  try {
    return { allocation: await api.proposeAllocation(crypto.randomUUID()) };
  } catch (error) {
    return { error: failure(error)?.error };
  }
}

/** 관리자 화면: 배치안을 승인한다. 승인된 신고는 배정 완료 상태가 된다. */
export async function confirmAllocation(id: number): Promise<{ allocation?: Allocation; error?: string }> {
  try {
    const allocation = await api.confirmAllocation(id);
    revalidatePath("/", "layout");
    return { allocation };
  } catch (error) {
    return { error: failure(error)?.error };
  }
}

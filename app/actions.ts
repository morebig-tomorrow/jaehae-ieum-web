"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError, api } from "./lib/api";
import { DEMO_FARMER_ID } from "./lib/demo";
import { DAMAGE_ITEM_NUMBERS } from "./lib/damage-items";
import { PARCEL_NAME_MAX, parseFarmerProfileCookie } from "./lib/farmer-profile";
import { parseOfficialSupplement } from "./lib/disaster-report-form-data";
import { saveSubmittedFormSupplement } from "./lib/disaster-report-form-session";
import {
  clearFarmerProfileCookie,
  getFarmerProfile,
  setFarmerProfileCookie,
} from "./lib/farmer-session";
import { getFarmlandDirectory } from "./lib/farmland";
import { toKstIso } from "./lib/format";
import type { Allocation, Farmland, FormState, FruitCount, InspectionInput, Supplement } from "./lib/types";

/**
 * 농민 화면의 Server Action. 로그인이 없는 MVP라 권한 검사는 없다(백엔드 미결 사항 8번).
 * 실패는 throw하지 않고 폼 상태로 돌려준다. 성공하면 화면 전체를 다시 그린다.
 */

const PHOTO_SLOTS = 3;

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
    const isTextReport = text(formData, "entryMode") === "text";
    const supplementUnavailableReason = text(formData, "supplementUnavailableReason");
    if (!hasPhotoInput && !isTextReport) {
      return { error: "피해 사진을 한 장 이상 꼭 올려 주세요." };
    }
    if (isTextReport && (!text(formData, "description") || !supplementUnavailableReason)) {
      return { error: "피해 상황과 사진을 첨부하기 어려운 이유를 적어 주세요.", values: keep(formData) };
    }

    const [clock, profile, farmland] = await Promise.all([
      api.clock(),
      getFarmerProfile(),
      getFarmlandDirectory(DEMO_FARMER_ID).catch(() => null),
    ]);
    const availableParcels = profile?.parcels.length ? profile.parcels : (farmland?.parcels ?? []);
    const farmlandMode = text(formData, "farmlandMode");
    const requestedParcelId = text(formData, "parcelId");
    const selectedParcel =
      requestedParcelId
        ? availableParcels.find((item) => item.id === requestedParcelId)
        : availableParcels.length === 1
          ? availableParcels[0]
          : undefined;

    const farmlandPayload =
      farmlandMode === "manual"
        ? {
            location: text(formData, "location"),
            region: text(formData, "region"),
            cropType: text(formData, "cropType"),
            cultivationAreaM2: area(formData, "cultivationAreaM2"),
          }
        : selectedParcel
          ? farmlandFields(selectedParcel)
          : {};

    const evidenceIds = await uploadPhotos(formData, key);
    const initialDamageAreaM2 = area(formData, "initialDamageAreaM2");
    const description = text(formData, "description");
    const reportedSymptoms = symptoms(formData);
    const reportedItems = damageItems(formData);
    const detail = await api.createReport(
      {
        disasterEventId: Number(text(formData, "disasterEventId")),
        farmerId: DEMO_FARMER_ID,
        ...farmlandPayload,
        ...(initialDamageAreaM2 !== undefined ? { initialDamageAreaM2 } : {}),
        ...(description ? { description } : {}),
        ...(reportedSymptoms.length > 0 ? { symptoms: reportedSymptoms } : {}),
        ...(reportedItems ? { damageItems: reportedItems } : {}),
        observedAt: clock.now,
        evidenceIds,
      },
      key,
    );
    reportId = detail.report.id;
    hasPhotos = detail.initialObservation.evidences.length > 0;
    if (isTextReport && supplementUnavailableReason) {
      await api.updateReport(reportId, { supplementUnavailableReason });
    }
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

export async function replaceReportPhoto(
  reportId: number, evidenceId: number, _prev: FormState, formData: FormData,
): Promise<FormState> {
  const file = formData.get("photo");
  const key = text(formData, "revision");
  if (!(file instanceof File) || !["image/jpeg", "image/png"].includes(file.type)
      || file.size === 0 || file.size > 10 * 1024 * 1024 || !key || !/^[0-9a-f]{32}$/i.test(key)) {
    return { error: "JPEG 또는 PNG 사진을 10MB 이하로 골라 주세요." };
  }
  let stage = "신고 초안을 불러오지 못했어요.";
  try {
    const { report, initialObservation } = await api.report(reportId);
    const previous = initialObservation.evidences.find(({ id }) => id === evidenceId);
    if (report.farmerId !== DEMO_FARMER_ID || report.status !== "DRAFT" || !previous) {
      // 교체는 됐는데 응답만 놓친 경우가 있어, 화면을 지금 상태로 다시 그린다.
      revalidatePath("/", "layout");
      return { error: "이 사진은 바꿀 수 없어요. 신고 초안을 다시 확인해 주세요." };
    }
    stage = "새 사진을 올리지 못했어요.";
    const replacement = await api.uploadEvidence(file, previous.subject, `retake:${reportId}:${evidenceId}:${key}`,
      previous.damageItemNo == null ? undefined : String(previous.damageItemNo));
    stage = "새 사진으로 바꾸지 못했어요.";
    await api.updateReport(reportId, {
      evidenceIds: [replacement.id],
      replacedEvidenceIds: [evidenceId],
    });
  } catch (error) {
    return { error: `${stage} ${failure(error)?.error}` };
  }
  // 재검토가 실패해도 교체는 유지된다. 화면이 검토하지 않은 사진과 다시 검토 버튼을 보여준다.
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

export async function reviewAndShowReport(reportId: number): Promise<FormState> {
  const result = await reviewReport(reportId);
  if (result?.error) return result;
  redirect(`/reports/${reportId}`);
}

export async function decideSupplement(reportId: number, supplementId: number, status: string): Promise<FormState> {
  if (status !== "ACCEPTED" && status !== "DEFERRED" && status !== "NEEDS_REVIEW") return { error: "검토 결과를 선택해 주세요." };
  let saved: Supplement;
  try {
    const supplements = await api.supplements(reportId);
    if (!supplements.some(({ id }) => id === supplementId)) return { error: "이 신고의 보완 자료를 찾을 수 없어요." };
    saved = await api.reviewSupplement(supplementId, status);
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/official", "layout");
  redirect(`/official/reports/${reportId}?view=result&supplementId=${saved.id}`);
}

/** 표본 실측과 과실 카운트는 조사 중 상태에서만 저장할 수 있다. */
export async function beginInspection(reportId: number): Promise<FormState> {
  try {
    const { report } = await api.report(reportId);
    if (report.status === "ASSIGNED") await api.startInspection(reportId);
  } catch (error) {
    return failure(error);
  }
}

export async function uploadInspectionPhoto(reportId: number, form: FormData): Promise<{ evidenceId?: number; error?: string }> {
  const file = form.get("photo");
  const revision = text(form, "revision");
  if (!(file instanceof File) || !revision || !["image/jpeg", "image/png"].includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) {
    return { error: "JPEG 또는 PNG 현장 사진을 한 장당 10MB 이하로 선택해 주세요." };
  }
  try {
    const evidence = await api.uploadEvidence(file, text(form, "subject") ?? "", `inspection:${reportId}:${revision}`, text(form, "damageItemNo"), "INSPECTOR");
    return { evidenceId: evidence.id };
  } catch (error) {
    return { error: failure(error)?.error };
  }
}

export async function countSampleFruit(
  reportId: number,
  body: Parameters<typeof api.countFruit>[1],
): Promise<{ count?: FruitCount; error?: string }> {
  try {
    return { count: await api.countFruit(reportId, body) };
  } catch (error) {
    return { error: failure(error)?.error };
  }
}

export async function confirmSampleFruit(reportId: number, countId: number, fallenCount: number, attachedCount: number): Promise<FormState> {
  if (![fallenCount, attachedCount].every((value) => Number.isInteger(value) && value >= 0)) {
    return { error: "낙과·착과 수는 0 이상의 정수로 입력해 주세요." };
  }
  try {
    await api.confirmFruitCount(reportId, countId, fallenCount, attachedCount);
  } catch (error) {
    return failure(error);
  }
}

export async function deliverInspection(reportId: number, body: InspectionInput, evidenceIds: number[], key: string): Promise<FormState> {
  if (!key || !evidenceIds.length || !body.inspectorName.trim()) {
    return { error: "조사원 이름과 현장 사진을 입력해 주세요." };
  }
  try {
    const { report } = await api.report(reportId);
    if (report.status === "ASSIGNED") await api.startInspection(reportId);
    await api.recordInspection(reportId, { ...body, evidenceIds }, key);
  } catch (error) {
    return failure(error);
  }
}

export async function updateInspectionDocument(
  reportId: number,
  documentId: number | null,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const intent = text(form, "intent");
  try {
    if (intent === "create") {
      await api.createInspectionDocument(reportId, `official-register-${reportId}`);
    } else if (intent === "revise" && documentId != null) {
      const opinions = (text(form, "opinion") ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      if (!opinions.length) return { error: "조사 의견을 입력해 주세요." };
      await api.reviseInspectionDocument(reportId, documentId, opinions);
    } else if (intent === "confirm" && documentId != null) {
      await api.confirmInspectionDocument(reportId, documentId);
    } else {
      return { error: "조사대장에 적용할 작업을 찾을 수 없어요." };
    }
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/official", "layout");
  redirect(`/official/reports/${reportId}?view=ledger`);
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
  const officialForm = parseOfficialSupplement(text(formData, "officialFormJson"));
  try {
    await api.submitReport(reportId, text(formData, "supplementUnavailableReason"));
    if (officialForm) {
      await saveSubmittedFormSupplement(reportId, officialForm);
    }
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
  revalidatePath("/", "layout");
  redirect(`/reports/${reportId}/observations/${observationId}/saved`);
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
      description: formData.has("description") ? text(formData, "description") ?? "" : undefined,
      symptoms: symptoms(formData),
    });
  } catch (error) {
    return failure(error, formData);
  }
  await tryReview(reportId);
  revalidatePath("/", "layout");
  redirect(`/reports/${reportId}?step=confirm`);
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

/** 관리자 화면(공무원 PC): 미확정 배치안을 생성(필요 시)하고 즉시 승인 확정한다. */
export async function approveAllocation(
  existingId?: number,
): Promise<{ allocation?: Allocation; error?: string }> {
  try {
    let targetId = existingId;
    if (targetId == null) {
      const proposed = await api.proposeAllocation(crypto.randomUUID());
      targetId = proposed.id;
      if (proposed.status === "CONFIRMED") {
        return { allocation: proposed };
      }
    }
    const confirmed = await api.confirmAllocation(targetId);
    return { allocation: confirmed };
  } catch (error) {
    return { error: failure(error)?.error };
  }
}

/** 농민 온보딩: 입력한 농가 정보를 쿠키에 저장하고 농민 홈(또는 요청 경로)으로 이동한다. */
export async function saveFarmerProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = text(formData, "profileJson");
  const profile = parseFarmerProfileCookie(raw);
  if (!profile) {
    return { error: "필수 농가 정보와 농지를 1곳 이상 입력해 주세요." };
  }
  await setFarmerProfileCookie({
    ...profile,
    completedAt: new Date().toISOString(),
  });
  const nextRaw = text(formData, "next");
  const nextPath =
    nextRaw && nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/farmer";
  revalidatePath("/farmer");
  revalidatePath("/reports/new");
  redirect(nextPath);
}

/** 홈의 내 시설 카드에서 농지 이름을 바꾼다. 백엔드 DB와 로컬 쿠키를 함께 갱신한다. */
export async function renameFarmerParcel(
  parcelId: string,
  rawName: string,
): Promise<{ error?: string }> {
  const name = rawName.trim();
  if (!name) return { error: "이름을 입력해 주세요." };
  if (name.length > PARCEL_NAME_MAX) return { error: `이름은 ${PARCEL_NAME_MAX}자까지 쓸 수 있어요.` };
  const profile = await getFarmerProfile();
  if (!profile) return { error: "농가 정보를 찾지 못했어요. 처음부터 다시 등록해 주세요." };
  if (!profile.parcels.some((parcel) => parcel.id === parcelId)) {
    return { error: "이름을 바꿀 농지를 찾지 못했어요." };
  }
  try {
    const updated = await api.renameFarmland(DEMO_FARMER_ID, parcelId, name);
    await setFarmerProfileCookie(updated);
  } catch {
    await setFarmerProfileCookie({
      ...profile,
      parcels: profile.parcels.map((parcel) => (parcel.id === parcelId ? { ...parcel, name } : parcel)),
    });
  }
  revalidatePath("/farmer");
  revalidatePath("/reports/new");
  return {};
}

/** 농민 온보딩 초기화: 처음부터 다시 테스트할 수 있게 저장된 농가 정보를 비운다. */
export async function resetFarmerProfile(): Promise<void> {
  await clearFarmerProfileCookie();
  revalidatePath("/farmer");
  revalidatePath("/reports/new");
  redirect("/farmer");
}

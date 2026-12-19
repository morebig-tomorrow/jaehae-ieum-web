import "server-only";

import type { FarmerProfile } from "./farmer-profile";
import type {
  Allocation,
  FruitCountRecord,
  Supplement,
  Team,
  Analysis,
  Clock,
  Disaster,
  Evidence,
  FruitCount,
  InspectionPlan,
  InspectionInput,
  InspectionDocument,
  Observation,
  Report,
  ReportDetail,
  Timeline,
} from "./types";

/**
 * 백엔드 API를 부르는 데이터 접근 계층. 서버에서만 실행된다.
 * 응답은 캐시하지 않는다(Cache Components 기본값). 화면은 Suspense로 감싸 요청 시점에 그린다.
 */

const API_URL = process.env.JAEHAE_API_URL ?? "http://localhost:8080";

/** 백엔드가 ProblemDetail로 돌려준 오류 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, init);
  } catch {
    throw new ApiError(503, "BACKEND_UNREACHABLE", "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      problem?.code,
      problem?.detail ?? `요청을 처리하지 못했습니다. (${response.status})`,
    );
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

function json(method: string, body?: unknown, idempotencyKey?: string): RequestInit {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  return { method, headers, body: body === undefined ? undefined : JSON.stringify(body) };
}

export const api = {
  clock: () => request<Clock>("/demo/clock"),
  advanceClock: (days: number) => request<Clock>("/demo/clock/advance", json("POST", { days })),
  resetClock: () => request<Clock>("/demo/clock/reset", json("POST")),

  disasters: () => request<Disaster[]>("/disasters"),

  /** 관리자 신고 목록 (초안 제외). Backend B의 GET /api/reports. */
  reports: () => request<Report[]>("/reports"),
  teams: () => request<Team[]>("/teams"),
  proposeAllocation: (idempotencyKey: string) =>
    request<Allocation>("/allocations", json("POST", { urgentReportIds: [] }, idempotencyKey)),
  confirmAllocation: (id: number) => request<Allocation>(`/allocations/${id}/confirm`, json("POST")),
  supplements: (reportId: number) => request<Supplement[]>(`/reports/${reportId}/supplements`),
  reviewSupplement: (id: number, reviewStatus: Exclude<Supplement["reviewStatus"], "PENDING">) =>
    request<Supplement>(`/supplements/${id}`, json("PATCH", { reviewStatus })),
  inspectionPlan: (reportId: number) => request<InspectionPlan>(`/reports/${reportId}/inspection-plan`),
  fruitCounts: (reportId: number) => request<FruitCountRecord[]>(`/reports/${reportId}/fruit-counts`),
  startInspection: (reportId: number) =>
    request<void>(`/reports/${reportId}/inspections/start`, json("POST")),
  countFruit: (reportId: number, body: Pick<FruitCount, "zoneNo" | "treeNo" | "damageItemNo" | "frontEvidenceId" | "backEvidenceId" | "groundEvidenceId">) =>
    request<FruitCount>(`/reports/${reportId}/fruit-counts`, json("POST", body)),
  confirmFruitCount: (reportId: number, countId: number, fallenCount: number, attachedCount: number) =>
    request<FruitCount>(`/reports/${reportId}/fruit-counts/${countId}`, json("PATCH", { fallenCount, attachedCount })),
  recordInspection: (reportId: number, body: InspectionInput & { evidenceIds: number[] }, key: string) =>
    request<{ id: number }>(`/reports/${reportId}/inspections`, json("POST", body, key)),
  inspectionDocuments: (reportId: number) => request<InspectionDocument[]>(`/reports/${reportId}/documents`),
  createInspectionDocument: (reportId: number, key: string) =>
    request<InspectionDocument>(`/reports/${reportId}/documents`, json("POST", undefined, key)),
  reviseInspectionDocument: (reportId: number, documentId: number, opinions: string[]) =>
    request<InspectionDocument>(`/reports/${reportId}/documents/${documentId}/opinion`, json("PATCH", { opinions })),
  confirmInspectionDocument: (reportId: number, documentId: number) =>
    request<InspectionDocument>(`/reports/${reportId}/documents/${documentId}/confirm`, json("POST")),

  myReports: (farmerId: string) =>
    request<Report[]>(`/farmers/${encodeURIComponent(farmerId)}/reports`),
  farmerProfile: (farmerId: string) =>
    request<FarmerProfile>(`/farmers/${encodeURIComponent(farmerId)}/profile`),
  saveFarmerProfile: (farmerId: string, profile: FarmerProfile) =>
    request<FarmerProfile>(`/farmers/${encodeURIComponent(farmerId)}/profile`, json("PUT", profile)),
  renameFarmland: (farmerId: string, parcelId: string, name: string) =>
    request<FarmerProfile>(
      `/farmers/${encodeURIComponent(farmerId)}/profile/farmlands/${encodeURIComponent(parcelId)}`,
      json("PATCH", { name }),
    ),
  deleteFarmerProfile: (farmerId: string) =>
    request<void>(`/farmers/${encodeURIComponent(farmerId)}/profile`, json("DELETE")),
  report: (id: number) => request<ReportDetail>(`/reports/${id}`),
  timeline: (id: number) => request<Timeline>(`/reports/${id}/timeline`),

  createReport: (body: Record<string, unknown>, idempotencyKey: string) =>
    request<ReportDetail>("/reports", json("POST", body, idempotencyKey)),
  updateReport: (id: number, body: Record<string, unknown>) =>
    request<ReportDetail>(`/reports/${id}`, json("PATCH", body)),
  reviewReport: (id: number) =>
    request<{ missingFields: string[]; analysis: Analysis }>(`/reports/${id}/review`, json("POST")),
  submitReport: (id: number, supplementUnavailableReason?: string) =>
    request<ReportDetail>(
      `/reports/${id}/submit`,
      json("POST", supplementUnavailableReason ? { supplementUnavailableReason } : undefined),
    ),

  addObservation: (reportId: number, body: Record<string, unknown>, idempotencyKey: string) =>
    request<Observation>(`/reports/${reportId}/observations`, json("POST", body, idempotencyKey)),

  evidenceContent: (id: string) => fetch(`${API_URL}/api/evidences/${id}/content`, { cache: "no-store" }),

  uploadEvidence: (file: File, subject: string, idempotencyKey: string, damageItemNo?: string, source: Evidence["source"] = "FARMER") => {
    const form = new FormData();
    form.append("file", file);
    form.append("source", source);
    if (subject) form.append("subject", subject);
    if (damageItemNo) form.append("damageItemNo", damageItemNo);
    return request<Evidence>("/evidences", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: form,
    });
  },
};

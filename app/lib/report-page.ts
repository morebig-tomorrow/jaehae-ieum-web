import "server-only";

import { notFound } from "next/navigation";
import { api, ApiError } from "./api";
import { DEMO_FARMER_ID } from "./demo";

export async function getDemoReport(rawId: string) {
  const id = Number(rawId);
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(id) || id < 1) notFound();
  const detail = await api.report(id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  if (detail.report.farmerId !== DEMO_FARMER_ID) notFound();
  return detail;
}

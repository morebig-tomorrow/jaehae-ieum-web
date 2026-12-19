import "server-only";

import { cookies } from "next/headers";
import {
  parseOfficialSupplement,
  type OfficialDisasterReportSupplement,
} from "./disaster-report-form-data";

function cookieName(reportId: number): string {
  return `jaehae_official_form_${reportId}`;
}

export async function getSubmittedFormSupplement(
  reportId: number,
): Promise<OfficialDisasterReportSupplement | null> {
  const store = await cookies();
  return parseOfficialSupplement(store.get(cookieName(reportId))?.value);
}

export async function saveSubmittedFormSupplement(
  reportId: number,
  supplement: OfficialDisasterReportSupplement,
): Promise<void> {
  const store = await cookies();
  store.set(
    cookieName(reportId),
    JSON.stringify({
      ...supplement,
      submittedAt: new Date().toISOString(),
    }),
    {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    },
  );
}

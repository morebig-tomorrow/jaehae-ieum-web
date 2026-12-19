import type { Analysis, Evidence, Finding, ReviewResult } from "./types";

export const PHOTO_DAMAGE_STYLE = {
  OBSERVED: { label: "피해 징후 관찰", color: "#A72A37" },
  SUSPECTED: { label: "피해 징후 의심", color: "#BC5C11" },
  UNKNOWN: { label: "미확인", color: "#77859A" },
} as const;

export type PhotoDamageStatus = keyof typeof PHOTO_DAMAGE_STYLE;

export function photoDamageFindings(analysis: Analysis | null, evidences: Evidence[]): Finding[] {
  if (analysis?.agentType !== "REVIEW" || analysis.source !== "LIVE" || analysis.status !== "COMPLETED") {
    return [];
  }
  const result = analysis.result as ReviewResult | null;
  const photoIds = new Set(evidences.map(({ id }) => String(id)));
  return (result?.observed_damage ?? []).filter((finding) =>
    finding.source === "AI_PHOTO" &&
    (finding.certainty === "OBSERVED" || finding.certainty === "SUSPECTED") &&
    finding.evidence_ids?.some((id) => photoIds.has(id)),
  );
}

export function photoDamageStatus(findings: Finding[]): PhotoDamageStatus {
  if (findings.some(({ certainty }) => certainty === "OBSERVED")) return "OBSERVED";
  return findings.length > 0 ? "SUSPECTED" : "UNKNOWN";
}

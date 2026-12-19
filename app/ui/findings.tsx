import { CERTAINTY_LABEL } from "../lib/labels";
import type { Finding } from "../lib/types";
import { type PhotoLabels, photoNames } from "./evidence-grid";
import { Badge } from "./parts";

export function Findings({ findings, labels }: { findings: Finding[] | undefined; labels: PhotoLabels }) {
  if (!findings || findings.length === 0) return <p className="text-sm text-stone-500">없음</p>;
  return (
    <ul className="space-y-2">
      {findings.map((f, i) => (
        <li key={i} className="rounded-xl bg-stone-50 px-3 py-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{f.damage_item_no != null && `${f.damage_item_no}번 항목 · `}{f.phenomenon}</span>
            {f.certainty && <Badge tone={f.certainty === "OBSERVED" ? "green" : "amber"}>{CERTAINTY_LABEL[f.certainty]}</Badge>}
            {f.source === "FARMER_REPORT" && <Badge>농민 신고</Badge>}
          </div>
          {f.description && <p className="mt-1 text-stone-600">{f.description}</p>}
          {f.evidence_ids && f.evidence_ids.length > 0 && (
            <p className="mt-1 text-xs text-stone-500">근거: {photoNames(labels, f.evidence_ids)}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

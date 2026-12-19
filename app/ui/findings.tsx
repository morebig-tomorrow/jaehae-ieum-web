import { FigmaIcon } from "./figma-icon";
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
            {f.source === "FARMER_REPORT" && <Badge>신고자 기록</Badge>}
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

/** 사진 확인 화면에서 발견 항목을 펼쳐 보고 근거 사진으로 이동한다. */
export function FarmerFindingList({ findings, labels }: { findings: Finding[]; labels: PhotoLabels }) {
  return (
    <ul className="divide-y divide-[var(--line)] rounded-xl bg-[var(--fill)] px-3.5">
      {findings.map((finding, index) => {
        const observed = finding.certainty === "OBSERVED";
        const sources = [...new Set(finding.evidence_ids ?? [])].filter((id) => labels.has(id));
        return (
          <li key={index}>
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 py-2.5 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1 break-words text-[15px] font-bold leading-snug">
                  {finding.damage_item_no != null && <span className="text-[var(--muted)]">{finding.damage_item_no}번 · </span>}
                  {finding.phenomenon}
                </span>
                <Badge tone={observed ? "green" : "amber"}>{observed ? "관찰됨" : "의심"}</Badge>
                <span className="transition-transform group-open:rotate-90"><FigmaIcon name="icon-chevron-muted" size={16} /></span>
              </summary>
              <div className="space-y-2 pb-3">
                {finding.description && <p className="break-words text-sm leading-relaxed text-[var(--foreground-2)]">{finding.description}</p>}
                {sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="text-[var(--muted)]">근거 사진</span>
                    {sources.map((id) => (
                      <a key={id} href={`#photo-${id}`} className="inline-flex min-h-9 items-center font-semibold text-[var(--foreground-2)] underline underline-offset-4">
                        {labels.get(id)}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

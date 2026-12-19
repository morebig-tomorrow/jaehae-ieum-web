import { photoDamageFindings } from "../lib/photo-damage";
import type { Analysis, Evidence, ReviewResult } from "../lib/types";
import { AiInlineProgress } from "./ai-progress-overlay";
import { type PhotoLabels, photoNames } from "./evidence-grid";
import { FigmaIcon } from "./figma-icon";
import { FarmerFindingList } from "./findings";

export function ReviewResultView({ analysis, labels, evidences }: {
  analysis: Analysis;
  labels: PhotoLabels;
  evidences: Evidence[];
}) {
  if (analysis.status === "FAILED" || analysis.source !== "LIVE") {
    return (
      <div className="callout-amber">
        <div className="callout-amber-title">
          <FigmaIcon name="2d-notice-warn" size={26} />
          AI 검토를 하지 못했어요
        </div>
        <p>
          저장된 신고와 첨부 사진은 위에서 볼 수 있어요.
          {analysis.errorMessage && (
            <span className="mt-1 block text-xs opacity-80">{analysis.errorMessage}</span>
          )}
        </p>
      </div>
    );
  }
  if (analysis.status !== "COMPLETED" || analysis.source !== "LIVE" || !analysis.result) {
    return (
      <AiInlineProgress
        title="AI가 사진을 살펴보고 있어요"
        sub="피해 흔적과 추가로 필요한 사진이 있는지 확인하고 있어요"
      />
    );
  }
  const result = analysis.result as ReviewResult;

  const findings = photoDamageFindings(analysis, evidences);

  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <FigmaIcon name="2d-ai-scan" size={24} />
          사진에서 보이는 피해 징후
        </h3>
        {findings.length > 0
          ? <FarmerFindingList findings={findings} labels={labels} />
          : <p className="support-text">사진에서 뚜렷한 피해 징후를 찾지 못했어요.</p>}
      </section>

      {!!result.missing_evidence?.length && (
        <section className="space-y-1 border-t border-[var(--line)] pt-3">
          <h3 className="text-sm font-bold">추가하면 좋은 사진</h3>
          <ul className="divide-y divide-[var(--line)]">
            {result.missing_evidence.map((item) => {
              const guide = result.guidance?.find((entry) => entry.target === item.type &&
                (entry.damage_item_no ?? null) === (item.damage_item_no ?? null));
              return (
                <li key={`${item.damage_item_no ?? "all"}:${item.type}`} className="space-y-1 py-2.5">
                  <p className="text-sm font-semibold">{item.damage_item_no != null && `피해 ${item.damage_item_no} · `}{item.label}</p>
                  {(guide?.instruction || item.reason) && (
                    <p className="break-words text-sm leading-relaxed text-[var(--muted)]">{guide?.instruction || item.reason}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!!result.satisfied_evidence?.length && (
        <section className="space-y-1.5 border-t border-[var(--line)] pt-3">
          <h3 className="text-sm font-bold">확인에 사용한 사진</h3>
          <ul className="space-y-1.5 text-sm text-[var(--muted)]">
            {result.satisfied_evidence.map((item) => (
              <li key={`${item.damage_item_no ?? "all"}:${item.type}`}>
                {item.damage_item_no != null && `피해 ${item.damage_item_no} · `}{item.label}
                {!!item.evidence_ids?.length && ` (${photoNames(labels, item.evidence_ids)})`}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="support-text">최종 피해 확인은 담당자가 해요.</p>
    </div>
  );
}

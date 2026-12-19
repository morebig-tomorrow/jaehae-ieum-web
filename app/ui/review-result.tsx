import type { Analysis, ReviewResult } from "../lib/types";
import { type PhotoLabels, photoNames } from "./evidence-grid";
import { FigmaIcon } from "./figma-icon";
import { Findings } from "./findings";
import { MockBadge, Notice } from "./parts";

/** 최초 신고의 AI 사진 검토 결과. Figma 88:384 / 88:428 카드 구조에 맞춰 표시한다. */
export function ReviewResultView({ analysis, labels }: { analysis: Analysis; labels: PhotoLabels }) {
  if (analysis.status === "FAILED") {
    return (
      <div className="callout-amber">
        <div className="callout-amber-title">
          <FigmaIcon name="2d-notice-warn" size={26} />
          AI 검토를 하지 못했어요
        </div>
        <p>
          신고는 그대로 저장되어 있고 제출할 수 있어요.
          {analysis.errorMessage && (
            <span className="mt-1 block text-xs opacity-80">{analysis.errorMessage}</span>
          )}
        </p>
      </div>
    );
  }
  if (analysis.status !== "COMPLETED" || !analysis.result) {
    return <Notice tone="blue">AI가 사진을 검토하는 중입니다.</Notice>;
  }
  const result = analysis.result as ReviewResult;

  return (
    <div className="space-y-3">
      <MockBadge source={analysis.source} />

      <div className="callout-neutral">
        <div className="callout-neutral-title">
          <FigmaIcon name="2d-ai-scan" size={26} />
          사진에서 보이는 내용
        </div>
        {result.farmer_message && <p>{result.farmer_message}</p>}
        <div className="mt-1">
          <Findings findings={result.observed_damage} labels={labels} />
        </div>
      </div>

      {result.missing_evidence && result.missing_evidence.length > 0 && (
        <div className="callout-amber">
          <div className="callout-amber-title">
            <FigmaIcon name="2d-notice-warn" size={26} />
            추가로 있으면 좋은 사진이 있어요
          </div>
          <ul className="mt-1 space-y-2">
            {result.missing_evidence.map((m) => {
              const guide = result.guidance?.find((g) => g.target === m.type);
              return (
                <li key={m.type} className="rounded-xl bg-[var(--surface)]/80 px-3 py-2 text-xs">
                  <p className="font-bold text-[var(--foreground)]">{m.label}</p>
                  {m.reason && <p className="mt-0.5 text-[var(--muted)]">{m.reason}</p>}
                  {guide && <p className="mt-1 font-medium text-[var(--active)]">안내: {guide.instruction}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {result.satisfied_evidence && result.satisfied_evidence.length > 0 && (
        <div className="callout-neutral">
          <div className="callout-neutral-title">갖춘 사진</div>
          <ul className="space-y-1 text-xs text-[var(--muted)]">
            {result.satisfied_evidence.map((s) => (
              <li key={s.type}>
                {s.label}
                {s.evidence_ids && <span> ({photoNames(labels, s.evidence_ids)})</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="demo-notice">AI 안내 · 피해 인정과 지원 여부는 담당자가 확인해요.</p>
    </div>
  );
}

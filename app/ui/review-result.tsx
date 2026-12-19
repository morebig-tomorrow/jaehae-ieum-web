import type { Analysis, ReviewResult } from "../lib/types";
import { type PhotoLabels, photoNames } from "./evidence-grid";
import { Findings } from "./findings";
import { MockBadge, Notice } from "./parts";

/** 최초 신고의 AI 사진 검토 결과. 피해 인정 확률이 아니라 충족한 증거와 부족한 증거로 보여준다. */
export function ReviewResultView({ analysis, labels }: { analysis: Analysis; labels: PhotoLabels }) {
  if (analysis.status === "FAILED") {
    return (
      <Notice tone="amber">
        AI 검토를 하지 못했습니다. 신고는 그대로 저장되어 있고 제출할 수 있습니다.
        {analysis.errorMessage && <span className="mt-1 block text-xs opacity-80">{analysis.errorMessage}</span>}
      </Notice>
    );
  }
  if (analysis.status !== "COMPLETED" || !analysis.result) {
    return <Notice tone="blue">AI가 사진을 검토하는 중입니다.</Notice>;
  }
  const result = analysis.result as ReviewResult;
  return (
    <div className="space-y-4">
      <MockBadge source={analysis.source} />
      {result.farmer_message && <Notice tone={result.missing_evidence?.length ? "amber" : "green"}>{result.farmer_message}</Notice>}

      {result.missing_evidence && result.missing_evidence.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">더 있으면 좋은 사진</h3>
          <ul className="mt-2 space-y-2">
            {result.missing_evidence.map((m) => {
              const guide = result.guidance?.find((g) => g.target === m.type);
              return (
                <li key={m.type} className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm">
                  <p className="font-medium">{m.label}</p>
                  {m.reason && <p className="text-stone-600">{m.reason}</p>}
                  {guide && <p className="mt-1 text-emerald-800">촬영 안내: {guide.instruction}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {result.satisfied_evidence && result.satisfied_evidence.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">갖춘 사진</h3>
          <ul className="mt-2 space-y-1 text-sm text-stone-700">
            {result.satisfied_evidence.map((s) => (
              <li key={s.type}>
                {s.label}
                {s.evidence_ids && <span className="text-stone-500"> ({photoNames(labels, s.evidence_ids)})</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold">사진에서 보이는 피해</h3>
        <div className="mt-2">
          <Findings findings={result.observed_damage} labels={labels} />
        </div>
      </div>

      <p className="text-xs text-stone-500">AI 검토는 사진에서 보이는 현상만 안내합니다. 피해 인정이나 피해율은 담당 기관이 정합니다.</p>
    </div>
  );
}

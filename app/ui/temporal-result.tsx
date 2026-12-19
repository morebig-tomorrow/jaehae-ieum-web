import type { PhotoLabels } from "./evidence-grid";
import { formatArea } from "../lib/format";
import { COMPARABILITY_LABEL } from "../lib/labels";
import type { Analysis, TemporalResult } from "../lib/types";
import { Findings } from "./findings";
import { MockBadge, Notice } from "./parts";

/** 추가 관찰과 이전 기록의 비교 결과. 비교할 수 없으면 증가율을 보여주지 않는다. */
export function TemporalResultView({ analysis, labels }: { analysis: Analysis; labels: PhotoLabels }) {
  if (analysis.status === "FAILED") {
    return (
      <Notice tone="amber">
        이전 기록과 비교하지 못했습니다. 추가 기록은 저장되어 있습니다.
        {analysis.errorMessage && <span className="mt-1 block text-xs opacity-80">{analysis.errorMessage}</span>}
      </Notice>
    );
  }
  if (analysis.status !== "COMPLETED" || !analysis.result) {
    return <Notice tone="blue">AI가 이전 기록과 비교하는 중입니다.</Notice>;
  }
  const result = analysis.result as TemporalResult;
  const comparability = result.comparability ?? "UNKNOWN";
  const area = result.area_change;
  return (
    <div className="space-y-3 rounded-xl border border-stone-200 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-sm font-semibold">AI 변화 비교</h4>
        <MockBadge source={analysis.source} />
      </div>
      <p className="text-sm text-stone-700">
        {COMPARABILITY_LABEL[comparability]}
        {result.comparability_reason && <span className="text-stone-500">. {result.comparability_reason}</span>}
      </p>

      <div>
        <p className="text-xs font-semibold text-stone-500">새로 보이는 현상</p>
        <div className="mt-1">
          <Findings findings={result.new_observations} labels={labels} />
        </div>
      </div>
      {result.persistent_observations && result.persistent_observations.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-stone-500">이어서 보이는 현상</p>
          <div className="mt-1">
            <Findings findings={result.persistent_observations} labels={labels} />
          </div>
        </div>
      )}

      {area && (
        <p className="text-sm">
          피해 면적(농민 추정): {formatArea(area.before_m2)} → {formatArea(area.after_m2)}
          <span className="ml-1 text-xs text-stone-500">공식 판정이 아닙니다</span>
        </p>
      )}

      {result.uncertainty && result.uncertainty.length > 0 && (
        <ul className="list-disc pl-5 text-xs text-stone-500">
          {result.uncertainty.map((u, i) => (
            <li key={i}>{u}</li>
          ))}
        </ul>
      )}

      {result.supplement_recommended && (
        <Notice tone="blue">담당자에게 보완 자료 검토가 요청됩니다. {result.supplement_reason}</Notice>
      )}
    </div>
  );
}

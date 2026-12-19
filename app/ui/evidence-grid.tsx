import { formatDateTime } from "../lib/format";
import { SUBJECT_LABEL } from "../lib/labels";
import type { Evidence } from "../lib/types";

/** 사진 목록. 백엔드 사진 주소는 next.config.ts의 rewrites로 넘긴다. */
export function EvidenceGrid({ evidences }: { evidences: Evidence[] }) {
  if (evidences.length === 0) {
    return <p className="text-sm text-stone-500">올린 사진이 없습니다.</p>;
  }
  return (
    <ul className="grid grid-cols-3 gap-2">
      {evidences.map((evidence, i) => (
        <li key={evidence.id} className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
          {/* 업로드한 원본을 그대로 보여준다. 크기 최적화가 필요 없는 시연용이라 img를 쓴다. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={evidence.url} alt={`사진 ${i + 1}: ${SUBJECT_LABEL[evidence.subject]}`} className="aspect-square w-full object-cover" />
          <div className="px-2 py-1.5 text-xs">
            <p className="font-medium text-stone-700">사진 {i + 1}</p>
            <p className="text-stone-500">{SUBJECT_LABEL[evidence.subject]}</p>
            <p className="text-stone-400">촬영 {formatDateTime(evidence.capturedAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 사진 ID(문자열) → 화면 이름. 관찰이 여러 개면 "추가 기록 1 사진 2"처럼 앞에 붙인다. */
export type PhotoLabels = Map<string, string>;

export function photoLabels(groups: { prefix?: string; evidences: Evidence[] }[]): PhotoLabels {
  const labels: PhotoLabels = new Map();
  for (const group of groups) {
    group.evidences.forEach((e, i) => labels.set(String(e.id), `${group.prefix ? `${group.prefix} ` : ""}사진 ${i + 1}`));
  }
  return labels;
}

/** AI 결과의 evidence_ids를 화면 이름으로 바꾼다. */
export function photoNames(labels: PhotoLabels, ids: string[] | undefined) {
  if (!ids || ids.length === 0) return "";
  return ids.map((id) => labels.get(id) ?? `사진 #${id}`).join(", ");
}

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

/**
 * 농민 화면용 AI 관찰 목록. 회색 상자 안에 회색 상자를 겹치지 않고, 현상 이름을 크게 보여 준다.
 * 관찰됨/의심은 색 점과 짧은 말로 구분한다. 피해 인정 판단이 아니라는 점은 부모가 안내한다.
 */
export function FarmerFindingList({ findings, labels }: { findings: Finding[]; labels: PhotoLabels }) {
  return (
    <ul className="divide-y divide-[var(--line)]">
      {findings.map((f, i) => {
        const observed = f.certainty === "OBSERVED";
        return (
          <li key={i} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
            <span
              aria-hidden="true"
              className={`mt-[7px] h-2.5 w-2.5 shrink-0 rounded-full ${observed ? "bg-[#d4483b]" : "bg-[#f0a530]"}`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[16px] font-bold leading-snug text-[var(--foreground)]">
                  {f.damage_item_no != null && <span className="text-[var(--muted)]">{f.damage_item_no}번 · </span>}
                  {f.phenomenon}
                </p>
                {f.certainty && (
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-bold ${
                      observed ? "bg-[#fdecea] text-[#b3261e]" : "bg-[#fff4e0] text-[#9a5b00]"
                    }`}
                  >
                    {observed ? "보여요" : "의심돼요"}
                  </span>
                )}
              </div>
              {f.description && (
                <p className="mt-1 text-[14.5px] leading-relaxed text-[var(--foreground-2)]">{f.description}</p>
              )}
              {f.evidence_ids && f.evidence_ids.length > 0 && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--muted)]">
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                    <rect x="2" y="3" width="12" height="10" rx="2" />
                    <path d="M2.5 11l3.2-3.2 2.6 2.6 1.7-1.7L13.5 12" />
                  </svg>
                  {photoNames(labels, f.evidence_ids)}에서 확인
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

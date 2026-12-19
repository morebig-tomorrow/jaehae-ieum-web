import type { ReactNode } from "react";

import type { Analysis, DamageItem, ReviewResult } from "../lib/types";
import { AiInlineProgress } from "./ai-progress-overlay";
import { type PhotoLabels, photoNames } from "./evidence-grid";
import { FigmaIcon } from "./figma-icon";
import { Findings } from "./findings";

/** 받침 유무에 맞는 조사. "상처" -> "가", "전경" -> "이". */
function particle(word: string, withFinal: string, withoutFinal: string) {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  if (code < 0xac00 || code > 0xd7a3) return withFinal;
  return (code - 0xac00) % 28 === 0 ? withoutFinal : withFinal;
}

/** 사진 사전검토 화면의 제목. Figma 88:384 "과실 상처가 보여요", 88:428 "밭 전경을 확인했어요". */
export function reviewHeadline(analysis: Analysis | null, photos?: { retake: boolean; unreviewed: boolean }) {
  if (!analysis || analysis.status !== "COMPLETED" || analysis.source !== "LIVE" || !analysis.result) return "첨부한 사진을 확인해요";
  const result = analysis.result as ReviewResult;
  // 교체한 사진의 옛 결과가 남아 있을 수 있어, 지금 첨부된 사진을 기준으로 받는다.
  if (photos?.retake) return "다시 촬영하면 좋은 사진이 있어요";
  if (photos?.unreviewed) return "아직 검토하지 않은 사진이 있어요";
  if (!result.missing_evidence?.length) {
    const label = result.satisfied_evidence?.at(-1)?.label;
    return label ? `${label}${particle(label, "을", "를")} 확인했어요` : "필요한 사진을 확인했어요";
  }
  const seen = result.observed_damage?.[0]?.phenomenon;
  return seen ? `${seen}${particle(seen, "이", "가")} 보여요` : "사진을 조금 더 보강해 주세요";
}

/**
 * 최초 신고 사진 사전검토 단계 (Figma 88:384, 88:428).
 * 부족한 사진이 있으면 노란 안내와 사진 추가를, 없으면 초록 카드와 현장 확인 안내를 보여준다.
 */
export function ReviewStepView({
  analysis,
  addPhoto,
  damageItems,
  retakePhotos,
}: {
  analysis: Analysis | null;
  addPhoto?: ReactNode;
  retakePhotos?: ReactNode;
  damageItems?: DamageItem[];
}) {
  if (!analysis || analysis.status === "FAILED" || analysis.source !== "LIVE") {
    return (
      <div className="callout-amber">
        <div className="callout-amber-title">
          <FigmaIcon name="2d-notice-warn" size={26} />
          {analysis ? "AI 검토를 하지 못했어요" : "아직 AI 검토 전이에요"}
        </div>
        <p>
          신고는 그대로 저장되어 있고 제출할 수 있어요.
          {analysis?.errorMessage && (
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
  const missing = result.missing_evidence ?? [];
  const seen = result.observed_damage ?? [];

  return (
    <>
      {retakePhotos}
      <div className={missing.length || retakePhotos ? "review-card" : "review-card success"}>
        <div className="review-card-title">
          <FigmaIcon name="2d-ai-scan" size={missing.length ? 28 : 26} />
          사진에서 보이는 내용
        </div>
        {seen.length > 0 ? (
          <ul className="review-card-body">
            {seen.map((finding, index) => (
              <li key={`${finding.evidence_ids?.[0]}-${index}`}>{finding.description || finding.phenomenon}</li>
            ))}
          </ul>
        ) : (
          <p className="review-card-body">
            {retakePhotos ? "다시 촬영을 권장하는 사진은 분석에서 뺐어요." : "사진에서 뚜렷한 피해 현상을 찾지 못했어요."}
          </p>
        )}
        <p className="review-card-body">사진을 기준으로 작성한 안내입니다.</p>
      </div>

      {missing.length > 0 ? (
        missing.map((item) => {
          const guide = result.guidance?.find(
            (g) => g.target === item.type && (g.damage_item_no ?? null) === (item.damage_item_no ?? null),
          );
          const facility = damageItems?.find((entry) => entry.itemNo === item.damage_item_no)?.facilityName;
          return (
            <div key={`${item.damage_item_no ?? "all"}:${item.type}`} className="review-card warn">
              <div className="review-card-title">
                <FigmaIcon name="2d-notice-warn" size={28} />
                {item.damage_item_no != null && `${item.damage_item_no}. ${facility ?? "피해 항목"} · `}
                {item.label}
                {particle(item.label, "이", "가")} 있나요?
              </div>
              {item.reason && <p className="review-card-body">{item.reason}</p>}
              {guide && <p className="review-card-body">{guide.instruction}</p>}
            </div>
          );
        })
      ) : (
        <div className="review-card warn">
          <div className="review-card-title">
            <FigmaIcon name="2d-notice-warn" size={26} />
            현장 확인은 별도로 진행돼요
          </div>
          <p className="review-card-body">사진만으로 재해 원인이나 피해율을 판정할 수 없어요.</p>
        </div>
      )}

      {missing.length > 0 && addPhoto}

      <p className="demo-notice">AI 안내 · 피해 인정과 지원 여부는 담당자가 확인해요.</p>
    </>
  );
}

/** 최초 신고의 AI 사진 검토 결과. Figma 88:384 / 88:428 카드 구조에 맞춰 표시한다. */
export function ReviewResultView({ analysis, labels }: { analysis: Analysis; labels: PhotoLabels }) {
  if (analysis.status === "FAILED" || analysis.source !== "LIVE") {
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
  if (analysis.status !== "COMPLETED" || analysis.source !== "LIVE" || !analysis.result) {
    return (
      <AiInlineProgress
        title="AI가 사진을 살펴보고 있어요"
        sub="피해 흔적과 추가로 필요한 사진이 있는지 확인하고 있어요"
      />
    );
  }
  const result = analysis.result as ReviewResult;

  return (
    <div className="space-y-3">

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
              const guide = result.guidance?.find((g) => g.target === m.type && (g.damage_item_no ?? null) === (m.damage_item_no ?? null));
              return (
                <li key={`${m.damage_item_no ?? "all"}:${m.type}`} className="rounded-xl bg-[var(--surface)]/80 px-3 py-2 text-xs">
                  <p className="font-bold text-[var(--foreground)]">{m.damage_item_no != null && `${m.damage_item_no}번 피해 항목 · `}{m.label}</p>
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

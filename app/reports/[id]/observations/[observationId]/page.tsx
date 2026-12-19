import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { analyzeObservation } from "@/app/actions";
import { api } from "@/app/lib/api";
import {
  dayNumberFrom,
  formatArea,
  formatDamageQuantity,
  formatMonthDayTime,
  formatShortDate,
} from "@/app/lib/format";
import { disasterLabel, SUBJECT_LABEL } from "@/app/lib/labels";
import { getDemoReport } from "@/app/lib/report-page";
import type { Evidence } from "@/app/lib/types";
import { ActionButton } from "@/app/ui/buttons";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
import { photoLabels } from "@/app/ui/evidence-grid";
import { EvidenceImage } from "@/app/ui/evidence-image";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { Skeleton } from "@/app/ui/parts";
import { ReviewResultView } from "@/app/ui/review-result";
import { TemporalResultView } from "@/app/ui/temporal-result";

type DetailPageProps = PageProps<"/reports/[id]/observations/[observationId]">;

function ObservationPhotos({ evidences }: { evidences: Evidence[] }) {
  if (evidences.length === 0) {
    return <p className="support-text">첨부한 사진이 없어요.</p>;
  }
  return (
    <div
      className={evidences.length >= 3 ? "obs-photos three" : "obs-photos two"}
    >
      {evidences.map((evidence) => (
        <figure key={evidence.id}>
          <span className="obs-photo"><EvidenceImage src={evidence.url} alt={SUBJECT_LABEL[evidence.subject]} /></span>
          <figcaption>{SUBJECT_LABEL[evidence.subject]}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** 날짜별 기록 상세: 모바일은 Figma 13/20 단일 상세, PC는 Figma 06 (192:964) 최초 원본·추가 기록 나란히 비교. */
async function ObservationDetail({ params, searchParams }: DetailPageProps) {
  const [{ id, observationId }, { itemNo }] = await Promise.all([params, searchParams]);
  const { report } = await getDemoReport(id);
  const [timeline, disasters] = await Promise.all([
    api.timeline(report.id),
    api.disasters(),
  ]);
  const disaster = disasters.find(
    ({ id: did }) => did === report.disasterEventId,
  );
  const labels = photoLabels(
    timeline.entries.map(({ observation: o }) => ({
      prefix:
        o.observationType === "INITIAL"
          ? "최초 신고"
          : `${formatShortDate(o.observedAt)} 기록`,
      evidences: o.evidences,
    })),
  );
  const entry = timeline.entries.find(
    ({ observation }) => String(observation.id) === observationId,
  );
  if (!entry) notFound();

  const initialEntry = timeline.entries.find(
    ({ observation }) => observation.observationType === "INITIAL",
  );
  const latestFollowUpEntry = timeline.entries
    .toReversed()
    .find(({ observation }) => observation.observationType === "FOLLOW_UP");

  const { observation, analyses } = entry;
  const isInitial = observation.observationType === "INITIAL";
  const date = formatShortDate(
    observation.observedAt ?? observation.submittedAt,
  );
  const crop = [report.region ?? "", report.cropType ?? "작물 미입력"]
    .join(" ")
    .trim();
  const dayNumber = dayNumberFrom(report.reportedAt, observation.observedAt);
  const comparison = analyses
    .filter(({ agentType }) => agentType === "TEMPORAL")
    .at(-1);
  const review = analyses
    .filter(({ agentType }) => agentType === "REVIEW")
    .at(-1);
  const backHref = `/reports/${report.id}`;
  if (itemNo != null) {
    const item = report.damageItems?.find((damage) => String(damage.itemNo) === itemNo);
    if (!isInitial || !item) notFound();
    const photos = observation.evidences.filter((photo) => photo.damageItemNo === item.itemNo ||
      (report.damageItems?.length === 1 && photo.damageItemNo == null));
    return (
      <>
        <DesignHeader back={backHref} title={`피해 ${item.itemNo} 상세`} farmerNavActive="reports" />
        <div className="farmer-home-surface">
          <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
            <div className="ax-two-col">
              <section className="ax-panel">
                <div>
                  <p className="support-text">피해 {item.itemNo} / {report.damageItems?.length} · {report.reportNumber}</p>
                  <h1 className="screen-title">{item.facilityName} 피해</h1>
                  <p className="support-text">{[report.location, date, disaster && disasterLabel(disaster.disasterType)].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="report-summary">
                  <dl>
                    <div><dt>처음 신고한 피해물량</dt><dd>{formatDamageQuantity(item.reportedQuantity)}</dd></div>
                    <div><dt>전체 면적</dt><dd>{formatArea(item.totalAreaM2)}</dd></div>
                    <div><dt>등록 사진</dt><dd>{photos.length}장</dd></div>
                  </dl>
                </div>
                <div className="callout-neutral">
                  <strong>최초 기록이 저장되어 있어요</strong>
                  <p>항목별 최초 신고 값과 사진을 확인할 수 있어요.</p>
                </div>
                <Link href={backHref} className="design-button primary">날짜별 기록 보기</Link>
                <Link href="/reports" className="design-button ghost">신고 목록으로 돌아가기</Link>
              </section>
              <section className="ax-panel">
                <h2 className="section-heading">등록 사진 미리보기</h2>
                <ObservationPhotos evidences={photos} />
              </section>
            </div>
          </main>
        </div>
        <FarmerPcFooter />
      </>
    );
  }

  // PC 2컬럼 비교용 (최초 원본 + 선택한 추가 기록 또는 최신 추가 기록)
  const rightEntry = !isInitial ? entry : latestFollowUpEntry;
  const showPcComparison = Boolean(initialEntry && rightEntry);

  const cultivation = report.cultivationAreaM2 ?? null;
  const initialArea = report.initialDamageAreaM2 ?? initialEntry?.observation.estimatedDamageAreaM2 ?? null;
  const initialPct =
    cultivation && initialArea ? Math.min(100, Math.round((initialArea / cultivation) * 100)) : null;

  const rightObs = rightEntry?.observation;
  const rightArea = rightObs?.estimatedDamageAreaM2 ?? null;
  const rightPct =
    cultivation && rightArea ? Math.min(100, Math.round((rightArea / cultivation) * 100)) : null;
  const areaDelta =
    initialArea != null && rightArea != null ? rightArea - initialArea : null;
  const rightDate = rightObs
    ? formatShortDate(rightObs.observedAt ?? rightObs.submittedAt)
    : "";
  const rightDay = rightObs ? dayNumberFrom(report.reportedAt, rightObs.observedAt) : null;
  const rightComparison = rightEntry?.analyses
    .filter(({ agentType }) => agentType === "TEMPORAL")
    .at(-1);

  return (
    <>
      <DesignHeader
        back={backHref}
        title={`${date} 기록`}
        borderless
        farmerNavActive="reports"
      />
      <div className="farmer-home-surface farmer-plain with-fixed-actions">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          {/* PC (>= 900px) 2컬럼 비교 (Figma 06 · 192:964): 최초 원본 & 추가 기록 나란히 */}
          {showPcComparison && initialEntry && rightObs && (
            <div className="farmer-pc-only">
              <div className="ax-two-col">
                {/* 좌측: 처음 신고한 피해 (원본 보존) */}
                <section className="ax-panel" aria-label="처음 신고한 피해 원본">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--fill)] px-2.5 py-1 text-[11.5px] font-bold text-[var(--foreground-2)]">
                      {report.reportNumber ?? `#${report.id}`}
                    </span>
                    <span className="rounded-full bg-[#edfaf6] px-2.5 py-1 text-[11.5px] font-bold text-[#075445]">
                      {formatShortDate(initialEntry.observation.observedAt ?? report.reportedAt)} 기록 · 원본 보존
                    </span>
                  </div>

                  <div>
                    <h1 className="text-[22px] font-bold tracking-tight text-[var(--foreground)]">
                      처음 신고한 피해
                    </h1>
                    <p className="mt-1 text-[13.5px] text-[var(--muted)]">
                      {[
                        crop,
                        disaster ? disasterLabel(disaster.disasterType) : null,
                        initialEntry.observation.description,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <div className="damage-meter">
                    <div className="damage-meter-head">
                      <span className="damage-meter-label">농민이 처음 추정한 면적</span>
                      <span className="damage-meter-value">
                        {formatArea(initialArea)}
                        {initialPct != null ? ` (약 ${initialPct}%)` : ""}
                      </span>
                    </div>
                    <div className="damage-meter-track">
                      <div
                        className="damage-meter-fill"
                        style={{ width: `${Math.max(6, initialPct ?? 30)}%` }}
                      />
                    </div>
                  </div>

                  <ObservationPhotos evidences={initialEntry.observation.evidences} />

                  <div className="callout-success mt-auto">
                    <div className="callout-success-title">
                      <FigmaIcon name="2d-check-complete" size={24} />
                      항목별 원본 신고 값은 그대로 보존돼요
                    </div>
                    <p>
                      각 피해 항목(최대 10건)의 최초 기록은 유지되며 이후 관찰 기록이 이어서 저장됩니다.
                    </p>
                  </div>
                </section>

                {/* 우측: 추가 기록 상세 */}
                <section className="ax-panel" aria-label="추가 관찰 기록 상세">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--peach-soft)] px-2.5 py-1 text-[11.5px] font-bold text-[var(--active)]">
                      {rightDate} 기록{rightDay ? ` · ${rightDay}일 차` : ""}
                    </span>
                    <span className="rounded-full bg-[#fff7de] px-2.5 py-1 text-[11.5px] font-bold text-[#715100]">
                      {rightObs.afterDeadline ? "기한 후 자료" : "보완 검토 대기"}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-[22px] font-bold tracking-tight text-[var(--foreground)]">
                      {rightDate} 추가 기록
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[var(--muted)]">
                      새로 보인 증상:{" "}
                      {rightObs.symptoms.length ? rightObs.symptoms.join(" · ") : "기록 없음"}
                    </p>
                  </div>

                  <div className="damage-meter">
                    <div className="damage-meter-head">
                      <span className="damage-meter-label">현재 내가 추정한 면적</span>
                      <span className="damage-meter-value">
                        {formatArea(rightArea)}
                        {rightPct != null ? ` (약 ${rightPct}%` : ""}
                        {areaDelta != null && areaDelta > 0
                          ? ` · +${formatArea(areaDelta)}`
                          : ""}
                        {rightPct != null ? ")" : ""}
                      </span>
                    </div>
                    <div className="damage-meter-track">
                      <div
                        className="damage-meter-fill"
                        style={{ width: `${Math.max(6, rightPct ?? 55)}%` }}
                      />
                    </div>
                  </div>

                  <ObservationPhotos evidences={rightObs.evidences} />

                  <div className="callout-amber">
                    <div className="callout-amber-title">
                      <FigmaIcon name="2d-notice-warn" size={24} />
                      {rightObs.afterDeadline ? "신고 기한 이후 기록이에요" : "담당자 검토 대기"}
                    </div>
                    <p>
                      사진 비교와 피해 범위는 현장조사에서 확인할 예정이에요. (관찰{" "}
                      {formatMonthDayTime(rightObs.observedAt)} · 제출{" "}
                      {formatMonthDayTime(rightObs.submittedAt)})
                    </p>
                  </div>

                  <details className="history-details">
                    <summary>AI 사진 분석 보기 (담당자 참고용)</summary>
                    <div className="mt-3 space-y-3">
                      {rightComparison && (
                        <TemporalResultView analysis={rightComparison} labels={labels} />
                      )}
                      {(!rightComparison || rightComparison.status === "FAILED") && (
                        <ActionButton
                          action={analyzeObservation.bind(null, rightObs.id)}
                          label="이전 기록과 비교"
                          pendingLabel="비교하는 중입니다"
                          variant="secondary"
                          aiPreset="observation-compare"
                        />
                      )}
                    </div>
                  </details>

                  <div className="mt-auto pt-1">
                    <Link href={backHref} className="design-button full">
                      날짜별 기록으로 돌아가기
                    </Link>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 모바일 (< 900px) 또는 추가 기록이 아직 없는 경우 단일 카드 */}
          <div className={showPcComparison ? "farmer-mobile-only" : "mx-auto w-full max-w-[560px]"}>
            <section className="farmer-page-card farmer-card-mobile-plain">
              <div>
                <h1 className="screen-title">
                  {isInitial ? "처음 신고한 피해" : `${date} 추가 기록`}
                </h1>
                <p className="support-text">
                  {isInitial
                    ? [
                        crop,
                        disaster ? disasterLabel(disaster.disasterType) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : [crop, dayNumber ? `${dayNumber}일 차` : null]
                        .filter(Boolean)
                        .join(" · ")}
                </p>
              </div>

              {isInitial ? (
                <>
                  <div className="obs-summary">
                    <span className="text-[14px] font-semibold text-[var(--foreground)]">최초 신고 피해물량</span>
                    {report.damageItems?.length ? report.damageItems.map((item) => (
                      <div className="obs-summary-row" key={item.itemNo}>
                        {item.itemNo}. {item.facilityName}
                        <strong>{formatDamageQuantity(item.reportedQuantity)}</strong>
                      </div>
                    )) : <strong>{formatArea(report.initialDamageAreaM2)}</strong>}
                    {observation.description && (
                      <p className="text-[14px] text-[var(--muted)]">
                        {observation.description}
                      </p>
                    )}
                  </div>
                  <ObservationPhotos evidences={observation.evidences} />
                  <div className="callout-success">
                    <div className="callout-success-title">
                      <FigmaIcon name="2d-check-complete" size={26} />
                      기존 신고 값은 보존돼요
                    </div>
                    <p>
                      시간이 지난 뒤 새 피해가 보이면 같은 신고에 관찰 기록을
                      추가하세요.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <ObservationPhotos evidences={observation.evidences} />
                  <div className="obs-summary">
                    {observation.itemEstimates?.length ? observation.itemEstimates.map((estimate) => (
                      <div className="obs-summary-row" key={estimate.itemNo}>
                        {estimate.itemNo}. {report.damageItems?.find((item) => item.itemNo === estimate.itemNo)?.facilityName ?? "피해 항목"}
                        <strong>{formatDamageQuantity(estimate.reportedQuantity)}</strong>
                      </div>
                    )) : (
                      <div className="obs-summary-row">
                        내가 추정한 면적
                        <strong>{formatArea(observation.estimatedDamageAreaM2)}</strong>
                      </div>
                    )}
                    <div className="obs-summary-row">
                      새로 보인 증상
                      <strong>
                        {observation.symptoms.length
                          ? observation.symptoms.join(" · ")
                          : "기록 없음"}
                      </strong>
                    </div>
                  </div>
                  <div className="callout-amber">
                    <div className="callout-amber-title">
                      <FigmaIcon name="2d-notice-warn" size={26} />
                      {observation.afterDeadline
                        ? "신고 기한 이후 기록이에요"
                        : "담당자 검토 대기"}
                    </div>
                    <p>
                      {observation.afterDeadline
                        ? "기록은 보관됐어요. 공식 보완 접수 여부는 관할 담당자가 확인합니다."
                        : "사진 비교와 피해 범위는 현장조사에서 확인할 예정이에요."}
                    </p>
                  </div>
                  <p className="text-[13px] text-[var(--muted)]">
                    관찰 {formatMonthDayTime(observation.observedAt)} · 제출{" "}
                    {formatMonthDayTime(observation.submittedAt)}
                  </p>
                </>
              )}

              {(comparison || review || !isInitial) && (
                <details className="history-details">
                  <summary>AI 사진 분석 보기 (담당자 참고용)</summary>
                  <div className="mt-3 space-y-3">
                    {comparison && (
                      <TemporalResultView
                        analysis={comparison}
                        labels={labels}
                      />
                    )}
                    {review && (
                      <ReviewResultView analysis={review} labels={labels} />
                    )}
                    {!isInitial &&
                      (!comparison || comparison.status === "FAILED") && (
                        <ActionButton
                          action={analyzeObservation.bind(null, observation.id)}
                          label="이전 기록과 비교"
                          pendingLabel="비교하는 중입니다"
                          variant="secondary"
                          aiPreset="observation-compare"
                        />
                      )}
                  </div>
                </details>
              )}

              <div className="fixed-actions">
                <Link href={backHref} className="design-button primary">
                  {isInitial ? "날짜별 기록 보기" : "날짜별 기록으로 돌아가기"}
                </Link>
              </div>
            </section>
          </div>
        </main>
      </div>
      <FarmerPcFooter />
    </>
  );
}

export default function Page({ params, searchParams }: DetailPageProps) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <ObservationDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

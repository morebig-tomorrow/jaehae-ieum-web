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
import { DesignHeader } from "@/app/ui/design-shell";
import { photoLabels } from "@/app/ui/evidence-grid";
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
          <span className="obs-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={evidence.url} alt={SUBJECT_LABEL[evidence.subject]} />
          </span>
          <figcaption>{SUBJECT_LABEL[evidence.subject]}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** 날짜별 기록 상세: 최초 신고는 Figma 14, 추가 기록은 Figma 21. */
async function ObservationDetail({ params }: Pick<DetailPageProps, "params">) {
  const { id, observationId } = await params;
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
          <div className="mx-auto w-full max-w-[560px]">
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
    </>
  );
}

export default function Page({ params }: DetailPageProps) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <ObservationDetail params={params} />
    </Suspense>
  );
}

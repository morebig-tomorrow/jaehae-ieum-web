import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import {
  addEvidence,
  analyzeObservation,
  reviewReport,
  saveSupplementReason,
  submitReport,
} from "@/app/actions";
import { api } from "@/app/lib/api";
import { formatArea, formatShortDate } from "@/app/lib/format";
import { disasterLabel, FIELD_LABEL, STATUS_LABEL } from "@/app/lib/labels";
import { getDemoReport } from "@/app/lib/report-page";
import type { ReviewResult } from "@/app/lib/types";
import { ActionButton } from "@/app/ui/buttons";
import { Checkpoints } from "@/app/ui/checkpoints";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "@/app/ui/design-shell";
import { EvidenceForm } from "@/app/ui/evidence-form";
import { EvidenceGrid, photoLabels } from "@/app/ui/evidence-grid";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { Badge, Notice, Skeleton } from "@/app/ui/parts";
import { ReportSteps } from "@/app/ui/report-steps";
import { ReasonForm } from "@/app/ui/reason-form";
import { reviewHeadline, ReviewResultView, ReviewStepView } from "@/app/ui/review-result";
import { SubmitForm } from "@/app/ui/submit-form";
import { TemporalResultView } from "@/app/ui/temporal-result";

async function ReportContent({ params, searchParams }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const { report, initialObservation, latestReview, missingFields } = await getDemoReport(id);
  const draft = report.status === "DRAFT";
  const disaster = (await api.disasters()).find(({ id: did }) => did === report.disasterEventId);

  if (!draft) {
    const farmTitle =
      report.region && report.cropType
        ? `${report.region} ${report.cropType.includes("감귤") ? "감귤밭" : report.cropType}`
        : [report.region, report.cropType].filter(Boolean).join(" ") || "신고 상세";

    const timeline = await api.timeline(report.id);
    const latestArea =
      timeline.entries
        .toReversed()
        .find(({ observation }) => observation.estimatedDamageAreaM2 != null)
        ?.observation.estimatedDamageAreaM2 ?? report.initialDamageAreaM2;
    const pct =
      report.cultivationAreaM2 && latestArea
        ? Math.min(100, Math.round((latestArea / report.cultivationAreaM2) * 100))
        : null;

    return (
      <>
        <DesignHeader back="/reports" title="신고 상세" borderless farmerNavActive="reports" />
        <div className="farmer-home-surface">
          <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
            <div className="farmer-detail-grid space-y-4 lg:space-y-0">
              {/* Left summary card (Figma 134:420 left & 88:697 top) */}
              <section className="farmer-page-card farmer-card-mobile-plain">
                <div>
                  {report.reportNumber && (
                    <p className="text-[13px] font-medium text-[var(--muted)]">
                      신고번호 {report.reportNumber}
                    </p>
                  )}
                  <h1 className="screen-title mt-0.5">{farmTitle}</h1>
                  <p className="support-text">
                    {[
                      report.cropType || "작물 미입력",
                      disaster ? `${disasterLabel(disaster.disasterType)} 피해` : STATUS_LABEL[report.status],
                    ].join(" · ")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="day-pill day-pill-amber">
                    <FigmaIcon name="icon-clock-amber" size={15} />
                    자료 검토 대기
                  </span>
                  <span className="day-pill day-pill-neutral">
                    <FigmaIcon name="icon-calendar-muted" size={15} />
                    {report.status === "SUBMITTED" ? "조사 배정 대기" : STATUS_LABEL[report.status]}
                  </span>
                </div>

                {pct != null && latestArea != null && (
                  <div className="damage-meter">
                    <div className="damage-meter-head">
                      <span className="damage-meter-label">
                        {report.initialDamageAreaM2 != null && report.initialDamageAreaM2 !== latestArea
                          ? `최초 ${formatArea(report.initialDamageAreaM2)} → 현재 ${formatArea(latestArea)}`
                          : `전체 ${formatArea(report.cultivationAreaM2)} 대비 추정 피해`}
                      </span>
                      <span className="damage-meter-value">{pct}%</span>
                    </div>
                    <div className="damage-meter-track">
                      <div className="damage-meter-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                )}

                <div className="farmer-pc-only flex flex-col gap-2.5 pt-1">
                  <Link
                    href={`/reports/${report.id}/observations/new`}
                    className="design-button primary"
                  >
                    추가 피해 기록하기
                  </Link>
                  <Link href="/schedule" className="design-button full">
                    관찰 일정 확인
                  </Link>
                </div>
              </section>

              {/* Right timeline card (Figma 134:420 right & 88:697 list) */}
              <section className="farmer-page-card farmer-card-mobile-plain">
                <ReportTimeline reportId={report.id} timeline={timeline} />
              </section>
            </div>
          </main>
        </div>
        <FarmerPcFooter />
        <FarmerNav active="reports" />
      </>
    );
  }

  await io();
  const { step } = await searchParams;
  const evidences = initialObservation.evidences;
  const review = latestReview?.status === "COMPLETED" ? (latestReview.result as ReviewResult | null) : null;
  const missing = review?.missing_evidence ?? [];
  const needsMore = evidences.length === 0 || !review || missing.length > 0;
  const base = `/reports/${report.id}`;

  if (step === "reason") {
    return (
      <DraftFrame back={base} title="보완할 수 없는 이유">
        <div>
          <h1 className="screen-title">다음에 사진을 남겨도 돼요</h1>
          <p className="support-text">사진이 부족해도 최초 신고를 제출할 수 있어요.</p>
        </div>
        <ReasonForm
          action={saveSupplementReason.bind(null, report.id)}
          saved={report.supplementUnavailableReason}
        />
      </DraftFrame>
    );
  }

  if (step === "confirm") {
    const draftPct =
      report.cultivationAreaM2 && report.initialDamageAreaM2
        ? Math.min(100, Math.round((report.initialDamageAreaM2 / report.cultivationAreaM2) * 100))
        : null;
    return (
      <DraftFrame back={base} title="신고 내용 확인" steps>
        <div>
          <h1 className="screen-title">이 내용으로 신고할까요?</h1>
          <p className="support-text">제출하면 최초 신고 정보가 보존돼요.</p>
        </div>

        <div className="report-summary">
          <dl>
            <div>
              <dt>신고인</dt>
              <dd>홍길동</dd>
            </div>
            <div>
              <dt>농지</dt>
              <dd>
                {[report.region ?? report.location, report.cropType].filter(Boolean).join(" · ") ||
                  "미입력"}
              </dd>
            </div>
            <div>
              <dt>피해 발생</dt>
              <dd>
                {disaster
                  ? `${formatShortDate(disaster.occurredAt)} · ${disasterLabel(disaster.disasterType)}`
                  : "미확인"}
              </dd>
            </div>
            <div>
              <dt>경작 면적</dt>
              <dd>{formatArea(report.cultivationAreaM2)}</dd>
            </div>
            <div>
              <dt>내가 추정한 피해</dt>
              <dd>
                {formatArea(report.initialDamageAreaM2)}
                {draftPct != null ? ` (약 ${draftPct}%)` : ""}
              </dd>
            </div>
            <div>
              <dt>첨부 사진</dt>
              <dd>{evidences.length}장</dd>
            </div>
            {report.supplementUnavailableReason && (
              <div>
                <dt>보완이 어려운 이유</dt>
                <dd>{report.supplementUnavailableReason}</dd>
              </div>
            )}
          </dl>
        </div>

        {missingFields.length > 0 && (
          <Notice>
            제출 전 {missingFields.map((field) => FIELD_LABEL[field] ?? field).join(", ")} 항목을
            입력해 주세요.
          </Notice>
        )}

        <p className="demo-notice">제출된 신고는 담당자 확인 후 현장조사가 배정돼요.</p>

        <div className="screen-actions">
          <SubmitForm
            action={submitReport.bind(null, report.id)}
            requireReason={evidences.length === 0}
            savedReason={report.supplementUnavailableReason}
            askOptionalReason={false}
          />
          <Link href={`${base}/edit`} className="design-button ghost">
            피해 정보 수정하기
          </Link>
        </div>
      </DraftFrame>
    );
  }

  const addLabel = missing.length === 1 ? `${missing[0].label} 추가` : "사진 추가";
  return (
    <DraftFrame back={`${base}/edit`} title="사진 사전검토">
      <div>
        <h1 className="screen-title">{reviewHeadline(latestReview)}</h1>
        <p className="support-text">사진에서 보이는 내용과 추가로 확인할 점을 살펴보세요.</p>
      </div>

      <ReviewStepView
        analysis={latestReview}
        addPhoto={
          <details className="photo-add">
            <summary className="design-button full">
              <FigmaIcon name="camera" darkName="camera-dark" size={20} />
              {addLabel}
            </summary>
            <div className="mt-3">
              <EvidenceForm
                action={addEvidence.bind(null, report.id)}
                idempotencyKey={crypto.randomUUID()}
              />
            </div>
          </details>
        }
      />

      {(!latestReview || latestReview.status === "FAILED") && (
        <ActionButton
          action={reviewReport.bind(null, report.id)}
          label="AI 사진 다시 확인하기"
          pendingLabel="AI가 사진을 검토하는 중입니다"
          variant="secondary"
        />
      )}

      {evidences.length > 0 && (
        <details className="history-details">
          <summary>첨부한 사진 보기 ({evidences.length}장)</summary>
          <div className="mt-3">
            <EvidenceGrid evidences={evidences} />
          </div>
        </details>
      )}

      <div className="screen-actions">
        <Link href={`${base}?step=confirm`} className="design-button primary">
          신고 내용 확인하기
        </Link>
        {needsMore && (
          <Link href={`${base}?step=reason`} className="design-button ghost">
            사진을 더 찍기 어려워요
          </Link>
        )}
      </div>
    </DraftFrame>
  );
}

/** 최초 신고 확정 전 단계 화면의 공통 틀. 모바일은 하단 행동 영역을 화면 아래에 고정한다. */
function DraftFrame({
  back,
  title,
  steps,
  children,
}: {
  back: string;
  title: string;
  steps?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <DesignHeader back={back} title={title} borderless farmerNavActive="reports" />
      <div className="farmer-home-surface draft-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main draft-step">
          {steps && <ReportSteps step={3} />}
          <section className="farmer-page-card farmer-card-mobile-plain draft-step-card">{children}</section>
        </main>
      </div>
    </>
  );
}

function ReportTimeline({
  reportId,
  timeline,
}: {
  reportId: number;
  timeline: Awaited<ReturnType<typeof api.timeline>>;
}) {
  let followUpNumber = 0;
  const entries = timeline.entries.map((entry) => ({
    ...entry,
    title: entry.observation.observationType === "INITIAL" ? "최초 신고" : "추가 기록",
    seq: entry.observation.observationType === "INITIAL" ? 0 : ++followUpNumber,
  }));
  const labels = photoLabels(
    entries.map(({ title, observation }) => ({ prefix: title, evidences: observation.evidences })),
  );

  return (
    <>
      <h2 className="section-heading">날짜별 피해 기록</h2>
      <ol className="history-list" aria-label="피해 기록 타임라인">
        {entries.toReversed().map(({ observation, analyses, title }, idx) => {
          const comparison = analyses.filter(({ agentType }) => agentType === "TEMPORAL").at(-1);
          const review = analyses.filter(({ agentType }) => agentType === "REVIEW").at(-1);
          const isLatest = idx === 0;
          const thumbSrc = observation.evidences[0]?.url ?? "/figma/citrus-stone.png";

          return (
            <li key={observation.id} className={isLatest ? "history-card latest" : "history-card"}>
              <div className="history-card-row">
                <span
                  aria-hidden="true"
                  className={isLatest ? "timeline-dot latest" : "timeline-dot"}
                />
                <span className="report-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbSrc} alt="" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2>
                      {formatShortDate(observation.observedAt)} · {title}
                    </h2>
                    {observation.afterDeadline && <Badge tone="amber">신고 기한 이후</Badge>}
                  </div>
                  <p className="truncate text-[13px] text-[var(--muted)]">
                    {observation.symptoms.length
                      ? observation.symptoms.join(" · ")
                      : observation.description || title}
                  </p>
                  <p
                    className={
                      isLatest
                        ? "text-[12px] font-semibold text-[var(--active)]"
                        : "text-[12px] text-[var(--muted)]"
                    }
                  >
                    농민 추정 {formatArea(observation.estimatedDamageAreaM2)} · 사진{" "}
                    {observation.evidences.length}장
                  </p>
                </div>
                <FigmaIcon name="icon-chevron-muted" size={18} />
              </div>

              {(observation.evidences.length > 0 ||
                comparison ||
                review ||
                observation.description) && (
                <details className="history-details border-t border-[var(--line)] pt-2">
                  <summary>상세 내용 · 사진과 AI 분석 보기</summary>
                  <div className="mt-3 space-y-3">
                    {observation.description && (
                      <p className="text-sm text-[var(--foreground)]">{observation.description}</p>
                    )}
                    <EvidenceGrid evidences={observation.evidences} />
                    {comparison && <TemporalResultView analysis={comparison} labels={labels} />}
                    {review && <ReviewResultView analysis={review} labels={labels} />}
                  </div>
                </details>
              )}

              {observation.observationType === "FOLLOW_UP" &&
                (!comparison || comparison.status === "FAILED") && (
                  <ActionButton
                    action={analyzeObservation.bind(null, observation.id)}
                    label="이전 기록과 비교"
                    pendingLabel="비교하는 중입니다"
                    variant="secondary"
                  />
                )}
            </li>
          );
        })}
      </ol>

      <div className="farmer-mobile-only mt-2 space-y-2.5">
        <Link href={`/reports/${reportId}/observations/new`} className="design-button primary">
          추가 피해 기록하기
        </Link>
        <Link href="/schedule" className="design-button full">
          관찰 일정 확인
        </Link>
      </div>

      <details className="history-details mt-1">
        <summary>재관찰 일정 상세 ({timeline.checkpoints.length}건)</summary>
        <div className="mt-3">
          <Checkpoints reportId={reportId} checkpoints={timeline.checkpoints} />
        </div>
      </details>
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/reports/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <ReportContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

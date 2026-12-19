import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { addEvidence, analyzeObservation, reviewReport, submitReport } from "@/app/actions";
import { api } from "@/app/lib/api";
import { formatArea, formatShortDate } from "@/app/lib/format";
import { disasterLabel, FIELD_LABEL, STATUS_LABEL } from "@/app/lib/labels";
import { getDemoReport } from "@/app/lib/report-page";
import { ActionButton } from "@/app/ui/buttons";
import { Checkpoints } from "@/app/ui/checkpoints";
import { DesignHeader, FarmerNav } from "@/app/ui/design-shell";
import { ReportSteps } from "@/app/ui/report-steps";
import { EvidenceGrid, photoLabels } from "@/app/ui/evidence-grid";
import { EvidenceForm } from "@/app/ui/evidence-form";
import { Badge, Notice, Skeleton } from "@/app/ui/parts";
import { ReviewResultView } from "@/app/ui/review-result";
import { SubmitForm } from "@/app/ui/submit-form";
import { TemporalResultView } from "@/app/ui/temporal-result";

async function ReportContent({ params }: Pick<PageProps<"/reports/[id]">, "params">) {
  const { id } = await params;
  const { report, initialObservation, latestReview, missingFields } = await getDemoReport(id);
  const draft = report.status === "DRAFT";
  const disaster = (await api.disasters()).find(({ id }) => id === report.disasterEventId);
  if (!draft) return (
    <>
      <DesignHeader back="/farmer" title="내 신고 내역" />
      <main className="farmer-width farmer-main">
        <div>
          <h1 className="screen-title">{[report.region, report.cropType].filter(Boolean).join(" ") || "내 신고 내역"}</h1>
          <p className="support-text">{report.reportNumber} · {report.cropType || "작물 미입력"} · {disaster ? disasterLabel(disaster.disasterType) : STATUS_LABEL[report.status]}</p>
        </div>
        <ReportTimeline reportId={report.id} />
      </main>
      <FarmerNav active="reports" />
    </>
  );
  await io();

  return (
    <>
      <DesignHeader outcome title="신고 내용 확인" />
      <main className="farmer-width farmer-main form-main">
        <ReportSteps step={2} />
        <h1 className="screen-title">이 내용으로 신고할까요?</h1>
        <p className="support-text">제출 전 농지, 날짜, 추정 면적을 확인하세요.</p>
        <div className="report-summary">
          <dl>
            <div>
              <dt>농지 · 작물</dt>
              <dd>{[report.location ?? report.region, report.cropType].filter(Boolean).join(" · ") || "미입력"}</dd>
            </div>
            <div>
              <dt>피해 유형 · 날짜</dt>
              <dd>{disaster ? `${disasterLabel(disaster.disasterType)} · ${formatShortDate(disaster.occurredAt)}` : "미확인"}</dd>
            </div>
            <div>
              <dt>농민 추정 피해 면적</dt>
              <dd>{formatArea(report.initialDamageAreaM2)}</dd>
            </div>
            <div>
              <dt>첨부 사진</dt>
              <dd>{initialObservation.evidences.length}장</dd>
            </div>
          </dl>
        </div>
        {missingFields.length > 0 && <Notice>제출 전 {missingFields.map((field) => FIELD_LABEL[field] ?? field).join(", ")} 항목을 입력해 주세요.</Notice>}
        <p className="demo-notice">시연 접수이며 행정기관으로 전송되지 않아요.</p>
        <SubmitForm action={submitReport.bind(null, report.id)} requireReason={initialObservation.evidences.length === 0} />
        <Link href={`/reports/${report.id}/edit`} className="design-button full">피해 정보 수정하기</Link>
        <details className="history-details">
          <summary>사진과 AI 검토 보기</summary>
          <div className="mt-3 space-y-4">
            <EvidenceGrid evidences={initialObservation.evidences} />
            {latestReview && <ReviewResultView analysis={latestReview} labels={photoLabels([{ evidences: initialObservation.evidences }])} />}
            <ActionButton action={reviewReport.bind(null, report.id)} label="AI 검토 요청" pendingLabel="검토하는 중입니다" variant="secondary" />
            <EvidenceForm action={addEvidence.bind(null, report.id)} idempotencyKey={crypto.randomUUID()} />
          </div>
        </details>
      </main>
    </>
  );
}

async function ReportTimeline({ reportId }: { reportId: number }) {
  const timeline = await api.timeline(reportId);
  let followUpNumber = 0;
  const entries = timeline.entries.map((entry) => ({
    ...entry,
    title: entry.observation.observationType === "INITIAL" ? "최초 신고" : `추가 기록 ${++followUpNumber}`,
  }));
  const labels = photoLabels(entries.map(({ title, observation }) => ({ prefix: title, evidences: observation.evidences })));
  return (
    <>
      <ol className="history-list" aria-label="피해 기록 타임라인">
        {entries.toReversed().map(({ observation, analyses, title }) => {
          const comparison = analyses.filter(({ agentType }) => agentType === "TEMPORAL").at(-1);
          const review = analyses.filter(({ agentType }) => agentType === "REVIEW").at(-1);
          return (
            <li key={observation.id} className="history-card">
              <div className="flex flex-wrap items-center gap-2">
                <span className="day-pill">{formatShortDate(observation.observedAt)}</span>
                {observation.afterDeadline && <Badge tone="amber">신고 기한 이후</Badge>}
              </div>
              <h2>{observation.description || observation.symptoms.join(" · ") || title}</h2>
              <p className="support-text">{title} · 사진 {observation.evidences.length}장</p>
              <p className="font-bold">내가 추정한 면적 {formatArea(observation.estimatedDamageAreaM2)}</p>
              {(observation.evidences.length > 0 || comparison || review) && (
                <details className="history-details">
                  <summary>사진과 AI 분석 보기</summary>
                  <div className="mt-3 space-y-3">
                    <EvidenceGrid evidences={observation.evidences} />
                    {comparison && <TemporalResultView analysis={comparison} labels={labels} />}
                    {review && <ReviewResultView analysis={review} labels={labels} />}
                  </div>
                </details>
              )}
              {observation.observationType === "FOLLOW_UP" && (!comparison || comparison.status === "FAILED") && (
                <ActionButton action={analyzeObservation.bind(null, observation.id)} label="이전 기록과 비교" pendingLabel="비교하는 중입니다" variant="secondary" />
              )}
            </li>
          );
        })}
      </ol>
      <Link href={`/reports/${reportId}/observations/new`} className="design-button primary">추가 피해 기록하기</Link>
      <details className="history-details">
        <summary>재관찰 일정</summary>
        <div className="mt-3"><Checkpoints reportId={reportId} checkpoints={timeline.checkpoints} /></div>
      </details>
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]">) {
  return <Suspense fallback={<main className="farmer-width farmer-main"><Skeleton /></main>}><ReportContent params={params} /></Suspense>;
}

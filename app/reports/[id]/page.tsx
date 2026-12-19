import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { addEvidence, analyzeObservation, reviewReport, submitReport, updateReport } from "@/app/actions";
import { api } from "@/app/lib/api";
import { formatArea, formatDateTime } from "@/app/lib/format";
import { FIELD_LABEL, STATUS_LABEL } from "@/app/lib/labels";
import { getDemoReport } from "@/app/lib/report-page";
import { ActionButton } from "@/app/ui/buttons";
import { Checkpoints } from "@/app/ui/checkpoints";
import { DraftEditForm } from "@/app/ui/draft-edit-form";
import { EvidenceGrid, photoLabels } from "@/app/ui/evidence-grid";
import { EvidenceForm } from "@/app/ui/evidence-form";
import { Badge, Notice, Section, Skeleton } from "@/app/ui/parts";
import { ReviewResultView } from "@/app/ui/review-result";
import { SubmitForm } from "@/app/ui/submit-form";
import { TemporalResultView } from "@/app/ui/temporal-result";

async function ReportContent({ params }: Pick<PageProps<"/reports/[id]">, "params">) {
  const { id } = await params;
  const { report, initialObservation, latestReview, missingFields } = await getDemoReport(id);
  const draft = report.status === "DRAFT";
  if (draft) await io();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">{report.reportNumber ?? "신고 초안"}</h1>
        <Badge tone={draft ? "amber" : "green"}>{STATUS_LABEL[report.status]}</Badge>
      </div>
      <Section title="최초 피해 기록">
        <p className="text-sm">{report.location ?? "농지 위치 미입력"} · {report.cropType ?? "작물 미입력"}</p>
        <p className="text-sm">경작 면적 {formatArea(report.cultivationAreaM2)} · 피해 면적(농민 추정) {formatArea(report.initialDamageAreaM2)}</p>
        <p className="text-sm text-stone-600">관찰 시각 {formatDateTime(initialObservation.observedAt)}</p>
        {initialObservation.description && <p>{initialObservation.description}</p>}
        <EvidenceGrid evidences={initialObservation.evidences} />
      </Section>
      {draft && (
        <Section title="신고 내용 수정">
          {missingFields.length > 0 && <Notice>제출 전 {missingFields.map((field) => FIELD_LABEL[field] ?? field).join(", ")} 항목을 입력해 주세요.</Notice>}
          <DraftEditForm action={updateReport.bind(null, report.id)} report={report} initial={initialObservation} />
        </Section>
      )}
      {(draft || latestReview) && (
        <Section title="AI 사진 검토">
          {latestReview && (
            <ReviewResultView analysis={latestReview} labels={photoLabels([{ evidences: initialObservation.evidences }])} />
          )}
          {draft && <ActionButton action={reviewReport.bind(null, report.id)} label="AI 검토 요청" pendingLabel="검토하는 중입니다" variant="secondary" />}
        </Section>
      )}
      {draft ? (
        <>
          <Section title="사진 보강">
            <EvidenceForm action={addEvidence.bind(null, report.id)} idempotencyKey={crypto.randomUUID()} />
          </Section>
          <Section title="신고 제출">
            <SubmitForm action={submitReport.bind(null, report.id)} requireReason={initialObservation.evidences.length === 0} />
          </Section>
        </>
      ) : (
        <Suspense fallback={<Skeleton />}><ReportTimeline reportId={report.id} /></Suspense>
      )}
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
      <Section title="재관찰 일정"><Checkpoints reportId={reportId} checkpoints={timeline.checkpoints} /></Section>
      <Section title="피해 기록 타임라인">
        <Link href={`/reports/${reportId}/observations/new`} className="inline-block rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white">추가 피해 기록</Link>
        <ol className="space-y-4">
          {entries.map(({ observation, analyses, title }) => {
            const comparison = analyses.filter(({ agentType }) => agentType === "TEMPORAL").at(-1);
            return (
              <li key={observation.id} className="space-y-3 rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{title}</h3>
                  {observation.afterDeadline && <Badge tone="amber">신고 기한 이후</Badge>}
                </div>
                <p className="text-sm text-stone-600">{formatDateTime(observation.observedAt)} · 피해 면적(농민 추정) {formatArea(observation.estimatedDamageAreaM2)}</p>
                {observation.symptoms.length > 0 && <p className="text-sm">{observation.symptoms.join(", ")}</p>}
                {observation.description && <p className="text-sm">{observation.description}</p>}
                <EvidenceGrid evidences={observation.evidences} />
                {comparison && <TemporalResultView analysis={comparison} labels={labels} />}
                {observation.observationType === "FOLLOW_UP" && (!comparison || comparison.status === "FAILED") && (
                  <ActionButton action={analyzeObservation.bind(null, observation.id)} label="이전 기록과 비교" pendingLabel="비교하는 중입니다" variant="secondary" />
                )}
              </li>
            );
          })}
        </ol>
      </Section>
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]">) {
  return (
    <>
      <Link href="/" className="text-sm font-semibold text-emerald-800 underline">내 신고 목록</Link>
      <Suspense fallback={<Skeleton />}><ReportContent params={params} /></Suspense>
    </>
  );
}

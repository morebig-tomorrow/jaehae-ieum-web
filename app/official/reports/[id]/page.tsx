import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, api } from "@/app/lib/api";
import { formatArea, formatDamageQuantity, formatDateTime, formatShortDate } from "@/app/lib/format";
import { reportDamageDraft } from "@/app/lib/report-damage-draft";
import { STATUS_LABEL } from "@/app/lib/labels";
import { EvidenceGrid, photoLabels } from "@/app/ui/evidence-grid";
import { Findings } from "@/app/ui/findings";
import { Skeleton } from "@/app/ui/parts";
import { PHOTO_DAMAGE_STYLE, photoDamageFindings, photoDamageStatus } from "@/app/lib/photo-damage";
import { KrdsStepper } from "../../krds-stepper";
import { OfficialSidebar } from "../../official-sidebar";
import { CaseWorkflow } from "../../case-workflow";
import { InspectionDocumentView } from "../../inspection-document";

const ACTIVE_STEP = {
  SUBMITTED: 2,
  ASSIGNED: 3,
  IN_PROGRESS: 3,
  INSPECTED: 4,
  CONFIRMED: 4,
} as const;

async function SubmittedReport({ params, searchParams }: PageProps<"/official/reports/[id]">) {
  const [{ id }, { view, supplementId, observationId }] = await Promise.all([params, searchParams]);
  const reportId = Number(id);
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(reportId) || reportId < 1) notFound();

  const detail = await api.report(reportId).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const { report, initialObservation, latestReview } = detail;
  if (report.status === "DRAFT") notFound();
  if (view === "ledger" || view === "ledger-edit" || view === "ledger-confirm") {
    return <InspectionDocumentView report={report} view={view} />;
  }

  const timeline = await api.timeline(reportId).catch(() => null);
  if (view === "compare" || view === "review" || view === "result" || view === "plan") {
    return <CaseWorkflow detail={detail} timeline={timeline} view={view}
      supplementId={typeof supplementId === "string" ? supplementId : undefined}
      observationId={typeof observationId === "string" ? observationId : undefined} />;
  }
  const observations = timeline?.entries.map(({ observation }) => observation) ?? [initialObservation];
  const followUp = observations.findLast(({ observationType }) => observationType === "FOLLOW_UP");
  const { evidences, description, symptoms } = initialObservation;
  const findings = photoDamageFindings(latestReview, evidences);
  const estimate = PHOTO_DAMAGE_STYLE[photoDamageStatus(findings)];
  const submittedDescription = description?.trim() ?? reportDamageDraft(findings);

  return (
    <article className="space-y-5">
      <header className="official-title-block">
        <h1>{report.reportNumber}</h1>
        <p>{[report.region, report.cropType, report.location].filter(Boolean).join(" · ")}</p>
      </header>
      <KrdsStepper activeStep={ACTIVE_STEP[report.status]} />
      <p className="flex flex-wrap items-center gap-3 text-sm text-[var(--krds-muted)]">
        <span className="krds-pill blue">{STATUS_LABEL[report.status]}</span>
        <span>{formatDateTime(report.reportedAt)} 제출</span>
      </p>
      <dl className="kpi-grid kpi-grid-3">
        <div className="kpi-card">
          <dt className="kpi-label">전체 경작 면적</dt>
          <dd className="kpi-value">{formatArea(report.cultivationAreaM2)}</dd>
        </div>
        <div className="kpi-card">
          <dt className="kpi-label">최초 신고인 추정 면적</dt>
          <dd className="kpi-value">{formatArea(report.initialDamageAreaM2)}</dd>
        </div>
        <div className="kpi-card">
          <dt className="kpi-label">추가 신고인 추정 면적</dt>
          <dd className="kpi-value">{formatArea(followUp?.estimatedDamageAreaM2)}</dd>
        </div>
      </dl>
      <section className="space-y-2" aria-label="기록 연표">
        <h2 className="section-heading">기록 연표</h2>
        {!timeline && <p className="support-text">추가 관찰 기록을 불러오지 못했습니다.</p>}
        <div className="krds-table-wrap">
          <table className="krds-table">
            <thead>
              <tr><th>날짜</th><th>단계</th><th>보인 변화</th><th>증거</th><th>추정 면적</th></tr>
            </thead>
            <tbody>
              {observations.map((observation) => (
                <tr key={observation.id}>
                  <td>{formatShortDate(observation.observedAt ?? observation.submittedAt)}</td>
                  <td>{observation.observationType === "INITIAL" ? "최초 신고" : (
                    <Link href={`?view=compare&observationId=${observation.id}`} className="font-semibold text-[var(--krds-blue-dark)] hover:underline">추가 관찰</Link>
                  )}</td>
                  <td>{observation.symptoms.join(" · ") || observation.description || "미확인"}</td>
                  <td>사진 {observation.evidences.length}장</td>
                  <td>{formatArea(observation.estimatedDamageAreaM2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="flex flex-wrap gap-2">
        <Link href="?view=compare" className="design-button blue-primary">사진과 변화 비교하기</Link>
        <Link href="?view=plan" className="design-button blue-outline">조사 계획 열기</Link>
        {(report.status === "INSPECTED" || report.status === "CONFIRMED") &&
          <Link href="?view=ledger" className="design-button blue-outline">조사대장 열기</Link>}
      </div>
      <div className="report-summary">
        <dl>
          <div><dt>농지 위치</dt><dd>{report.location ?? "미확인"}</dd></div>
          <div><dt>작물</dt><dd>{report.cropType ?? "미확인"}</dd></div>
          {(report.damageItems ?? []).map((item) => (
            <div key={item.itemNo}>
              <dt>{item.itemNo}. {item.facilityName}</dt>
              <dd>총 {formatArea(item.totalAreaM2)} · 신고 피해물량 {formatDamageQuantity(item.reportedQuantity)}</dd>
            </div>
          ))}
          {submittedDescription && (
            <div>
              <dt>{description?.trim() ? "신고자 설명" : "피해 설명 (AI 사진 관찰)"}</dt>
              <dd className="whitespace-pre-wrap break-words">{submittedDescription}</dd>
            </div>
          )}
          {symptoms.length > 0 && <div><dt>신고자가 기록한 증상</dt><dd>{symptoms.join(" · ")}</dd></div>}
        </dl>
      </div>
      <section className="space-y-2" aria-label="AI 사진 피해 추정">
        <h2 className="section-heading">AI 사진 피해 추정</h2>
        <p className="font-semibold" style={{ color: estimate.color }}>{estimate.label}</p>
        {findings.length > 0 ? (
          <Findings findings={findings} labels={photoLabels([{ evidences }])} />
        ) : (
          <p className="support-text">피해 징후를 판단할 수 있는 AI 사진 결과가 없습니다.</p>
        )}
      </section>
      <section className="space-y-2" aria-label="첨부 사진">
        <h2 className="section-heading">첨부 사진</h2>
        <EvidenceGrid evidences={evidences} />
      </section>
    </article>
  );
}

export default function Page({ params, searchParams }: PageProps<"/official/reports/[id]">) {
  return (
    <div className="official-shell">
      <OfficialSidebar activeNav="reports" />
      <main className="official-main">
        <header className="official-topbar">
          <p className="official-breadcrumb">홈 &gt; 행정 업무 &gt; <Link href="/official?view=reports" className="hover:underline">신고 목록</Link> &gt; 신고 상세</p>
          <span className="official-env-badge">서귀포시 감귤유통과</span>
        </header>
        <Suspense fallback={<Skeleton />}>
          <SubmittedReport params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

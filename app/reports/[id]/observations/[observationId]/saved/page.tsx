import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { formatArea, formatShortDate } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader } from "@/app/ui/design-shell";
import { Skeleton } from "@/app/ui/parts";

type SavedPageProps = PageProps<"/reports/[id]/observations/[observationId]/saved">;

async function SavedObservation({ params }: Pick<SavedPageProps, "params">) {
  const { id, observationId } = await params;
  const { report } = await getDemoReport(id);
  const timeline = await api.timeline(report.id);
  const entry = timeline.entries.find(({ observation }) => (
    observation.observationType === "FOLLOW_UP" && String(observation.id) === observationId
  ));
  if (!entry) notFound();

  const { observation, analyses } = entry;
  const comparison = analyses.findLast(({ agentType }) => agentType === "TEMPORAL");
  const recommended = comparison?.result && "supplement_recommended" in comparison.result
    && comparison.result.supplement_recommended;

  return (
    <>
      <DesignHeader outcome title="추가 기록 결과" />
      <main className="farmer-width farmer-main">
        <p className="outcome-badge">✓ 저장 완료</p>
        <h1 className="screen-title">추가 기록을 남겼어요</h1>
        <p className="support-text">{formatShortDate(report.reportedAt)} 신고에 {formatShortDate(observation.observedAt)} 기록을 연결했어요.</p>
        <div className="report-summary observation-card">
          <h2>{[report.region, report.cropType].filter(Boolean).join(" · ") || "피해 기록"}</h2>
          <p className="my-2 font-bold">{report.reportNumber} · {recommended ? "보완 검토 권고" : "기록 완료"}</p>
          <p className="support-text">농민 추정 {formatArea(observation.estimatedDamageAreaM2)} · 사진 {observation.evidences.length}장</p>
        </div>
        <p className="support-text">처음 신고한 내용과 추가 기록을 나란히 확인할 수 있어요.</p>
        <Link className="design-button primary" href={`/reports/${report.id}`}>날짜별 피해 기록 보기</Link>
      </main>
    </>
  );
}

export default function Page({ params }: SavedPageProps) {
  return <Suspense fallback={<main className="farmer-width farmer-main"><Skeleton /></main>}><SavedObservation params={params} /></Suspense>;
}

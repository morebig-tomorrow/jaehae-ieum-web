import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, api } from "@/app/lib/api";
import { formatArea, formatDamageQuantity, formatDateTime } from "@/app/lib/format";
import { STATUS_LABEL } from "@/app/lib/labels";
import { EvidenceGrid, photoLabels } from "@/app/ui/evidence-grid";
import { Findings } from "@/app/ui/findings";
import { Skeleton } from "@/app/ui/parts";
import { PHOTO_DAMAGE_STYLE, photoDamageFindings, photoDamageStatus } from "@/app/lib/photo-damage";

async function SubmittedReport({ params }: Pick<PageProps<"/official/reports/[id]">, "params">) {
  const { id } = await params;
  const reportId = Number(id);
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(reportId) || reportId < 1) notFound();

  const detail = await api.report(reportId).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const { report, initialObservation, latestReview } = detail;
  if (report.status === "DRAFT") notFound();

  const { evidences, description, symptoms } = initialObservation;
  const findings = photoDamageFindings(latestReview, evidences);
  const estimate = PHOTO_DAMAGE_STYLE[photoDamageStatus(findings)];

  return (
    <article className="space-y-5">
      <header className="official-title-block">
        <h1>{report.reportNumber}</h1>
        <p>{STATUS_LABEL[report.status]} · {formatDateTime(report.reportedAt)} 제출</p>
      </header>
      <div className="report-summary">
        <dl>
          <div><dt>농지 위치</dt><dd>{report.location ?? "미확인"}</dd></div>
          <div><dt>작물</dt><dd>{report.cropType ?? "미확인"}</dd></div>
          <div><dt>경작 면적</dt><dd>{formatArea(report.cultivationAreaM2)}</dd></div>
          <div><dt>농민 추정 피해 면적</dt><dd>{formatArea(report.initialDamageAreaM2)}</dd></div>
          {(report.damageItems ?? []).map((item) => (
            <div key={item.itemNo}>
              <dt>{item.itemNo}. {item.facilityName}</dt>
              <dd>총 {formatArea(item.totalAreaM2)} · 신고 피해물량 {formatDamageQuantity(item.reportedQuantity)}</dd>
            </div>
          ))}
          {description && <div><dt>농민 설명</dt><dd>{description}</dd></div>}
          {symptoms.length > 0 && <div><dt>농민이 기록한 증상</dt><dd>{symptoms.join(" · ")}</dd></div>}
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

export default function Page({ params }: PageProps<"/official/reports/[id]">) {
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-5 py-8">
      <Link href="/official" className="design-button ghost">공무원 화면으로 돌아가기</Link>
      <Suspense fallback={<Skeleton />}>
        <SubmittedReport params={params} />
      </Suspense>
    </main>
  );
}

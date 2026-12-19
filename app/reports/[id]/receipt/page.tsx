import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader } from "@/app/ui/design-shell";
import { Skeleton } from "@/app/ui/parts";
import { ReportSteps } from "@/app/ui/report-steps";

async function Receipt({ params }: Pick<PageProps<"/reports/[id]/receipt">, "params">) {
  const { id } = await params;
  const { report } = await getDemoReport(id);
  if (report.status === "DRAFT" || !report.reportNumber) redirect(`/reports/${report.id}`);

  return (
    <>
      <DesignHeader outcome title="신고 접수" />
      <main className="farmer-width farmer-main">
        <ReportSteps step={3} />
        <p className="outcome-badge">✓ 접수 완료</p>
        <h1 className="screen-title">시연 신고를 접수했어요</h1>
        <p className="support-text">신고 번호로 처리 상태를 확인할 수 있어요.</p>
        <div className="report-summary receipt-card">
          <p className="support-text">신고 번호</p>
          <p className="mt-1 text-2xl font-bold">{report.reportNumber}</p>
        </div>
        <h2>다음 단계</h2>
        <p className="support-text">담당자 검토 후 조사 일정을 확인하세요.</p>
        <Link className="design-button primary" href={`/reports/${report.id}`}>신고 내역 확인하기</Link>
      </main>
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]/receipt">) {
  return <Suspense fallback={<main className="farmer-width farmer-main"><Skeleton /></main>}><Receipt params={params} /></Suspense>;
}

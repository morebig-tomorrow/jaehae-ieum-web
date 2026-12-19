import { redirect } from "next/navigation";
import { Suspense } from "react";
import { updateReport } from "@/app/actions";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader } from "@/app/ui/design-shell";
import { DraftEditForm } from "@/app/ui/draft-edit-form";
import { Skeleton } from "@/app/ui/parts";
import { ReportSteps } from "@/app/ui/report-steps";

async function EditReport({ params }: Pick<PageProps<"/reports/[id]/edit">, "params">) {
  const { id } = await params;
  const { report, initialObservation } = await getDemoReport(id);
  if (report.status !== "DRAFT") redirect(`/reports/${report.id}`);

  return (
    <>
      <DesignHeader back={`/reports/${report.id}`} title="새 피해 신고" />
      <main className="farmer-width farmer-main form-main">
        <h1 className="screen-title">피해 정보를 입력해요</h1>
        <ReportSteps step={1} />
        <DraftEditForm action={updateReport.bind(null, report.id)} report={report} initial={initialObservation} />
      </main>
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]/edit">) {
  return <Suspense fallback={<main className="farmer-width farmer-main"><Skeleton /></main>}><EditReport params={params} /></Suspense>;
}

import { redirect } from "next/navigation";
import { Suspense } from "react";
import { updateReport } from "@/app/actions";
import { api } from "@/app/lib/api";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader } from "@/app/ui/design-shell";
import { DraftEditForm } from "@/app/ui/draft-edit-form";
import { Skeleton } from "@/app/ui/parts";
import { ReportSteps } from "@/app/ui/report-steps";

async function EditReport({ params }: Pick<PageProps<"/reports/[id]/edit">, "params">) {
  const { id } = await params;
  const { report, initialObservation } = await getDemoReport(id);
  if (report.status !== "DRAFT") redirect(`/reports/${report.id}`);
  const disasters = await api.disasters().catch(() => []);
  const disaster = disasters.find((d) => d.id === report.disasterEventId);

  return (
    <>
      <DesignHeader
        back={`/reports/${report.id}`}
        title="피해 정보 수정"
        borderless
        farmerNavActive="reports"
      />
      <div className="farmer-home-surface farmer-plain with-fixed-actions">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main">
          <ReportSteps step={1} />
          <div className="mx-auto w-full max-w-[640px]">
            <section className="farmer-page-card farmer-card-mobile-plain">
              <div>
                <h1 className="screen-title">피해 정보를 수정해요</h1>
                <p className="support-text">수정한 내용은 제출 전 확인 화면에 바로 반영돼요.</p>
              </div>
              <DraftEditForm
                action={updateReport.bind(null, report.id)}
                report={report}
                initial={initialObservation}
                disasterType={disaster?.disasterType}
              />
            </section>
          </div>
        </main>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <EditReport params={params} />
    </Suspense>
  );
}

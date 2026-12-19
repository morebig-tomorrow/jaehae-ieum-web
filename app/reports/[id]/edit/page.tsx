import { redirect } from "next/navigation";
import { Suspense } from "react";
import { updateReport } from "@/app/actions";
import { api } from "@/app/lib/api";
import { DEMO_FARMER_LABEL } from "@/app/lib/demo";
import { formatShortDate } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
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
          <div className="ax-two-col">
            <section className="ax-panel">
              <div>
                <h1 className="screen-title">기본정보 · 피해자·신고자</h1>
                <p className="support-text">등록된 기본정보와 입력한 피해 내용을 확인해 주세요.</p>
              </div>
              <div className="report-summary">
                <dl>
                  <div><dt>재해명</dt><dd>{disaster?.name ?? "미확인"}</dd></div>
                  <div><dt>피해 발생일</dt><dd>{formatShortDate(disaster?.occurredAt)}</dd></div>
                  <div><dt>신고인</dt><dd>{DEMO_FARMER_LABEL}</dd></div>
                  <div><dt>등록된 농지</dt><dd>{report.location ?? "미확인"}</dd></div>
                  <div><dt>첨부 사진</dt><dd>{initialObservation.evidences.length}장</dd></div>
                </dl>
              </div>
            </section>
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
      <FarmerPcFooter />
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

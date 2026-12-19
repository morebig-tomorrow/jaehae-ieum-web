import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatDateTime } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { Skeleton } from "@/app/ui/parts";

async function Receipt({ params }: Pick<PageProps<"/reports/[id]/receipt">, "params">) {
  const { id } = await params;
  const { report } = await getDemoReport(id);
  if (report.status === "DRAFT" || !report.reportNumber) redirect(`/reports/${report.id}`);

  return (
    <>
      <DesignHeader back="/farmer" title="신고 접수 결과" borderless farmerNavActive="reports" />
      <div className="farmer-home-surface farmer-plain">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <div className="mx-auto w-full max-w-[560px]">
            <section className="farmer-page-card farmer-card-mobile-plain gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <FigmaIcon name="2d-check-complete" size={36} />
                  <h1 className="screen-title">피해 신고가 접수됐어요</h1>
                </div>
                <p className="support-text">담당자가 신고 내용과 첨부 자료를 확인해요.</p>
              </div>

              <dl className="space-y-3 rounded-2xl bg-[var(--fill)] p-4">
                <div>
                  <dt className="text-sm text-[var(--muted)]">신고번호</dt>
                  <dd className="mt-1 break-words text-[23px] font-bold tracking-tight">{report.reportNumber}</dd>
                </div>
                {report.reportedAt && (
                  <div className="flex flex-wrap justify-between gap-1 border-t border-[var(--line)] pt-3 text-sm">
                    <dt className="text-[var(--muted)]">제출 일시</dt>
                    <dd className="font-semibold">{formatDateTime(report.reportedAt)}</dd>
                  </div>
                )}
              </dl>

              <div className="grid gap-2">
                <Link className="design-button primary" href={`/reports/${report.id}`}>
                  신고 내역 보기
                </Link>
                <Link className="design-button ghost" href="/farmer">
                  홈으로 돌아가기
                </Link>
              </div>
            </section>
          </div>
        </main>
      </div>
      <FarmerPcFooter />
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]/receipt">) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <Receipt params={params} />
    </Suspense>
  );
}

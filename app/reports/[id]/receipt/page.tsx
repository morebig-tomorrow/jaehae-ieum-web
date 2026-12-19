import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { formatArea, formatShortDate } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { Skeleton } from "@/app/ui/parts";
import { ReportManageActions } from "@/app/ui/report-manage-actions";

async function Receipt({ params }: Pick<PageProps<"/reports/[id]/receipt">, "params">) {
  const { id } = await params;
  const { report } = await getDemoReport(id);
  if (report.status === "DRAFT" || !report.reportNumber) redirect(`/reports/${report.id}`);

  const timeline = await api.timeline(report.id).catch(() => null);
  const checkpoints = timeline?.checkpoints ?? [];

  return (
    <>
      <DesignHeader back="/farmer" title="신고 접수 결과" borderless farmerNavActive="reports" />
      <div className="farmer-home-surface farmer-plain with-fixed-actions">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <div className="mx-auto w-full max-w-[560px]">
            <section className="farmer-page-card farmer-card-mobile-plain">
              <FigmaIcon name="2d-check-complete" size={48} />
              <div>
                <h1 className="screen-title">피해 신고가 접수됐어요</h1>
                <p className="support-text">신고번호로 내역과 진행 상황을 확인하세요.</p>
              </div>

              <div className="report-summary">
                <p className="text-[13px] text-[var(--muted)]">신고번호</p>
                <p className="mt-1 text-[24px] font-bold tracking-tight text-[var(--foreground)]">
                  {report.reportNumber}
                </p>
              </div>

              <section className="space-y-3">
                <h2 className="section-heading">다음에 확인할 일</h2>
                {checkpoints.length > 0 ? (
                  <ul className="space-y-2.5">
                    {checkpoints.map((cp) => (
                      <li key={cp.dayNumber}>
                        <Link href={`/schedule/${cp.dayNumber}?reportId=${report.id}`} className="schedule-card bg-[var(--fill)]">
                          <FigmaIcon name="2d-calendar" size={40} />
                          <span className="min-w-0 flex-1">
                            <strong className="block text-[16px] font-bold text-[var(--foreground)]">
                              {formatShortDate(cp.dueDate)} · {cp.dayNumber}일 차
                            </strong>
                            <span className="block text-[13px] text-[var(--muted)]">{cp.tasks}</span>
                            <span className="block text-[12px] text-[var(--subtle)]">관찰 일정</span>
                          </span>
                          <FigmaIcon name="icon-chevron-muted" size={18} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="support-text">담당자 검토 후 조사 일정을 확인하세요.</p>
                )}
              </section>

              <ReportManageActions
                reportId={report.id}
                reportNumber={report.reportNumber}
                title={[report.region, report.cropType || "작물"].filter(Boolean).join(" ")}
                summary={`최초 신고 ${formatArea(report.initialDamageAreaM2)}`}
                canManage={report.status === "SUBMITTED"}
              />

              <div className="fixed-actions">
                <Link className="design-button primary" href={`/reports/${report.id}`}>
                  신고 내역 보기
                </Link>
                <Link
                  className="design-button full border border-dashed border-[var(--peach-border)] bg-[var(--peach-bg)] text-[var(--active)]"
                  href="/reports/new"
                >
                  + 다른 피해 내용 추가 등록 (최대 10건)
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

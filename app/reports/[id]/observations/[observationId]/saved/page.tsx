import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { formatArea, formatShortDate } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { Skeleton } from "@/app/ui/parts";

type SavedPageProps = PageProps<"/reports/[id]/observations/[observationId]/saved">;

async function SavedObservation({ params }: Pick<SavedPageProps, "params">) {
  const { id, observationId } = await params;
  const { report } = await getDemoReport(id);
  const timeline = await api.timeline(report.id);
  const entry = timeline.entries.find(
    ({ observation }) =>
      observation.observationType === "FOLLOW_UP" && String(observation.id) === observationId,
  );
  if (!entry) notFound();

  const { observation } = entry;

  return (
    <>
      <DesignHeader
        back={`/reports/${report.id}`}
        title="추가 기록 결과"
        borderless
        farmerNavActive="schedule"
      />
      <div className="farmer-home-surface farmer-plain with-fixed-actions">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <div className="mx-auto w-full max-w-[540px]">
            <section className="farmer-page-card farmer-card-mobile-plain">
              <FigmaIcon name="2d-check-complete" size={48} />
              <div>
                <h1 className="screen-title">추가 기록을 남겼어요</h1>
                <p className="support-text">
                  {formatShortDate(report.reportedAt)} 신고에 {formatShortDate(observation.observedAt)} 기록을
                  연결했어요.
                </p>
              </div>

              <div className="report-summary">
                <dl>
                  <div>
                    <dt>신고번호</dt>
                    <dd>{report.reportNumber ?? `#${report.id}`}</dd>
                  </div>
                  <div>
                    <dt>신고자 추정 면적</dt>
                    <dd>{formatArea(observation.estimatedDamageAreaM2)}</dd>
                  </div>
                  <div>
                    <dt>추가 사진</dt>
                    <dd>{observation.evidences.length}장</dd>
                  </div>
                </dl>
              </div>

              <div className="callout-amber">
                <div className="callout-amber-title">
                  <FigmaIcon name="2d-notice-warn" size={22} />
                  담당자가 자료를 검토해요
                </div>
                <p>관찰 기록으로 보관됐어요. 공식 보완 접수는 관할 담당자가 확인합니다.</p>
              </div>

              <div className="fixed-actions">
                <Link className="design-button primary" href={`/reports/${report.id}`}>
                  날짜별 기록 보기
                </Link>
                <Link
                  className="design-button full border border-dashed border-[var(--peach-border)] bg-[var(--peach-bg)] text-[var(--active)]"
                  href="/reports/new"
                >
                  + 다른 피해 내용 추가 (최대 10건)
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

export default function Page({ params }: SavedPageProps) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <SavedObservation params={params} />
    </Suspense>
  );
}

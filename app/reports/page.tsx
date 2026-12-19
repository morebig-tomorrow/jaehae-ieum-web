import Link from "next/link";
import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { disasterLabel } from "../lib/labels";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { Skeleton } from "../ui/parts";
import { ReportList } from "../ui/report-list";

async function Reports() {
  const [reports, disasters] = await Promise.all([api.myReports(DEMO_FARMER_ID), api.disasters()]);
  const disaster = disasters.find(({ id }) => id === reports[0]?.disasterEventId);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="count-chip">신고 {reports.length} / 10건</span>
        <Link href="/benefits" className="text-[13px] font-bold text-[var(--accent)] hover:underline">
          예상 피해보상 · 지원 안내 →
        </Link>
      </div>
      <ReportList
        reports={reports}
        statusTone="green"
        disasterName={disaster ? disasterLabel(disaster.disasterType) : undefined}
      />
      <Link
        href="/reports/new"
        className="design-button full border border-dashed border-[var(--peach-border)] bg-[var(--peach-bg)] text-[var(--active)]"
      >
        + 새 피해 내용 추가하기 ({reports.length} / 10건)
      </Link>
    </>
  );
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="내 신고" borderless farmerNavActive="reports" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <div className="farmer-page-card farmer-card-mobile-plain">
            <div>
              <h1 className="screen-title">내가 남긴 신고</h1>
              <p className="support-text">
                신고를 선택해 지난 기록과 처리 상태를 확인하세요. 농가당 최대 10건까지 추가할 수 있어요.
              </p>
            </div>
            <Suspense fallback={<Skeleton />}>
              <Reports />
            </Suspense>
          </div>
        </main>
      </div>
      <FarmerPcFooter />
      <FarmerNav active="reports" />
    </>
  );
}

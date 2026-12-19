import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { DesignHeader, FarmerNav } from "../ui/design-shell";
import { Skeleton } from "../ui/parts";
import { ReportList } from "../ui/report-list";

async function Reports() {
  const reports = await api.myReports(DEMO_FARMER_ID);
  return (
    <>
      <span className="count-chip">신고 {reports.length}건</span>
      <ReportList reports={reports} statusTone="green" />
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
              <p className="support-text">신고를 선택해 지난 기록과 처리 상태를 확인하세요.</p>
            </div>
            <Suspense fallback={<Skeleton />}>
              <Reports />
            </Suspense>
          </div>
        </main>
      </div>
      <FarmerNav active="reports" />
    </>
  );
}

import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { DesignHeader, FarmerNav } from "../ui/design-shell";
import { Skeleton } from "../ui/parts";
import { ReportList } from "../ui/report-list";

async function Reports() {
  return <ReportList reports={await api.myReports(DEMO_FARMER_ID)} />;
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="내 신고 내역" />
      <main className="farmer-width farmer-main">
        <h1 className="screen-title">신고 내역</h1>
        <Suspense fallback={<Skeleton />}><Reports /></Suspense>
      </main>
      <FarmerNav active="reports" />
    </>
  );
}

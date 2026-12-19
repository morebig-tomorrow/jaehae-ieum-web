import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { disasterLabel } from "../lib/labels";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { Skeleton } from "../ui/parts";
import { ReportsWorkspace, type ReportWithTimeline } from "./reports-workspace";

async function Reports() {
  const [reports, disasters] = await Promise.all([api.myReports(DEMO_FARMER_ID), api.disasters()]);
  const disasterById = new Map(disasters.map((d) => [d.id, disasterLabel(d.disasterType)]));
  const items: ReportWithTimeline[] = await Promise.all(
    reports.map(async (report) => ({
      report,
      timeline:
        report.status === "DRAFT" ? null : await api.timeline(report.id).catch(() => null),
      disasterName: disasterById.get(report.disasterEventId),
    })),
  );
  const defaultDisasterName = reports[0] ? disasterById.get(reports[0].disasterEventId) : undefined;
  return <ReportsWorkspace items={items} defaultDisasterName={defaultDisasterName} />;
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="내 신고" borderless farmerNavActive="reports" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <Suspense fallback={<Skeleton />}>
            <Reports />
          </Suspense>
        </main>
      </div>
      <FarmerPcFooter />
      <FarmerNav active="reports" />
    </>
  );
}

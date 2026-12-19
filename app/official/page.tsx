import { Suspense } from "react";
import { api } from "../lib/api";
import { Skeleton } from "../ui/parts";
import { OfficialWorkspace, VIRTUAL_FARMER_PREFIX } from "./official-workspace";

async function OfficialLoader() {
  const [reports, teams] = await Promise.all([
    api.reports().catch(() => []),
    api.teams().catch(() => []),
  ]);
  // 가상 신고(seed)에는 보완 요청이 없으므로 실제로 들어온 신고만 보완 상태를 묻는다.
  const real = reports.filter((r) => !r.farmerId.startsWith(VIRTUAL_FARMER_PREFIX));
  const supplements = (
    await Promise.all(real.map((r) => api.supplements(r.id).catch(() => [])))
  ).flat();
  const pendingSupplementReportIds = supplements
    .filter((s) => s.reviewStatus === "PENDING")
    .map((s) => s.reportId);
  return (
    <OfficialWorkspace
      liveReports={reports}
      teams={teams}
      pendingSupplementReportIds={pendingSupplementReportIds}
    />
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <Skeleton lines={5} />
        </div>
      }
    >
      <OfficialLoader />
    </Suspense>
  );
}

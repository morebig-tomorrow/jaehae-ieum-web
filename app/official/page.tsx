import { Suspense } from "react";
import { api } from "../lib/api";
import { photoDamageFindings, photoDamageStatus } from "../lib/photo-damage";
import { Skeleton } from "../ui/parts";
import { officialNavItems } from "./official-sidebar";
import { OfficialWorkspace, VIRTUAL_FARMER_PREFIX } from "./official-workspace";

async function OfficialLoader({ searchParams }: Pick<PageProps<"/official">, "searchParams">) {
  const [reports, teams, disasters, { view }] = await Promise.all([
    api.reports().catch(() => []),
    api.teams().catch(() => []),
    api.disasters().catch(() => []),
    searchParams,
  ]);
  const initialView = officialNavItems.find(({ target }) => target === view)?.target;
  // 가상 신고(seed)에는 보완 요청이 없으므로 실제로 들어온 신고만 보완 상태를 묻는다.
  const real = reports.filter((r) => !r.farmerId.startsWith(VIRTUAL_FARMER_PREFIX));
  const cases = await Promise.all(real.map(async (report) => {
    const [supplements, detail] = await Promise.all([
      api.supplements(report.id).catch(() => []),
      api.report(report.id).catch(() => null),
    ]);
    const findings = detail ? photoDamageFindings(detail.latestReview, detail.initialObservation.evidences) : [];
    return {
      reportId: report.id,
      pending: supplements.some((item) => item.reviewStatus === "PENDING"),
      photoDamage: {
        status: photoDamageStatus(findings),
        symptoms: Array.from(new Set(findings.map(({ phenomenon }) => phenomenon))).join(" · "),
      },
    };
  }));
  const pendingSupplementReportIds = cases.filter(({ pending }) => pending).map(({ reportId }) => reportId);
  const photoDamageByReport = Object.fromEntries(cases.map(({ reportId, photoDamage }) => [reportId, photoDamage]));
  return (
    <OfficialWorkspace
      key={initialView}
      initialView={initialView}
      liveReports={reports}
      teams={teams}
      disasters={disasters}
      photoDamageByReport={photoDamageByReport}
      pendingSupplementReportIds={pendingSupplementReportIds}
    />
  );
}

export default function Page({ searchParams }: PageProps<"/official">) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <Skeleton lines={5} />
        </div>
      }
    >
      <OfficialLoader searchParams={searchParams} />
    </Suspense>
  );
}

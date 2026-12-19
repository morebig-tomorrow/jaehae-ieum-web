import { Suspense } from "react";

import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { Skeleton } from "../ui/parts";
import { type BenefitReportOption, BenefitsView } from "./benefits-view";

async function BenefitsContent() {
  const reports = await api.myReports(DEMO_FARMER_ID).catch(() => []);
  const submitted = reports.filter(({ status }) => status !== "DRAFT");
  const primary = submitted[0] ?? reports[0];
  const primaryTimeline = primary ? await api.timeline(primary.id).catch(() => null) : null;
  const primaryLatestArea =
    primaryTimeline?.entries
      .toReversed()
      .find(({ observation }) => observation.estimatedDamageAreaM2 != null)
      ?.observation.estimatedDamageAreaM2 ??
    primary?.initialDamageAreaM2 ??
    1800;

  const options: BenefitReportOption[] =
    reports.length > 0
      ? reports.slice(0, 5).map((item, idx) => ({
          id: item.id,
          label: `피해 ${idx + 1}`,
          region: item.region ?? "남원읍",
          cropType: item.cropType ?? "노지감귤",
          damageAreaM2:
            idx === 0 ? primaryLatestArea : (item.initialDamageAreaM2 ?? 650),
          cultivationAreaM2: item.cultivationAreaM2 ?? (idx === 0 ? 3300 : 1650),
        }))
      : [
          {
            id: 1,
            label: "피해 1",
            region: "남원읍",
            cropType: "노지감귤",
            damageAreaM2: 1800,
            cultivationAreaM2: 3300,
          },
        ];

  return <BenefitsView options={options} />;
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="예상 피해보상 · 지원 안내" farmerNavActive="benefits" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <Suspense fallback={<Skeleton />}>
            <BenefitsContent />
          </Suspense>
        </main>
      </div>
      <FarmerPcFooter />
      <FarmerNav active="benefits" />
    </>
  );
}

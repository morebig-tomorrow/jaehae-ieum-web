import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { Skeleton } from "../ui/parts";
import { OfficialWorkspace } from "./official-workspace";

async function OfficialLoader() {
  const reports = await api.myReports(DEMO_FARMER_ID).catch(() => []);
  return <OfficialWorkspace liveReports={reports} />;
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

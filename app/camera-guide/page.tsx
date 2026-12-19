import { Suspense } from "react";

import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { Skeleton } from "../ui/parts";
import { RealtimeCameraGuide } from "./realtime-camera-guide";

async function CameraGuideContent({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  const safeReturnTo =
    returnTo && returnTo.startsWith("/") ? returnTo : "/reports/new#guided-photos";

  return (
    <>
      <DesignHeader back={safeReturnTo} title="AI 촬영 가이드 · 즉시 분석" farmerNavActive="reports" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <RealtimeCameraGuide returnTo={safeReturnTo} />
        </main>
      </div>
      <FarmerPcFooter />
      <FarmerNav active="reports" />
    </>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <>
          <DesignHeader back="/reports/new" title="AI 촬영 가이드 · 즉시 분석" farmerNavActive="reports" />
          <div className="farmer-home-surface">
            <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
              <Skeleton />
            </main>
          </div>
          <FarmerPcFooter />
          <FarmerNav active="reports" />
        </>
      }
    >
      <CameraGuideContent searchParams={searchParams} />
    </Suspense>
  );
}

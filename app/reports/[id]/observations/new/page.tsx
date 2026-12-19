import { redirect } from "next/navigation";
import { Suspense } from "react";

async function RedirectToReport({
  params,
}: Pick<PageProps<"/reports/[id]/observations/new">, "params">) {
  const { id } = await params;
  redirect(`/reports/${id}`);
  return null;
}

/** 추가 피해 기록 화면은 Figma(88:87)에서 제거되어 신고 상세로 안내한다. */
export default function Page({
  params,
}: PageProps<"/reports/[id]/observations/new">) {
  return (
    <Suspense fallback={null}>
      <RedirectToReport params={params} />
    </Suspense>
  );
}

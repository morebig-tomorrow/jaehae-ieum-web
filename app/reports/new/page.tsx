import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { toLocalInput } from "@/app/lib/format";
import { Notice, Section, Skeleton } from "@/app/ui/parts";
import { ReportForm } from "@/app/ui/report-form";

async function NewReport() {
  const [disasters, clock] = await Promise.all([api.disasters(), api.clock()]);
  if (!disasters.length) return <Notice>선택할 재해 사건이 없습니다.</Notice>;
  await io();
  return <ReportForm disasters={disasters} defaultObservedAt={toLocalInput(clock.now)} idempotencyKey={crypto.randomUUID()} />;
}

export default function Page() {
  return (
    <>
      <Link href="/" className="text-sm font-semibold text-emerald-800 underline">내 신고 목록</Link>
      <h1 className="text-3xl font-bold">새 피해 신고</h1>
      <Section title="최초 피해 기록"><Suspense fallback={<Skeleton />}><NewReport /></Suspense></Section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { api } from "./lib/api";
import { formatDate } from "./lib/format";
import { ClockControls } from "./ui/clock-controls";
import "./globals.css";

export const metadata: Metadata = {
  title: "재해이음 | 농민 신고",
  description: "농업재해 피해 신고와 추가 관찰 기록",
};

async function DemoClock() {
  const clock = await api.clock().catch(() => null);
  if (!clock) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span>시연 날짜 {formatDate(clock.today)}</span>
      <ClockControls />
    </div>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>
        <header className="bg-emerald-950 text-white">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <Link href="/" className="text-xl font-bold">재해이음</Link>
            <Suspense fallback={null}><DemoClock /></Suspense>
          </div>
        </header>
        <main className="mx-auto max-w-3xl space-y-5 px-4 py-7 sm:px-6">{children}</main>
      </body>
    </html>
  );
}

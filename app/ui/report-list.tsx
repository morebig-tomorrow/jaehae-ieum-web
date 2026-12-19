"use client";

import Link from "next/link";
import { useState } from "react";
import { formatArea, formatShortDate } from "../lib/format";
import { STATUS_LABEL } from "../lib/labels";
import type { Report } from "../lib/types";
import { FigmaIcon } from "./figma-icon";
import { ReportManageActions, useWithdrawnReportIds } from "./report-manage-actions";

// 상태마다 색을 다르게 해서 목록에서 바로 구분되게 한다.
const STATUS_PILL: Record<Report["status"], { text: string; cls: string }> = {
  DRAFT: { text: "작성 중", cls: "bg-[#fff4e0] text-[#9a5b00]" },
  SUBMITTED: { text: "검토 대기", cls: "bg-[#eef4ff] text-[#1f5bd8]" },
  ASSIGNED: { text: STATUS_LABEL.ASSIGNED, cls: "bg-[#eef4ff] text-[#1f5bd8]" },
  IN_PROGRESS: { text: STATUS_LABEL.IN_PROGRESS, cls: "bg-[#eef4ff] text-[#1f5bd8]" },
  INSPECTED: { text: STATUS_LABEL.INSPECTED, cls: "bg-[#e9f8f1] text-[#11784a]" },
  CONFIRMED: { text: STATUS_LABEL.CONFIRMED, cls: "bg-[#e9f8f1] text-[#11784a]" },
};

export function ReportList({
  reports,
  disasterNames,
  showManageActions = false,
}: {
  reports: Report[];
  /** 내 신고 화면(Figma 12)은 "12월 7일 · 우박 피해"처럼 재해 이름을 함께 쓴다. */
  disasterNames?: Record<number, string | undefined>;
  showManageActions?: boolean;
}) {
  const withdrawnIds = useWithdrawnReportIds();
  // 수정·삭제는 행마다 늘어놓지 않고 "더 보기"를 눌렀을 때만 펼친다.
  const [menuId, setMenuId] = useState<number | null>(null);

  if (!reports.length) {
    return (
      <div className="callout-neutral">
        <p>작성한 신고가 아직 없습니다. 새 피해 신고하기를 눌러 시작해 보세요.</p>
      </div>
    );
  }

  return (
    <ul className="report-list">
      {reports.map((report) => {
        const isWithdrawn = withdrawnIds.includes(report.id);
        const title =
          report.region && report.cropType
            ? `${report.region} ${report.cropType.includes("감귤") ? "감귤밭" : report.cropType}`
            : [report.region, report.cropType].filter(Boolean).join(" ") || `신고 초안 #${report.id}`;
        const pill = isWithdrawn
          ? { text: "취하됨", cls: "bg-[#fdecea] text-[#b3261e]" }
          : STATUS_PILL[report.status];
        const isDraft = report.status === "DRAFT";
        const date = formatShortDate(report.reportedAt ?? report.createdAt);
        const metaLine = [
          disasterNames?.[report.id],
          isDraft ? `${date} 작성 시작` : `${date} 신고`,
          report.reportNumber ?? `초안 ${report.id}번`,
        ]
          .filter(Boolean)
          .join(" · ");
        const itemCount = report.damageItems?.length ?? 0;
        const detailLine =
          report.initialDamageAreaM2 != null
            ? `내 추정 피해 ${formatArea(report.initialDamageAreaM2)}`
            : itemCount > 0
              ? `피해 항목 ${itemCount}건`
              : null;
        const isCitrus = report.cropType?.includes("감귤") ?? false;
        const canManage =
          showManageActions &&
          !isWithdrawn &&
          (report.status === "DRAFT" || report.status === "SUBMITTED");

        return (
          <li key={report.id} className="relative">
            <Link
              href={`/reports/${report.id}`}
              className={`flex items-center gap-3.5 rounded-2xl border bg-white p-4 transition hover:border-[var(--line-strong)] ${
                isWithdrawn ? "border-[var(--line)] opacity-70" : "border-[var(--line)]"
              }`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--fill)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={isCitrus ? "/figma/2d-citrus.svg" : "/figma/2d-report.svg"} alt="" width={30} height={30} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <strong className="truncate text-[16px] font-bold text-[var(--foreground)]">{title}</strong>
                  <span className="inline-flex shrink-0 items-center gap-2">
                    <span className={`rounded-md px-1.5 py-0.5 text-[12px] font-bold ${pill.cls}`}>
                      {pill.text}
                    </span>
                    {!canManage && (!isDraft || isWithdrawn) && (
                      <FigmaIcon name="icon-chevron-muted" size={20} />
                    )}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-[13px] text-[var(--muted)]">{metaLine}</span>
                {isDraft && !isWithdrawn ? (
                  <span className="mt-1 inline-flex items-center gap-0.5 text-[13px] font-bold text-[var(--accent)]">
                    이어서 작성하기
                    <svg aria-hidden="true" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 3.5L10.5 8 6 12.5" />
                    </svg>
                  </span>
                ) : detailLine ? (
                  <span className="mt-1 block text-[13px] font-semibold text-[var(--foreground-2)]">{detailLine}</span>
                ) : null}
              </span>
              {canManage && <span aria-hidden="true" className="w-8 shrink-0" />}
            </Link>
            {canManage && (
              <button
                type="button"
                onClick={() => setMenuId((id) => (id === report.id ? null : report.id))}
                aria-expanded={menuId === report.id}
                aria-label={`${title} 수정·삭제 메뉴`}
                className="absolute right-2.5 top-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--subtle)] transition hover:bg-[var(--fill)] hover:text-[var(--foreground-2)]"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                  <circle cx="8" cy="3.5" r="1.4" />
                  <circle cx="8" cy="8" r="1.4" />
                  <circle cx="8" cy="12.5" r="1.4" />
                </svg>
              </button>
            )}
            {canManage && menuId === report.id && (
              <div className="px-1 pt-2">
                <ReportManageActions
                  reportId={report.id}
                  reportNumber={report.reportNumber}
                  title={title}
                  summary={`최초 신고 ${formatArea(report.initialDamageAreaM2)}`}
                  canManage
                  compact
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

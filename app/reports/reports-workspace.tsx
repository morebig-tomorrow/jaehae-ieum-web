"use client";

import Link from "next/link";
import { useState } from "react";

import { formatArea, formatShortDate } from "../lib/format";
import { STATUS_LABEL } from "../lib/labels";
import type { Report, Timeline } from "../lib/types";
import { FigmaIcon } from "../ui/figma-icon";
import { ReportList } from "../ui/report-list";
import { ReportManageActions, useWithdrawnReportIds } from "../ui/report-manage-actions";

// 토스·당근처럼 번호 페이지 대신 10건씩 이어 붙이는 "더 보기"로 나눠 보여 준다.
const PAGE_SIZE = 10;

export interface ReportWithTimeline {
  report: Report;
  timeline: Timeline | null;
  disasterName?: string;
}

/** Figma 모바일 11 (88:649) + 농민 PC 05 (192:863) 반응형 내 신고 목록 & 타임라인 */
export function ReportsWorkspace({
  items,
}: {
  items: ReportWithTimeline[];
}) {
  const [selectedId, setSelectedId] = useState<number>(items[0]?.report.id ?? 0);
  const [filter, setFilter] = useState<"all" | "draft" | "submitted">("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const withdrawnIds = useWithdrawnReportIds();

  const reports = items.map(({ report }) => report);
  const draftCount = reports.filter(({ status }) => status === "DRAFT").length;
  const filteredReports = reports.filter(({ status }) =>
    filter === "all" ? true : filter === "draft" ? status === "DRAFT" : status !== "DRAFT",
  );
  const activeItem = items.find(({ report }) => report.id === selectedId) ?? items[0];
  const activeReport = activeItem?.report;
  const activeTimeline = activeItem?.timeline ?? null;

  const activeIsWithdrawn = activeReport ? withdrawnIds.includes(activeReport.id) : false;
  const entries = activeTimeline?.entries.toReversed() ?? [];
  const latestArea =
    entries.find(({ observation }) => observation.estimatedDamageAreaM2 != null)?.observation
      .estimatedDamageAreaM2 ??
    activeReport?.initialDamageAreaM2 ??
    null;
  const cultivation = activeReport?.cultivationAreaM2 ?? null;
  const pct =
    cultivation && latestArea ? Math.min(100, Math.round((latestArea / cultivation) * 100)) : null;
  const latestObsId = entries[0]?.observation.id;
  const activeTitle = activeReport
    ? [activeReport.region, activeReport.cropType || "작물"].filter(Boolean).join(" ") ||
      `신고 #${activeReport.id}`
    : "";

  return (
    <>
      {/* 모바일 (< 900px): Figma 11 · 내 신고 목록 (88:649) */}
      <div className="farmer-mobile-only">
        <div className="farmer-page-card farmer-card-mobile-plain">
          <div>
            <h1 className="screen-title">내가 남긴 신고</h1>
            <p className="support-text mt-1">신고를 눌러 기록과 처리 상태를 확인하세요.</p>
          </div>

          {reports.length > 0 && (
            <div className="flex gap-2" role="tablist" aria-label="신고 상태로 보기">
              {(
                [
                  ["all", "전체", reports.length],
                  ["draft", "작성 중", draftCount],
                  ["submitted", "제출함", reports.length - draftCount],
                ] as const
              ).map(([key, label, count]) => {
                const on = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      setFilter(key);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-2 text-[14px] font-semibold transition ${
                      on
                        ? "bg-[var(--foreground)] text-white"
                        : "bg-[var(--fill)] text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]"
                    }`}
                  >
                    {label} <span className={on ? "text-white/70" : "text-[var(--muted)]"}>{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {filteredReports.length === 0 && reports.length > 0 ? (
            <p className="rounded-2xl bg-[var(--fill)] px-4 py-6 text-center text-[14px] text-[var(--muted)]">
              {filter === "draft" ? "작성 중인 신고가 없어요." : "아직 제출한 신고가 없어요."}
            </p>
          ) : (
            <>
              <ReportList
                reports={filteredReports.slice(0, visibleCount)}
                disasterNames={Object.fromEntries(items.map(({ report, disasterName }) => [report.id, disasterName]))}
                showManageActions
              />
              {filteredReports.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-1 rounded-xl text-[15px] font-semibold text-[var(--foreground-2)] transition hover:bg-[var(--fill)]"
                >
                  더 보기
                  <span className="text-[var(--muted)]">
                    ({Math.min(visibleCount, filteredReports.length)}/{filteredReports.length})
                  </span>
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3.5 6l4.5 4.5L12.5 6" />
                  </svg>
                </button>
              )}
            </>
          )}

          {reports.length < 10 && (
            <Link
              href="/reports/new"
              className="flex h-14 w-full items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-[#D1D6DB] text-[15px] font-semibold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)]"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M8 3v10M3 8h10" />
              </svg>
              새 피해 신고하기
            </Link>
          )}
        </div>
      </div>

      {/* PC (>= 900px): Figma 05 · 농민 PC / 내 신고 목록 & 타임라인 (192:863) */}
      <div className="farmer-pc-only">
        <div className="grid grid-cols-[minmax(0,396px)_minmax(0,1fr)] items-start gap-5">
          {/* 좌측 패널: 내 피해 신고 목록 */}
          <section className="farmer-page-card gap-3.5" aria-label="내 피해 신고 목록">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-[19px] font-bold tracking-tight text-[var(--foreground)]">
                내 피해 신고 목록
              </h1>
              <span className="rounded-full bg-[var(--peach-soft)] px-2.5 py-1 text-[11.5px] font-bold text-[var(--accent)]">
                {reports.length} / 10건
              </span>
            </div>

            {items.length === 0 ? (
              <div className="callout-neutral">
                <p>작성한 신고가 아직 없습니다. 새 피해 신고를 눌러 시작해 보세요.</p>
              </div>
            ) : (
              <ul className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                {items.map(({ report, disasterName }, index) => {
                  const selected = report.id === activeReport?.id;
                  const withdrawn = withdrawnIds.includes(report.id);
                  const rowTitle = `피해 ${index + 1} · ${
                    [report.region, report.cropType || "작물"].filter(Boolean).join(" ") ||
                    `신고 초안 #${report.id}`
                  }`;
                  const badgeText = withdrawn
                    ? "신고 취하됨"
                    : report.status === "SUBMITTED"
                      ? index === 0
                        ? "자료 검토 대기"
                        : "접수 완료"
                      : STATUS_LABEL[report.status];
                  const badgeCls = withdrawn
                    ? "bg-[#fff5f5] text-[#b42318]"
                    : report.status === "SUBMITTED" && index === 0
                      ? "bg-[#fff7de] text-[#715100]"
                      : "bg-[#edfaf6] text-[#075445]";

                  return (
                    <li key={report.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(report.id)}
                        aria-pressed={selected}
                        className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                          selected
                            ? "border-[var(--accent)] bg-[#fffaf6]"
                            : "border-transparent bg-[var(--fill)] hover:bg-[var(--fill-soft)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="truncate text-[14.5px] font-bold text-[var(--foreground)]">
                            {rowTitle}
                          </strong>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeCls}`}
                          >
                            {badgeText}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[12px] text-[var(--muted)]">
                          {[
                            report.reportNumber ?? `초안 #${report.id}`,
                            disasterName ?? "우박",
                            report.initialDamageAreaM2 != null
                              ? `추정 ${formatArea(report.initialDamageAreaM2)}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <Link
              href="/reports/new"
              className="design-button full border border-dashed border-[var(--peach-border)] bg-[var(--peach-bg)] text-[14px] text-[var(--active)]"
            >
              + 새 피해 내용 추가 ({reports.length} / 10건)
            </Link>

            {activeReport && pct != null && latestArea != null && (
              <div className="damage-meter">
                <div className="damage-meter-head">
                  <span className="damage-meter-label">
                    {activeReport.initialDamageAreaM2 != null &&
                    activeReport.initialDamageAreaM2 !== latestArea
                      ? `선택: ${formatArea(activeReport.initialDamageAreaM2)} → ${formatArea(latestArea)}`
                      : `전체 ${formatArea(cultivation)} 대비`}
                  </span>
                  <span className="damage-meter-value">약 {pct}%</span>
                </div>
                <div className="damage-meter-track">
                  <div
                    className="damage-meter-fill"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            )}

            {activeReport && !activeIsWithdrawn && activeReport.status !== "DRAFT" && (
              <div className="flex items-start gap-3 rounded-2xl bg-[var(--fill)] p-3.5">
                <FigmaIcon name="2d-report" size={32} />
                <div className="min-w-0 flex-1">
                  <strong className="block text-[13.5px] font-bold text-[var(--foreground)]">
                    보완 자료 검토 중
                  </strong>
                  <p className="mt-0.5 text-[12px] leading-snug text-[var(--muted)]">
                    접수된 기록이 관할 담당자 확인을 기다리고 있어요.
                  </p>
                </div>
              </div>
            )}

            {activeReport && (
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href={`/reports/${activeReport.id}`}
                  className="design-button primary"
                >
                  {activeReport.status === "DRAFT"
                    ? "선택한 신고 초안 이어서 작성"
                    : "선택한 신고 상세 보기"}
                </Link>
              </div>
            )}
          </section>

          {/* 우측 패널: 선택 신고 관리 + 날짜별 피해 기록 타임라인 */}
          <section className="farmer-page-card gap-4" aria-label="날짜별 피해 기록">
            {activeReport ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[20px] font-bold tracking-tight text-[var(--foreground)]">
                      날짜별 피해 기록
                    </h2>
                    <p className="mt-0.5 text-[13px] font-semibold text-[var(--active)]">
                      선택 항목: {activeTitle}
                      {activeReport.reportNumber ? ` (${activeReport.reportNumber})` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {latestObsId ? (
                      <Link
                        href={`/reports/${activeReport.id}/observations/${latestObsId}`}
                        className="design-button h-9 min-h-0 px-3.5 text-[13px]"
                      >
                        원본·추가 기록 비교
                      </Link>
                    ) : (
                      <Link
                        href={`/reports/${activeReport.id}`}
                        className="design-button h-9 min-h-0 px-3.5 text-[13px]"
                      >
                        신고 상세 열기
                      </Link>
                    )}
                  </div>
                </div>

                {/* 선택 신고 관리 (수정·삭제) */}
                <ReportManageActions
                  reportId={activeReport.id}
                  reportNumber={activeReport.reportNumber}
                  title={activeTitle}
                  summary={`최초 신고 ${formatArea(activeReport.initialDamageAreaM2)} · 기록 ${entries.length}건 포함`}
                  canManage={activeReport.status === "DRAFT" || activeReport.status === "SUBMITTED"}
                />

                {entries.length > 0 ? (
                  <ol className="space-y-2.5">
                    {entries.map(({ observation }, idx) => {
                      const isInitial = observation.observationType === "INITIAL";
                      const date = formatShortDate(observation.observedAt ?? observation.submittedAt);
                      const photo = observation.evidences[0]?.url ?? "/figma/citrus-stone.png";
                      const highlight = idx === 0 && !isInitial;
                      const summaryText = observation.symptoms.length
                        ? observation.symptoms.join(" · ")
                        : observation.description ||
                          (isInitial ? "최초 피해 접수 (원본 보존)" : "추가 관찰 기록");

                      return (
                        <li key={observation.id}>
                          <Link
                            href={`/reports/${activeReport.id}/observations/${observation.id}`}
                            className={`flex items-center gap-3.5 rounded-2xl border p-3.5 transition ${
                              highlight
                                ? "border-[#ffe0cf] bg-white shadow-[0_3px_10px_rgba(26,28,33,0.05)] hover:border-[var(--accent)]"
                                : "border-transparent bg-[var(--fill)] hover:bg-[var(--fill-soft)]"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                highlight ? "bg-[var(--accent)]" : "bg-[#cbd5e1]"
                              }`}
                            />
                            <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-white">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={photo} alt="" className="h-full w-full object-cover" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <strong className="block text-[16px] font-bold text-[var(--foreground)]">
                                {date} · {isInitial ? "최초 신고" : "추가 기록"}
                              </strong>
                              <span className="mt-0.5 block truncate text-[13px] text-[var(--muted)]">
                                {summaryText}
                              </span>
                              <span
                                className={`mt-0.5 block text-[13px] font-semibold ${
                                  highlight ? "text-[var(--active)]" : "text-[var(--subtle)]"
                                }`}
                              >
                                {[
                                  observation.estimatedDamageAreaM2 != null
                                    ? `신고자 추정 ${formatArea(observation.estimatedDamageAreaM2)}`
                                    : null,
                                  `사진 ${observation.evidences.length}장`,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </span>
                            <FigmaIcon name="icon-chevron-muted" size={20} />
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <div className="callout-neutral">
                    <p>
                      {activeReport.status === "DRAFT"
                        ? "아직 제출 전 초안 상태입니다. 초안을 확인하고 제출하면 날짜별 타임라인이 시작돼요."
                        : "기록된 관찰 내역이 아직 없습니다."}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="callout-neutral">
                <p>왼쪽에서 신고를 선택하면 날짜별 피해 기록이 표시됩니다.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

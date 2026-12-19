"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { renameFarmerParcel } from "../actions";
import { PARCEL_NAME_MAX } from "../lib/farmer-profile";
import { formatArea, toPyeong } from "../lib/format";
import type { Farmland, Report } from "../lib/types";
import { FigmaIcon } from "./figma-icon";
import { useWithdrawnReportIds } from "./report-manage-actions";

type ParcelState =
  | { kind: "none" }
  | { kind: "draft"; report: Report }
  | { kind: "reported"; report: Report };

// 신고의 농지 주소, 또는 지역과 작물이 같으면 그 시설의 신고로 본다.
function parcelState(parcel: Farmland, reports: Report[], withdrawnIds: number[]): ParcelState {
  const mine = reports
    .filter(
      (r) =>
        !withdrawnIds.includes(r.id) &&
        (r.location === parcel.address ||
          (r.region === parcel.region && r.cropType === parcel.cropType)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const submitted = mine.find((r) => r.status !== "DRAFT");
  if (submitted) return { kind: "reported", report: submitted };
  const draft = mine.find((r) => r.status === "DRAFT");
  if (draft) return { kind: "draft", report: draft };
  return { kind: "none" };
}

export function FarmerParcelSlider({
  parcels,
  reports,
  newReportBase,
}: {
  parcels: Farmland[];
  reports: Report[];
  newReportBase: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const withdrawnIds = useWithdrawnReportIds();
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  if (parcels.length === 0) return null;

  function startRename(parcel: Farmland) {
    setEditingId(parcel.id);
    setDraftName(parcel.name);
    setRenameError(null);
  }

  function cancelRename() {
    setEditingId(null);
    setRenameError(null);
  }

  function saveRename() {
    const id = editingId;
    const next = draftName.trim();
    if (!id || !next || saving) return;
    startSaving(async () => {
      const result = await renameFarmerParcel(id, next);
      if (result.error) {
        setRenameError(result.error);
        return;
      }
      setEditingId(null);
    });
  }

  const total = parcels.length;
  const multiple = total > 1;
  const joiner = newReportBase.includes("?") ? "&" : "?";

  function goTo(index: number) {
    setActiveIndex(Math.max(0, Math.min(total - 1, index)));
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    // 이름을 고치는 동안에는 밀어서 카드를 넘기지 않는다.
    if (!multiple || editingId) return;
    startXRef.current = event.clientX;
    startYRef.current = event.clientY;
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!multiple || startXRef.current === null || startYRef.current === null) return;
    const dx = event.clientX - startXRef.current;
    const dy = event.clientY - startYRef.current;
    startXRef.current = null;
    startYRef.current = null;
    if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy)) return;
    goTo(dx < 0 ? activeIndex + 1 : activeIndex - 1);
  }

  return (
    <div className="space-y-3">
      {/* 한 번에 카드 한 장. 아래 점으로 몇 번째인지 보여 준다 */}
      <div
        className="overflow-hidden touch-pan-y select-none"
        role="region"
        aria-roledescription="carousel"
        aria-label="내 시설 목록"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onScroll={(event) => {
          // 카드 이동은 transform으로만 한다. 입력칸 focus 등으로 생긴 가로 스크롤은 되돌린다.
          if (event.currentTarget.scrollLeft !== 0) event.currentTarget.scrollLeft = 0;
        }}
        onPointerCancel={() => {
          startXRef.current = null;
          startYRef.current = null;
        }}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {parcels.map((parcel, idx) => {
            const pyeong = toPyeong(parcel.cultivationAreaM2);
            const state = parcelState(parcel, reports, withdrawnIds);
            const isCitrus = parcel.cropType.includes("감귤");
            const newHref = `${newReportBase}${joiner}parcelId=${encodeURIComponent(parcel.id)}`;
            return (
              <article
                key={parcel.id}
                aria-hidden={multiple && idx !== activeIndex ? true : undefined}
                className="flex w-full shrink-0 flex-col gap-4 rounded-[20px] border border-[var(--line-strong)] bg-white p-5 shadow-[0_2px_12px_rgba(25,31,40,0.06)]"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--fill)]">
                    {isCitrus ? (
                      <img src="/figma/2d-citrus.svg" alt="" width={34} height={34} />
                    ) : (
                      <FigmaIcon name="icon-pin-dark" size={22} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    {editingId === parcel.id ? (
                      <div>
                        <label htmlFor={`parcel-name-${parcel.id}`} className="sr-only">
                          시설 이름
                        </label>
                        <input
                          id={`parcel-name-${parcel.id}`}
                          ref={(el) => {
                            // 기본 focus는 숨김 영역을 옆으로 밀어 버려서 스크롤 없이 잡는다.
                            if (el && document.activeElement !== el) {
                              el.focus({ preventScroll: true });
                              el.select();
                            }
                          }}
                          value={draftName}
                          maxLength={PARCEL_NAME_MAX}
                          disabled={saving}
                          onChange={(e) => setDraftName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              saveRename();
                            }
                            if (e.key === "Escape") cancelRename();
                          }}
                          placeholder="예: 집 앞 감귤밭"
                          className="block w-full border-0 border-b-2 border-[var(--accent)] bg-transparent px-0 py-1 text-[18px] font-bold tracking-[-0.02em] text-[var(--foreground)] outline-none placeholder:font-medium placeholder:text-[var(--subtle)]"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <strong className="min-w-0 truncate text-[18px] font-bold tracking-[-0.02em] text-[var(--foreground)]">
                          {parcel.name}
                        </strong>
                        <button
                          type="button"
                          onClick={() => startRename(parcel)}
                          aria-label={`${parcel.name} 이름 바꾸기`}
                          tabIndex={idx === activeIndex ? 0 : -1}
                          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--subtle)] transition hover:bg-[var(--fill)] hover:text-[var(--foreground-2)]"
                        >
                          <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M10.5 2.8l2.7 2.7L6 12.7l-3.3.6.6-3.3z" />
                          </svg>
                        </button>
                      </div>
                    )}
                    <p className="mt-0.5 truncate text-[13px] text-[var(--muted)]">
                      {parcel.cropType} · {formatArea(parcel.cultivationAreaM2)}
                      {pyeong != null ? ` (${pyeong.toLocaleString("ko-KR")}평)` : ""}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--subtle)]">{parcel.address}</p>
                  </div>
                </div>

                {editingId === parcel.id ? (
                  <div className="space-y-2">
                    {renameError && (
                      <p role="alert" className="text-[13px] font-semibold text-[#e5484d]">
                        {renameError}
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={cancelRename} disabled={saving} className="design-button full">
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={saveRename}
                        disabled={saving || !draftName.trim()}
                        className="design-button primary"
                      >
                        {saving ? "저장 중" : "이름 저장"}
                      </button>
                    </div>
                  </div>
                ) : state.kind === "reported" ? (
                  <Link href={`/reports/${state.report.id}`} className="design-button full" tabIndex={idx === activeIndex ? 0 : -1}>
                    신고 내용 보기
                  </Link>
                ) : state.kind === "draft" ? (
                  <Link href={`/reports/${state.report.id}/edit`} className="design-button primary" tabIndex={idx === activeIndex ? 0 : -1}>
                    이어서 작성하기
                  </Link>
                ) : (
                  <Link href={newHref} className="design-button primary" tabIndex={idx === activeIndex ? 0 : -1}>
                    피해 신고하기
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {multiple && (
        <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="시설 선택">
          {parcels.map((parcel, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={parcel.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${parcel.name} 보기`}
                onClick={() => goTo(idx)}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  active ? "w-5 bg-[var(--accent)]" : "w-1.5 bg-[#D1D6DB]"
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

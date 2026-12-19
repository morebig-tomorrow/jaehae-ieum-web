"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const STORAGE_KEY = "jaehae-withdrawn-reports";
const CHANGE_EVENT = "jaehae-withdrawn-change";
const EMPTY: number[] = [];
let cachedRaw: string | null = null;
let cachedList: number[] = EMPTY;

function readWithdrawnIds(): number[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedList;
    cachedRaw = raw;
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    cachedList = Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === "number") : EMPTY;
    return cachedList;
  } catch {
    return EMPTY;
  }
}

function subscribeWithdrawn(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CHANGE_EVENT, handler);
  };
}

export function useWithdrawnReportIds() {
  return useSyncExternalStore(subscribeWithdrawn, readWithdrawnIds, () => EMPTY);
}

export function markReportWithdrawn(reportId: number) {
  if (typeof window === "undefined") return;
  const next = Array.from(new Set([...readWithdrawnIds(), reportId]));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M11.3 2.4a1.4 1.4 0 0 1 2 2L5.6 12.1l-3 .7.7-3 8-7.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrashIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2.7 4h10.6M6 4V2.8c0-.4.3-.8.8-.8h2.4c.5 0 .8.4.8.8V4m1.3 0-.6 8.8c0 .7-.6 1.2-1.3 1.2H6.6c-.7 0-1.3-.5-1.3-1.2L4.7 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WithdrawConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  summary,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  summary: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] grid place-items-center bg-[#191f28]/50 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="withdraw-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex w-full max-w-[360px] flex-col items-center gap-3.5 rounded-[20px] bg-white px-[22px] pb-[22px] pt-6 text-center shadow-[0_12px_32px_rgba(25,31,40,0.2)]">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-[#fff5f5] text-[#d93025]">
          <TrashIcon size={22} />
        </div>

        <h2 id="withdraw-modal-title" className="text-[18px] font-bold text-[#191f28]">
          피해 신고를 삭제(취하)할까요?
        </h2>

        <div className="w-full rounded-xl border border-[#e5e8eb] bg-[#f8fafc] px-3.5 py-3 text-left">
          <p className="text-[13px] font-semibold text-[#191f28]">{title}</p>
          <p className="mt-0.5 text-[12px] text-[#6b7684]">{summary}</p>
        </div>

        <p className="text-[12.5px] leading-[1.5] text-[#4e5968]">
          접수·검토 대기 단계의 신고만 삭제할 수 있어요.
          <br />
          삭제 시 관할 지자체 접수 목록에는 &lsquo;신고 취하&rsquo;로 기록되며 복구할 수 없습니다.
        </p>

        <div className="mt-1 flex w-full gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-[46px] flex-1 cursor-pointer rounded-xl bg-[#f2f4f6] text-[14px] font-semibold text-[#333d4b] transition hover:brightness-[0.97]"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-[46px] flex-1 cursor-pointer rounded-xl bg-[#d93025] text-[14px] font-semibold text-white transition hover:brightness-[0.94]"
          >
            신고 삭제하기
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** 신고 수정·삭제(취하) 관리 카드 (Figma 88:697 / 192:863 / 250:1144 / 250:1589). */
export function ReportManageActions({
  reportId,
  reportNumber,
  title,
  summary,
  canManage,
  compact = false,
}: {
  reportId: number;
  reportNumber?: string | null;
  title: string;
  summary: string;
  canManage: boolean;
  compact?: boolean;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const withdrawnIds = useWithdrawnReportIds();
  const isWithdrawn = withdrawnIds.includes(reportId);

  if (isWithdrawn) {
    return (
      <div className="rounded-xl border border-[#fad2cf] bg-[#fff5f5] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#b42318]">
        신고 취하 완료 · 관할 지자체 접수 목록에 &lsquo;신고 취하&rsquo;로 기록되었습니다.
      </div>
    );
  }

  if (!canManage) return null;

  if (compact) {
    return (
      <>
        <div className="flex items-center gap-1.5 pt-2">
          <Link
            href={`/reports/${reportId}/edit`}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-[#d1d6db] bg-white px-2.5 text-[12px] font-semibold text-[#333d4b] transition hover:bg-[#f7f8f9]"
          >
            <EditIcon />
            수정
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#fad2cf] bg-[#fff5f5] px-2.5 text-[12px] font-semibold text-[#d93025] transition hover:brightness-[0.97]"
          >
            <TrashIcon />
            삭제
          </button>
        </div>
        <WithdrawConfirmModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onConfirm={() => {
            markReportWithdrawn(reportId);
            setModalOpen(false);
          }}
          title={reportNumber ? `${reportNumber} · ${title}` : title}
          summary={summary}
        />
      </>
    );
  }

  return (
    <>
      <div className="rounded-[14px] border border-[#e5e8eb] bg-white p-3">
        <div className="flex gap-2">
          <Link
            href={`/reports/${reportId}/edit`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[#d1d6db] bg-white px-3 text-[13px] font-semibold text-[#333d4b] transition hover:bg-[#f7f8f9]"
          >
            <EditIcon />
            신고 내용 수정
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-[#fad2cf] bg-[#fff5f5] px-3 text-[13px] font-semibold text-[#d93025] transition hover:brightness-[0.97]"
          >
            <TrashIcon />
            신고 삭제
          </button>
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-[#6b7684]">
          접수·검토 대기 단계에서만 신고 내용을 수정하거나 삭제할 수 있어요.
        </p>
      </div>

      <WithdrawConfirmModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={() => {
          markReportWithdrawn(reportId);
          setModalOpen(false);
        }}
        title={reportNumber ? `${reportNumber} · ${title}` : title}
        summary={summary}
      />
    </>
  );
}

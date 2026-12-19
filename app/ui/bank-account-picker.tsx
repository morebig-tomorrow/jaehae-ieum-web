"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACCOUNT_DIGITS_MAX,
  ACCOUNT_DIGITS_MIN,
  MORE_BANKS,
  PRIMARY_BANKS,
  accountDigits,
  findBank,
  isAccountLengthValid,
  maskAccount,
  type Bank,
} from "../lib/banks";
import { FigmaIcon } from "./figma-icon";

/** 시연에서는 은행 조회를 하지 않으므로 확인 중 상태만 잠깐 보여 준다. */
const VERIFY_DELAY_MS = 700;

export function BankLogo({ bank, size = 32 }: { bank: Bank | undefined; size?: number }) {
  if (bank?.logo) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex shrink-0 items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" src={bank.logo} className="max-h-full max-w-full object-contain" />
      </span>
    );
  }
  const monogram = bank?.monogram ?? { text: bank?.name.slice(0, 1) ?? "?", color: "#8b95a1" };
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white"
      style={{
        width: size,
        height: size,
        background: monogram.color,
        fontSize: monogram.text.length > 1 ? size * 0.32 : size * 0.46,
        letterSpacing: "-0.04em",
      }}
    >
      {monogram.text}
    </span>
  );
}

function BankTile({ bank, active, onSelect }: { bank: Bank; active: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={`relative flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-3 text-center transition ${
        active
          ? "border-[var(--accent)] bg-[var(--peach-bg)] shadow-[0_0_0_1px_var(--accent)]"
          : "border-[var(--line-strong)] bg-white hover:border-[#d1d6db] hover:bg-[var(--fill)]"
      }`}
    >
      {active && (
        <span className="absolute right-1.5 top-1.5">
          <FigmaIcon name="icon-check-green" size={16} />
        </span>
      )}
      <BankLogo bank={bank} size={30} />
      <span
        className={`text-[14px] font-bold leading-tight tracking-[-0.02em] ${
          active ? "text-[var(--active)]" : "text-[var(--foreground-2)]"
        }`}
      >
        {bank.name}
      </span>
    </button>
  );
}

export function BankAccountPicker({
  bankName,
  accountNumber,
  verified,
  holderName,
  onBankChange,
  onAccountChange,
  onVerified,
  onEdit,
}: {
  bankName: string;
  accountNumber: string;
  verified: boolean;
  holderName: string;
  onBankChange: (name: string) => void;
  onAccountChange: (value: string) => void;
  onVerified: () => void;
  onEdit: () => void;
}) {
  const [showMore, setShowMore] = useState(false);
  const [checking, setChecking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accountInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const selected = findBank(bankName);
  const selectedInMore = MORE_BANKS.some((bank) => bank.name === selected?.name);
  const moreOpen = showMore || selectedInMore;
  const digitCount = accountDigits(accountNumber).length;
  const lengthOk = isAccountLengthValid(accountNumber);
  const canVerify = Boolean(selected) && lengthOk && !checking;
  const isNonghyup = selected?.id === "nh" || selected?.id === "nh-local";

  function selectBank(bank: Bank) {
    onBankChange(bank.name);
    // 은행을 고르면 바로 계좌번호를 입력할 수 있게 한다.
    requestAnimationFrame(() => accountInput.current?.focus({ preventScroll: true }));
  }

  function verify() {
    if (!canVerify) return;
    setChecking(true);
    timer.current = setTimeout(() => {
      setChecking(false);
      onVerified();
    }, VERIFY_DELAY_MS);
  }

  if (verified) {
    return (
      <div className="space-y-2">
        <strong className="block text-[14px] font-bold text-[var(--foreground)]">등록할 계좌</strong>
        <div className="flex items-center gap-3 rounded-2xl border border-[#b9e6d8] bg-[#ecfbf5] px-4 py-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white">
            <BankLogo bank={selected} size={28} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-[var(--muted)]">{bankName}</p>
            <p className="whitespace-nowrap text-[16px] font-bold tabular-nums text-[var(--foreground)]">
              {maskAccount(accountNumber)}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[13.5px] font-semibold text-[#075445]">
              <FigmaIcon name="icon-check-green" size={15} />
              예금주 {holderName}님 명의 확인
            </p>
          </div>
          <button
            type="button"
            onClick={onEdit}
            className="shrink-0 cursor-pointer rounded-lg px-2.5 py-1.5 text-[13.5px] font-bold text-[var(--muted)] underline-offset-2 hover:underline"
          >
            변경
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <strong className="text-[14px] font-bold text-[var(--foreground)]">
            은행 선택<span aria-hidden="true" className="ml-1 text-red-700">*</span>
          </strong>
          {selected && <span className="text-[13px] font-semibold text-[var(--active)]">{selected.name} 선택됨</span>}
        </div>

        <div role="group" aria-label="자주 쓰는 은행" className="grid grid-cols-3 gap-2">
          {PRIMARY_BANKS.map((bank) => (
            <BankTile key={bank.id} bank={bank} active={selected?.id === bank.id} onSelect={() => selectBank(bank)} />
          ))}
        </div>

        {moreOpen && (
          <div role="group" aria-label="다른 은행" className="grid grid-cols-3 gap-2 pt-1">
            {MORE_BANKS.map((bank) => (
              <BankTile key={bank.id} bank={bank} active={selected?.id === bank.id} onSelect={() => selectBank(bank)} />
            ))}
          </div>
        )}

        {!selectedInMore && (
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setShowMore((open) => !open)}
            className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl py-2.5 text-[14px] font-bold text-[var(--muted)] hover:bg-[var(--fill)]"
          >
            {moreOpen ? "접기" : `다른 은행 ${MORE_BANKS.length}곳 더 보기`}
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              className={`transition ${moreOpen ? "rotate-180" : ""}`}
            >
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}

        {isNonghyup && (
          <p className="rounded-xl bg-[var(--fill)] px-3.5 py-3 text-[13.5px] leading-[1.55] text-[var(--foreground-2)]">
            통장 첫 장에 <b>○○농협</b>처럼 지역 이름이 적혀 있으면 <b>지역농·축협</b>, <b>NH농협은행</b>이라고 적혀
            있으면 <b>NH농협은행</b>을 골라 주세요.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="payout-account" className="flex items-baseline gap-2">
          <strong className="text-[14px] font-bold text-[var(--foreground)]">
            계좌번호<span aria-hidden="true" className="ml-1 text-red-700">*</span>
          </strong>
          <span className="text-[13px] text-[var(--muted)]">본인 명의 입출금 계좌</span>
        </label>
        <div className="flex gap-2">
          <input
            ref={accountInput}
            id="payout-account"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={accountNumber}
            disabled={!selected}
            aria-invalid={digitCount > 0 && !lengthOk}
            aria-describedby="payout-account-help"
            onChange={(e) => onAccountChange(e.target.value.replace(/[^\d-]/g, "").slice(0, 24))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                verify();
              }
            }}
            placeholder={selected ? "숫자만 입력해도 돼요" : "은행을 먼저 골라 주세요"}
            className="min-w-0 flex-1 rounded-xl border border-[var(--line-strong)] bg-white px-4 py-3.5 text-[17px] font-semibold tabular-nums tracking-[0.02em] text-[var(--foreground)] outline-none transition placeholder:text-[15px] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#a0a7b1] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 disabled:bg-[var(--fill)]"
          />
          <button
            type="button"
            disabled={!canVerify}
            onClick={verify}
            className={`shrink-0 cursor-pointer rounded-xl px-4 text-[14px] font-bold transition disabled:cursor-not-allowed ${
              canVerify || checking
                ? "bg-[var(--foreground)] text-white hover:bg-[#33373e]"
                : "border border-[var(--line-strong)] bg-[var(--fill)] text-[#a0a7b1]"
            }`}
          >
            {checking ? "확인 중" : "실명 확인"}
          </button>
        </div>
        <p
          id="payout-account-help"
          aria-live="polite"
          className={`text-[13px] ${digitCount > 0 && !lengthOk ? "font-semibold text-[#d22030]" : "text-[var(--muted)]"}`}
        >
          {digitCount > 0 && !lengthOk
            ? `계좌번호는 숫자 ${ACCOUNT_DIGITS_MIN}~${ACCOUNT_DIGITS_MAX}자리예요. 지금 ${digitCount}자리 입력했어요.`
            : "하이픈(-)은 넣지 않아도 돼요."}
        </p>
      </div>

      <p className="text-[12.5px] leading-[1.5] text-[#8b95a1]">
        시연 화면이라 실제 은행 조회 없이 확인 처리돼요. 은행 로고는 각 금융기관의 상표예요.
      </p>
    </div>
  );
}

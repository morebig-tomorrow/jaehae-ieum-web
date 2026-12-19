"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { saveFarmerProfile } from "../actions";
import {
  DEMO_PROFILE_PRESET,
  PARCEL_NAME_MAX,
  REGISTRY_DEMO_PARCELS,
  defaultParcelName,
  formatPhoneInput,
  type FarmerProfile,
} from "../lib/farmer-profile";
import { formatArea, toPyeong } from "../lib/format";
import { REGION_OPTIONS } from "../lib/labels";
import type { Farmland } from "../lib/types";
import { CheckMarkSvg, GovTaegeukIcon, type AgencyId } from "./agency-emblem";
import { BankAccountPicker } from "./bank-account-picker";
import { DisasterPeriodBanner } from "./disaster-period-banner";
import { FigmaIcon } from "./figma-icon";
import { Field, Notice, inputClass } from "./parts";
import { PwaInstallBanner } from "./pwa-install-banner";

type OnboardingStep = "terms" | "identity" | "bank" | "farmland";

const STEP_META: Record<
  OnboardingStep,
  { index: number; label: string; prev: OnboardingStep | null }
> = {
  terms: { index: 1, label: "약관 동의", prev: null },
  identity: { index: 2, label: "본인 확인", prev: "terms" },
  bank: { index: 3, label: "지급 계좌", prev: "identity" },
  farmland: { index: 4, label: "내 농지 등록", prev: "bank" },
};

const DEMO_OTP = "123456";

const FARMLAND_SYNC_SOURCES: readonly {
  id: AgencyId;
  shortName: string;
  org: string;
  item: string;
  loadingText: string;
}[] = [
  {
    id: "mydata",
    shortName: "공공마이데이터",
    org: "행정안전부 공공마이데이터",
    item: "본인 자격 · 행정정보 공동이용 확인",
    loadingText: "행정안전부 공공마이데이터에서 본인 자격을 확인하고 있어요",
  },
  {
    id: "nongupez",
    shortName: "농업e지",
    org: "국립농산물품질관리원 · 농업e지",
    item: "농업경영체 등록 필지 · 재배 작물",
    loadingText: "국립농산물품질관리원 농업e지에서 내 농지를 불러오고 있어요",
  },
  {
    id: "farmland-ledger",
    shortName: "농지대장",
    org: "농림축산식품부 농지대장",
    item: "지번 주소 · 공부상 경작 면적(㎡)",
    loadingText: "농림축산식품부 농지대장에서 필지 주소와 면적을 맞추고 있어요",
  },
] as const;

export function FarmerOnboarding({
  nextPath = "/farmer",
  openDisasterLabel,
  openDisasterBadge,
  openDisasterDays,
  openDisasterDeadline,
}: {
  nextPath?: string;
  openDisasterLabel?: string;
  openDisasterBadge?: string;
  openDisasterDays?: number;
  openDisasterDeadline?: string;
}) {
  const [step, setStep] = useState<OnboardingStep>("terms");

  // Step 1: 약관 동의 (처음엔 모두 미체크)
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [agreedRegistry, setAgreedRegistry] = useState(false);
  const [agreedBank, setAgreedBank] = useState(false);

  // Step 2: 본인 확인 (처음엔 빈칸)
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  // Step 3: 지급 계좌 (처음엔 빈칸)
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [bankVerified, setBankVerified] = useState(false);

  // Step 4: 내 농지 등록 (처음엔 빈 목록)
  const [registryLoading, setRegistryLoading] = useState(false);
  const [registryStage, setRegistryStage] = useState(0);
  const [registryLoaded, setRegistryLoaded] = useState(false);
  const [agreedFarmlandFetch, setAgreedFarmlandFetch] = useState(true);
  const [showSourceDetail, setShowSourceDetail] = useState(false);
  const syncTimersRef = useRef<number[]>([]);
  const [parcels, setParcels] = useState<Farmland[]>([]);
  // 공공 기록에는 농가가 부르는 이름이 없어 지역·작물로 지은 이름을 쓴다. 농가가 직접 바꿀 수 있다.
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftParcelName, setDraftParcelName] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customAddress, setCustomAddress] = useState("");
  const [customRegion, setCustomRegion] = useState("");
  const [customCrop, setCustomCrop] = useState("");
  const [customAreaM2, setCustomAreaM2] = useState("");

  useEffect(() => {
    return () => {
      syncTimersRef.current.forEach((id) => window.clearTimeout(id));
      syncTimersRef.current = [];
    };
  }, []);

  const [state, formAction, pending] = useActionState(saveFarmerProfile, undefined);

  const allAgreed = agreedPrivacy && agreedRegistry && agreedBank;
  const phoneDigits = phone.replace(/\D/g, "");
  const canSendOtp = name.trim().length >= 2 && birthDate.length === 6 && phoneDigits.length >= 10;
  const canVerifyBank = Boolean(bankName) && accountNumber.replace(/\D/g, "").length >= 8;
  const selectedParcels = parcels.filter((p) => selectedIds.includes(p.id));
  const canSubmit = allAgreed && verified && bankVerified && selectedParcels.length > 0;

  const meta = STEP_META[step];
  const progressPct = meta.index * 25;

  function toggleAllTerms() {
    const next = !allAgreed;
    setAgreedPrivacy(next);
    setAgreedRegistry(next);
    setAgreedBank(next);
  }

  function handleSendOtp() {
    if (!canSendOtp) return;
    setOtpSent(true);
    setOtpError(null);
    setVerified(false);
  }

  function handleVerifyOtp() {
    if (otpInput.trim().length < 4) {
      setOtpError("인증번호 6자리를 입력해 주세요.");
      return;
    }
    setOtpError(null);
    setVerified(true);
  }

  function handleVerifyBank() {
    if (!canVerifyBank) return;
    setBankVerified(true);
  }

  function handleLoadRegistry() {
    if (registryLoading) return;
    syncTimersRef.current.forEach((id) => window.clearTimeout(id));
    syncTimersRef.current = [];
    setRegistryLoading(true);
    setRegistryStage(0);

    const t1 = window.setTimeout(() => setRegistryStage(1), 850);
    const t2 = window.setTimeout(() => setRegistryStage(2), 1700);
    const t3 = window.setTimeout(() => {
      setParcels((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const additions = REGISTRY_DEMO_PARCELS.filter((item) => !existingIds.has(item.id));
        return [...additions, ...prev];
      });
      setSelectedIds((prev) => {
        const next = new Set(prev);
        REGISTRY_DEMO_PARCELS.forEach((item) => next.add(item.id));
        return Array.from(next);
      });
      setRegistryLoaded(true);
      setRegistryLoading(false);
      syncTimersRef.current = [];
    }, 2550);

    syncTimersRef.current = [t1, t2, t3];
  }

  function startRename(parcel: Farmland) {
    setRenamingId(parcel.id);
    setDraftParcelName(parcel.name);
  }

  function saveRename() {
    const next = draftParcelName.trim();
    if (renamingId && next) {
      setParcels((prev) => prev.map((item) => (item.id === renamingId ? { ...item, name: next } : item)));
    }
    setRenamingId(null);
  }

  function toggleParcel(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleAddCustomParcel() {
    if (!customAddress.trim() || !customCrop.trim()) return;
    const id = `custom-${Date.now()}`;
    const parsedArea = customAreaM2.trim() ? Number(customAreaM2) : null;
    const parcel: Farmland = {
      id,
      name:
        customName.trim() ||
        defaultParcelName(
          customRegion,
          parcels.map((item) => item.name),
        ),
      address: customAddress.trim(),
      region: customRegion,
      cropType: customCrop.trim(),
      cultivationAreaM2: parsedArea && Number.isFinite(parsedArea) ? parsedArea : null,
    };
    setParcels((prev) => [...prev, parcel]);
    setSelectedIds((prev) => [...prev, id]);
    setCustomName("");
    setCustomAddress("");
    setCustomRegion("");
    setCustomCrop("");
    setCustomAreaM2("");
    setShowManualAdd(false);
  }

  /** 시연용: 단계별 가상 데이터를 채운다. 실제 사용자 정보가 아니다. */
  function fillDemoIdentity() {
    setName(DEMO_PROFILE_PRESET.name);
    setBirthDate(DEMO_PROFILE_PRESET.birthDate);
    setPhone(DEMO_PROFILE_PRESET.phone);
    setOtpSent(true);
    setOtpInput(DEMO_OTP);
    setOtpError(null);
    setVerified(true);
  }

  function fillDemoBank() {
    setBankName(DEMO_PROFILE_PRESET.bankName);
    setAccountNumber(DEMO_PROFILE_PRESET.accountNumber);
    setBankVerified(true);
  }

  const profilePayload: FarmerProfile = {
    name: name.trim(),
    phone: phone.trim(),
    birthDate: birthDate.trim(),
    verified,
    bankName,
    accountNumber: accountNumber.trim(),
    agreedPrivacy,
    agreedRegistry,
    agreedBank,
    registryLinked: registryLoaded,
    parcels: selectedParcels,
    completedAt: "",
  };

  return (
    <form
      action={formAction}
      className="flex min-h-dvh flex-col bg-white"
      aria-label="신고자 최초 정보 등록"
    >
      <input type="hidden" name="profileJson" value={JSON.stringify(profilePayload)} />
      <input type="hidden" name="next" value={nextPath} />

      {/* 네이티브 앱 상단 바 + 풀폭 3px 진행률 바 (웹 헤더 없음) */}
      <div className="mobile-app-bar">
        <div className="mobile-app-bar-inner">
          <div className="flex items-center gap-2">
            {meta.prev ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => setStep(meta.prev!)}
                aria-label="이전 단계"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--foreground)] transition hover:bg-[var(--fill)]"
              >
                <FigmaIcon name="icon-arrow-left" size={22} />
              </button>
            ) : (
              <Link
                href="/"
                aria-label="역할 선택으로 돌아가기"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--foreground)] transition hover:bg-[var(--fill)]"
              >
                <FigmaIcon name="icon-arrow-left" size={22} />
              </Link>
            )}
            <span className="text-[15.5px] font-bold text-[var(--foreground)]">{meta.label}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold text-[var(--accent)]">{meta.index} / 4</span>
          </div>
        </div>

        <div
          className="h-[3px] w-full overflow-hidden bg-[#f1f3f5]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`농가 등록 진행률 ${meta.index}단계 / 4단계`}
        >
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="mobile-app-body space-y-5">
      {step === "terms" && <PwaInstallBanner />}

      {/* ==================== STEP 1: 약관 동의 ==================== */}
      {step === "terms" && (
        <div key="step-terms" className="toss-step-panel space-y-5">
          <div>
            {openDisasterLabel && openDisasterBadge && (
              <div className="mb-4">
                <DisasterPeriodBanner
                  label={openDisasterLabel}
                  badgeText={openDisasterBadge}
                  daysRemaining={openDisasterDays}
                  deadlineText={openDisasterDeadline}
                />
              </div>
            )}
            <h1 className="screen-title leading-[1.35]">
              피해 신고를 시작하려면
              <br />
              약관에 동의해 주세요
            </h1>
            <p className="support-text mt-1.5">
              한 번만 등록해 두면 재해 신고할 때마다 농가 정보와 계좌가 자동으로 채워져요.
            </p>
          </div>

          {/* 전체 동의 1탭 카드 */}
          <button
            type="button"
            aria-pressed={allAgreed}
            onClick={toggleAllTerms}
            className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
              allAgreed
                ? "border-[var(--accent)] bg-[var(--peach-bg)]"
                : "border-[var(--line-strong)] bg-[var(--fill)] hover:bg-[var(--fill-soft)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition ${
                  allAgreed
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--line-strong)] bg-white text-transparent"
                }`}
              >
                <CheckMarkSvg size={14} />
              </span>
              <div>
                <strong className="block text-[15.5px] font-bold text-[var(--foreground)]">
                  필수 약관 전체 동의
                </strong>
                <span className="text-[12.5px] text-[var(--muted)]">
                  국민안전24 사유재산 피해신고 필수 동의 3건
                </span>
              </div>
            </div>
          </button>

          {/* 개별 약관 3건 */}
          <div className="divide-y divide-[var(--line)] overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            {[
              {
                checked: agreedPrivacy,
                toggle: () => setAgreedPrivacy((v) => !v),
                title: "개인정보 수집·이용 동의",
                desc: "피해 접수·현장조사·지원금 지급을 위해 30년간 안전하게 보관해요.",
              },
              {
                checked: agreedRegistry,
                toggle: () => setAgreedRegistry((v) => !v),
                title: "농업경영체 · 행정정보 공동이용 동의",
                desc: "등록된 필지·작물·면적 정보를 불러와 신고 서식을 자동으로 채워요.",
              },
              {
                checked: agreedBank,
                toggle: () => setAgreedBank((v) => !v),
                title: "재난지원금 지급 계좌 실명 확인 동의",
                desc: "본인 명의 계좌 여부를 확인해 오지급을 방지해요.",
              },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                aria-pressed={item.checked}
                onClick={item.toggle}
                className="flex w-full cursor-pointer items-start gap-3 px-4 py-4 text-left transition hover:bg-[var(--fill)]"
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition ${
                    item.checked
                      ? "bg-[var(--accent)] text-white"
                      : "border border-[var(--line-strong)] bg-white text-transparent"
                  }`}
                >
                  <CheckMarkSvg size={12} />
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-[14.5px] font-semibold leading-snug text-[#191F28]">
                    <span className="mr-1 font-bold text-[#D93025]">[필수]</span>
                    {item.title}
                  </strong>
                  <span className="mt-1 block text-[12.5px] leading-relaxed text-[#6B7684]">
                    {item.desc}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="mobile-app-cta">
            <button
              type="button"
              disabled={!allAgreed}
              onClick={() => setStep("identity")}
              className="design-button primary w-full"
            >
              {allAgreed ? "동의하고 다음으로" : "필수 약관 3건에 모두 동의해 주세요"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 2: 본인 확인 ==================== */}
      {step === "identity" && (
        <div key="step-identity" className="toss-step-panel space-y-5">
          <DemoDataButton onClick={fillDemoIdentity} label="본인 확인" />
          <div>
            <h1 className="screen-title leading-[1.35]">
              본인 확인을 위해
              <br />
              이름과 연락처를 알려주세요
            </h1>
            <p className="support-text mt-1.5">
              농업경영체 등록 정보와 대조해 피해 농가 본인인지 확인해요.
            </p>
          </div>

          <div className="space-y-4">
            <div className="grid gap-3">
              <Field label="성명" required>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setVerified(false);
                    setBankVerified(false);
                  }}
                  placeholder="예: 홍길동"
                  className={inputClass}
                />
              </Field>

              <Field label="생년월일 (6자리)" required>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={birthDate}
                  onChange={(e) => {
                    setBirthDate(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setVerified(false);
                  }}
                  placeholder="예: 680514"
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="휴대폰 번호" required hint="PASS · 문자 본인확인">
              <div className="flex gap-2">
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(formatPhoneInput(e.target.value));
                    setVerified(false);
                    setOtpSent(false);
                  }}
                  placeholder="010-1234-5678"
                  className={`${inputClass} flex-1`}
                />
                <button
                  type="button"
                  disabled={!canSendOtp}
                  onClick={handleSendOtp}
                  className="shrink-0 cursor-pointer rounded-xl border border-[var(--line-strong)] bg-white px-4 text-[13.5px] font-bold text-[var(--foreground)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {otpSent ? "재전송" : "인증번호 받기"}
                </button>
              </div>
            </Field>

            {otpSent && !verified && (
              <div className="space-y-2.5 rounded-2xl border border-[var(--line)] bg-[var(--fill)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[var(--foreground)]">
                    문자 인증번호 입력
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpInput(DEMO_OTP);
                      setOtpError(null);
                    }}
                    className="cursor-pointer rounded-full bg-[var(--peach-soft)] px-2.5 py-0.5 text-[11.5px] font-bold text-[var(--active)]"
                  >
                    인증번호 자동 입력
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setOtpError(null);
                    }}
                    placeholder="6자리 숫자 입력"
                    className={`${inputClass} flex-1 bg-white`}
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="shrink-0 cursor-pointer rounded-xl bg-[var(--accent)] px-4 text-[13.5px] font-bold text-white transition hover:brightness-[0.96]"
                  >
                    인증 확인
                  </button>
                </div>
                {otpError && <p className="text-[12px] font-semibold text-[#c53030]">{otpError}</p>}
              </div>
            )}

            {verified && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#b9e6d8] bg-[#ecfbf5] px-4 py-3 text-[13.5px] font-bold text-[#075445]">
                <FigmaIcon name="icon-check-green" size={18} />
                <span>
                  {name.trim()}님 ({phone}) 휴대폰 본인 확인이 완료됐어요.
                </span>
              </div>
            )}
          </div>

          <div className="mobile-app-cta">
            <button
              type="button"
              disabled={!verified}
              onClick={() => setStep("bank")}
              className="design-button primary w-full"
            >
              {verified ? "본인 확인 완료, 다음으로" : "휴대폰 본인 확인을 완료해 주세요"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 3: 지급 계좌 ==================== */}
      {step === "bank" && (
        <div key="step-bank" className="toss-step-panel space-y-5">
          <DemoDataButton onClick={fillDemoBank} label="지급 계좌" />
          <div>
            <h1 className="screen-title leading-[1.35]">
              재난지원금을 받을
              <br />
              본인 명의 계좌를 알려주세요
            </h1>
            <p className="support-text mt-1.5">
              예금주 성명({name.trim() || "신청자"})과 일치하는 통장만 등록할 수 있어요.
            </p>
          </div>

          <BankAccountPicker
            bankName={bankName}
            accountNumber={accountNumber}
            verified={bankVerified}
            holderName={name.trim() || "신청자"}
            onBankChange={(next) => {
              setBankName(next);
              setBankVerified(false);
            }}
            onAccountChange={(next) => {
              setAccountNumber(next);
              setBankVerified(false);
            }}
            onVerified={handleVerifyBank}
            onEdit={() => setBankVerified(false)}
          />

          <div className="mobile-app-cta">
            <button
              type="button"
              disabled={!bankVerified}
              onClick={() => setStep("farmland")}
              className="design-button primary w-full"
            >
              {bankVerified ? "계좌 확인 완료, 다음으로" : "은행·계좌 입력 후 실명 확인을 눌러 주세요"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 4: 내 농지 불러오기 / 등록 (토스 미니멀 스타일) ==================== */}
      {step === "farmland" && (
        <div key="step-farmland" className="toss-step-panel">
          {/* 상태 1: 불러오기 전 — 토스 정부24 인증 화면과 동일한 여백 중심 미니멀 구성 */}
          {!registryLoading && !registryLoaded && !showManualAdd && parcels.length === 0 && (
            <div className="space-y-6 pt-4">
              <GovTaegeukIcon size={60} />

              <div className="space-y-2.5">
                <h1 className="text-[25px] font-bold leading-[1.36] tracking-[-0.02em] text-[#191F28]">
                  농업e지 · 농지대장에서
                  <br />
                  {name.trim() || "신고자"}님의 농지를 불러올게요
                </h1>
                <p className="text-[14.5px] leading-relaxed text-[#6B7684]">
                  행정안전부 · 국립농산물품질관리원 · 농림축산식품부
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowSourceDetail((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-medium text-[#6B7684] transition hover:text-[#191F28]"
                >
                  <span>불러오는 농지 정보 미리보기</span>
                  <FigmaIcon name="icon-chevron-muted" size={14} />
                </button>

                {showSourceDetail && (
                  <div className="mt-3 space-y-2 rounded-2xl bg-[#F7F8F9] p-4 text-[12.5px] text-[#4E5968]">
                    {FARMLAND_SYNC_SOURCES.map((src) => (
                      <div key={src.id} className="flex items-baseline justify-between gap-2">
                        <strong className="font-semibold text-[#191F28]">{src.shortName}</strong>
                        <span className="text-right text-[12px] text-[#6B7684]">{src.item}</span>
                      </div>
                    ))}
                    <div className="mt-2 border-t border-[#E5E8EB] pt-2 text-[11.5px] text-[#6B7684]">
                      조회 항목: 지번 주소 · 재배 작물 · 공부상 경작 면적
                    </div>
                  </div>
                )}
              </div>

              <div className="mobile-app-cta">
                <button
                  type="button"
                  aria-pressed={agreedFarmlandFetch}
                  onClick={() => setAgreedFarmlandFetch((v) => !v)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-1 py-2 text-left"
                >
                  <span className="flex items-center gap-2 text-[13.5px] font-medium text-[#4E5968]">
                    <span
                      className={
                        agreedFarmlandFetch ? "text-[var(--accent)]" : "text-[#B0B8C1]"
                      }
                    >
                      <CheckMarkSvg size={16} strokeWidth={2.4} />
                    </span>
                    <span>
                      <span className="mr-1 font-semibold text-[#D93025]">[필수]</span>
                      행정정보 공동이용 · 농지정보 제공 동의
                    </span>
                  </span>
                  <FigmaIcon name="icon-chevron-muted" size={15} />
                </button>

                <button
                  type="button"
                  disabled={!agreedFarmlandFetch}
                  onClick={handleLoadRegistry}
                  className="design-button primary w-full"
                >
                  동의하고 불러오기
                </button>

                <button
                  type="button"
                  onClick={() => setShowManualAdd(true)}
                  className="h-[42px] w-full cursor-pointer text-[14px] font-medium text-[#6B7684] transition hover:text-[#191F28]"
                >
                  직접 농지 추가하기
                </button>
              </div>
            </div>
          )}

          {/* 상태 2: 불러오는 중 — 순백 여백 + 정부 태극 로고 파동 + 실시간 기관 문구 */}
          {registryLoading && (
            <div className="space-y-6 pt-4" role="status" aria-live="polite">
              <div className="relative inline-flex h-[68px] w-[68px] items-center justify-center">
                <span
                  aria-hidden="true"
                  className="toss-sync-ring absolute inset-0 rounded-full bg-[#0B3A75]/15"
                />
                <div className="relative z-10">
                  <GovTaegeukIcon size={60} />
                </div>
              </div>

              <div className="space-y-2.5">
                <h1 className="text-[25px] font-bold leading-[1.36] tracking-[-0.02em] text-[#191F28]">
                  {FARMLAND_SYNC_SOURCES[registryStage]?.shortName}에서
                  <br />
                  내 농지를 불러오고 있어요
                </h1>
                <p className="text-[14.5px] leading-relaxed text-[#6B7684]">
                  화면을 닫지 말고 잠시만 기다려 주세요.
                </p>
              </div>

              {/* 기관 3곳을 차례로 확인하는 세로 단계 표시. 막대와 글 목록을 하나로 합쳤다. */}
              <ol className="pt-2" aria-label="농지 정보 불러오기 단계">
                {FARMLAND_SYNC_SOURCES.map((src, idx) => {
                  const done = idx < registryStage;
                  const active = idx === registryStage;
                  const last = idx === FARMLAND_SYNC_SOURCES.length - 1;
                  return (
                    <li key={src.id} className="relative flex gap-3.5 pb-5 last:pb-0">
                      {!last && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[13px] top-8 bottom-1 w-0.5 rounded-full transition-colors duration-500 ${
                            done ? "bg-[#0B3A75]" : "bg-[#E5E8EB]"
                          }`}
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                          done
                            ? "bg-[#0B3A75] text-white"
                            : active
                              ? "bg-white"
                              : "border-2 border-[#E5E8EB] bg-white"
                        }`}
                      >
                        {done ? (
                          <CheckMarkSvg size={14} strokeWidth={3} />
                        ) : active ? (
                          <span className="h-7 w-7 animate-spin rounded-full border-[2.5px] border-[#FFE2CC] border-t-[var(--accent)]" />
                        ) : null}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-[15px] ${
                              done || active ? "font-bold text-[#191F28]" : "font-medium text-[#8B95A1]"
                            }`}
                          >
                            {src.org}
                          </p>
                          <span
                            className={`shrink-0 text-[13px] font-semibold ${
                              done ? "text-[#0B3A75]" : active ? "text-[var(--accent)]" : "text-[#B0B8C1]"
                            }`}
                          >
                            {done ? "완료" : active ? "확인 중" : "대기"}
                          </span>
                        </div>
                        <p className={`mt-0.5 text-[13px] ${done || active ? "text-[#6B7684]" : "text-[#B0B8C1]"}`}>
                          {src.item}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* 상태 3: 불러오기 완료 또는 직접 추가 모드 */}
          {!registryLoading && (registryLoaded || showManualAdd || parcels.length > 0) && (
            <div className="space-y-5 pt-2">
              <div className="space-y-2">
                <h1 className="text-[24px] font-bold leading-[1.35] tracking-[-0.02em] text-[#191F28]">
                  {parcels.length > 0 ? (
                    <>
                      내 농지 {parcels.length}곳을
                      <br />
                      찾았어요
                    </>
                  ) : (
                    <>
                      신고할 농지 정보를
                      <br />
                      직접 입력해 주세요
                    </>
                  )}
                </h1>
                <p className="text-[14.5px] text-[#6B7684]">
                  {parcels.length > 0
                    ? "등록할 농지를 고르고, 알아보기 쉬운 이름으로 바꿔 주세요."
                    : "주소와 작물을 입력하면 내 농지로 등록돼요."}
                </p>
              </div>

              {/* 어디서 불러왔는지와 다시 불러오기 */}
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F8F9] px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-2 text-[13px] text-[#4E5968]">
                  <GovTaegeukIcon size={22} />
                  <span className="truncate">
                    {registryLoaded ? "농업e지·농지대장 기록이에요" : "아직 불러오지 않았어요"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleLoadRegistry}
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-1.5 py-1 text-[13px] font-semibold text-[#4E5968] transition hover:bg-[#E5E8EB]"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" />
                    <path d="M13.5 2.5v3h-3" />
                  </svg>
                  {registryLoaded ? "다시 불러오기" : "불러오기"}
                </button>
              </div>

              {/* 등록/조회된 농지 선택 리스트 */}
              {parcels.length > 0 && (
                <div className="space-y-2.5">
                  {parcels.map((parcel) => {
                    const selected = selectedIds.includes(parcel.id);
                    const pyeong = toPyeong(parcel.cultivationAreaM2);
                    const isRegistryParcel = parcel.id.startsWith("demo-");
                    if (renamingId === parcel.id) {
                      return (
                        <div key={parcel.id} className="rounded-2xl bg-white p-4 shadow-[inset_0_0_0_2px_var(--accent)]">
                          <label className="block">
                            <span className="text-[13px] font-semibold text-[#6B7684]">농지 이름</span>
                            <input
                              autoFocus
                              onFocus={(e) => e.currentTarget.select()}
                              value={draftParcelName}
                              maxLength={PARCEL_NAME_MAX}
                              onChange={(e) => setDraftParcelName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveRename();
                                }
                                if (e.key === "Escape") setRenamingId(null);
                              }}
                              placeholder="예: 집 앞 감귤밭, 위미 하우스"
                              className="mt-1 block w-full border-0 border-b-2 border-[var(--accent)] bg-transparent px-0 py-2 text-[17px] font-bold text-[#191F28] outline-none placeholder:font-medium placeholder:text-[#B0B8C1]"
                            />
                          </label>
                          <p className="mt-2 text-[12.5px] text-[#8B95A1]">
                            {parcel.cropType} · {parcel.address}
                          </p>
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="cursor-pointer rounded-lg px-3 py-2 text-[14px] font-semibold text-[#6B7684] hover:bg-[#F2F4F6]"
                            >
                              취소
                            </button>
                            <button
                              type="button"
                              disabled={!draftParcelName.trim()}
                              onClick={saveRename}
                              className="cursor-pointer rounded-lg bg-[#191F28] px-3.5 py-2 text-[14px] font-semibold text-white disabled:opacity-40"
                            >
                              저장
                            </button>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div key={parcel.id} className="relative">
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleParcel(parcel.id)}
                        className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl bg-white p-4 text-left transition ${
                          selected
                            ? "shadow-[inset_0_0_0_2px_var(--accent)]"
                            : "shadow-[inset_0_0_0_1px_#E5E8EB] hover:bg-[#F9FAFB]"
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition ${
                            selected
                              ? "bg-[var(--accent)] text-white"
                              : "border-2 border-[#D1D6DB] bg-white text-transparent"
                          }`}
                        >
                          <CheckMarkSvg size={13} strokeWidth={3} />
                        </span>
                        <div className="min-w-0 flex-1 pr-14">
                          <div className="flex items-center gap-1.5">
                            <strong className="truncate text-[16px] font-bold text-[#191F28]">{parcel.name}</strong>
                            {!isRegistryParcel && (
                              <span className="shrink-0 rounded-md bg-[#F2F4F6] px-1.5 py-0.5 text-[11px] font-semibold text-[#6B7684]">
                                직접 추가
                              </span>
                            )}
                          </div>
                          <span className="mt-0.5 block text-[14px] font-medium text-[#4E5968]">
                            {parcel.cropType}
                            {parcel.cultivationAreaM2 != null
                              ? ` · ${formatArea(parcel.cultivationAreaM2)}${pyeong != null ? ` (약 ${pyeong.toLocaleString("ko-KR")}평)` : ""}`
                              : ""}
                          </span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-[#8B95A1]">
                            {parcel.address}
                          </span>
                        </div>
                      </button>
                        <button
                          type="button"
                          onClick={() => startRename(parcel)}
                          aria-label={`${parcel.name} 이름 바꾸기`}
                          className="absolute right-3 top-3 flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-[12.5px] font-semibold text-[#6B7684] transition hover:bg-[#F2F4F6]"
                        >
                          <svg aria-hidden="true" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M10.5 2.8l2.7 2.7L6 12.7l-3.3.6.6-3.3z" />
                          </svg>
                          이름
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 직접 농지 추가 */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowManualAdd((v) => !v)}
                  className="flex h-14 w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-[#D1D6DB] text-[15px] font-semibold text-[#4E5968] transition hover:bg-[#F9FAFB]"
                >
                  {!showManualAdd && (
                    <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M8 3v10M3 8h10" />
                    </svg>
                  )}
                  {showManualAdd ? "직접 입력 닫기" : "목록에 없는 농지 추가하기"}
                </button>

                {showManualAdd && (
                  <div className="space-y-3 rounded-2xl border border-[#E5E8EB] bg-[#F7F8F9] p-4">
                    <div className="grid gap-3">
                      <Field label="농지 별칭" hint="선택">
                        <input
                          type="text"
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value)}
                          placeholder="비워 두면 '남원읍 밭'처럼 지어요"
                          className={`${inputClass} bg-white`}
                        />
                      </Field>
                      <Field label="권역 (읍·면·동)">
                        <select
                          value={customRegion}
                          onChange={(e) => setCustomRegion(e.target.value)}
                          className={`${inputClass} bg-white`}
                        >
                          <option value="">권역 선택</option>
                          {REGION_OPTIONS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <Field label="농지 주소 (지번 기준)" required>
                      <input
                        type="text"
                        value={customAddress}
                        onChange={(e) => setCustomAddress(e.target.value)}
                        placeholder="예: 제주 서귀포시 성산읍 수산리 123-4"
                        className={`${inputClass} bg-white`}
                      />
                    </Field>
                    <div className="grid gap-3">
                      <Field label="작물명" required>
                        <input
                          type="text"
                          value={customCrop}
                          onChange={(e) => setCustomCrop(e.target.value)}
                          placeholder="예: 노지감귤, 당근, 월동무"
                          className={`${inputClass} bg-white`}
                        />
                      </Field>
                      <Field label="경작 면적 (㎡)" hint="선택">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={customAreaM2}
                          onChange={(e) => setCustomAreaM2(e.target.value)}
                          placeholder="예: 2500"
                          className={`${inputClass} bg-white`}
                        />
                      </Field>
                    </div>
                    <button
                      type="button"
                      disabled={!customAddress.trim() || !customCrop.trim()}
                      onClick={handleAddCustomParcel}
                      className="design-button primary w-full"
                    >
                      이 농지 추가하기
                    </button>
                  </div>
                )}
              </div>

              {state?.error && <Notice tone="red">{state.error}</Notice>}

              {parcels.length > 0 && (
                <div className="mobile-app-cta">
                  <button
                    type="submit"
                    disabled={!canSubmit || pending}
                    className="design-button primary w-full"
                  >
                    {pending
                      ? "농가 정보를 저장하는 중..."
                      : selectedParcels.length > 0
                        ? `농지 ${selectedParcels.length}곳 등록하고 시작하기`
                        : "농지를 1곳 이상 골라 주세요"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      </div>
    </form>
  );
}

/** 시연용: 단계별 가상 데이터를 한 번에 채우는 보조 버튼 (약관 동의·농지 등록 단계에는 두지 않는다). */
function DemoDataButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onClick}
        aria-label={`시연용 ${label} 데이터 입력`}
        className="inline-flex min-h-[32px] cursor-pointer items-center rounded-full bg-[var(--fill)] px-3 text-[12px] font-bold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)]"
      >
        데이터
      </button>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type ReactNode } from "react";
import { formatArea, formatDamageQuantity } from "../lib/format";
import type { FruitCountRecord, ReportDetail } from "../lib/types";
import {
  formatLedgerM2,
  ledgerDamageRate,
  type LedgerFormState,
  type OfficialCaseRow,
  type OfficialView,
} from "./official-types";

/** 고정 예시 값이 섞인 화면 위에 붙인다. 가상 값과 실측 값을 구분해 보여주기 위함이다. */
function ExampleValuesNotice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] font-semibold text-[#92400E]">
      {children}
    </div>
  );
}

function GreenCheckIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M3.5 9.2L7.1 12.8L14.5 5.4"
        stroke="#15803D"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GreenCheckCircleOutline({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="10" cy="10" r="8.5" stroke="#15803D" strokeWidth="1.7" />
      <path
        d="M6.4 10.2L8.9 12.7L13.7 7.6"
        stroke="#15803D"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M9 11.5V3.5M9 3.5L5.8 6.7M9 3.5L12.2 6.7M3.5 12.5V14.2C3.5 14.6 3.9 15 4.3 15H13.7C14.1 15 14.5 14.6 14.5 14.2V12.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="4" y="2.5" width="12" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.2 7H12.8M7.2 10.2H12.8M7.2 13.4H10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const DEFAULT_SAMPLE_ZONES = [
  { zoneNo: 1, fallen: 42, attached: 108, leafRate: 24.0 },
  { zoneNo: 2, fallen: 48, attached: 102, leafRate: 26.0 },
  { zoneNo: 3, fallen: 45, attached: 105, leafRate: 25.0 },
  { zoneNo: 4, fallen: 44, attached: 107, leafRate: 24.5 },
  { zoneNo: 5, fallen: 46, attached: 103, leafRate: 25.5 },
];

/* ============================================================================
   08 · 농작물 피해율 검산 및 산출 근거 (Figma 387:432)
   ============================================================================ */
export function DamageCalcView({
  activeCase,
  fruitCounts,
  ledgerForm,
  onNavigate,
}: {
  activeCase: OfficialCaseRow;
  fruitCounts: FruitCountRecord[];
  ledgerForm: LedgerFormState;
  onNavigate: (view: OfficialView) => void;
}) {
  const zones = DEFAULT_SAMPLE_ZONES.map((fallback) => {
    const live = fruitCounts.find((c) => c.zoneNo === fallback.zoneNo);
    // 조사자가 확정한 값만 쓴다. AI 제안값은 확정 전이라 계산에 넣지 않는다.
    const fallen = live?.confirmed?.fallenCount ?? fallback.fallen;
    const attached = live?.confirmed?.attachedCount ?? fallback.attached;
    const total = fallen + attached;
    const fallenRate = total > 0 ? (fallen / total) * 100 : 0;
    return {
      zoneNo: fallback.zoneNo,
      fallen,
      attached,
      fallenRate,
      leafRate: fallback.leafRate,
      isLive: Boolean(live?.confirmed),
    };
  });

  const avgFallen = Math.round(zones.reduce((s, z) => s + z.fallen, 0) / zones.length);
  const avgAttached = Math.round(zones.reduce((s, z) => s + z.attached, 0) / zones.length);
  const avgFallenRate = zones.reduce((s, z) => s + z.fallenRate, 0) / zones.length;
  const avgLeafRate = zones.reduce((s, z) => s + z.leafRate, 0) / zones.length;
  const concurrentRaw =
    (avgFallenRate / 100 + (1 - avgFallenRate / 100) * (avgLeafRate / 100)) * 100;
  const concurrentRounded = Math.round(concurrentRaw);

  const parcel1Area = 3300;
  const parcel2Area = Math.max(0, (ledgerForm.cultivationAreaM2 ?? 0) - parcel1Area) || 1650;
  const parcel1Converted = Math.round(parcel1Area * (concurrentRounded / 100));
  const parcel2Rate = 38;
  const parcel2Converted = Math.round(parcel2Area * (parcel2Rate / 100));
  const totalArea = parcel1Area + parcel2Area;
  const totalConverted = parcel1Converted + parcel2Converted;
  const farmDamageRate = totalArea > 0 ? (totalConverted / totalArea) * 100 : 0;
  const farmDamageRateText = farmDamageRate.toFixed(1);
  const parcel1Share = Math.round((parcel1Converted / Math.max(1, totalConverted)) * 100);
  const parcel2Share = 100 - parcel1Share;

  const tierLabel =
    farmDamageRate >= 70
      ? "70% 이상 구간"
      : farmDamageRate >= 50
        ? "50~69% 구간"
        : farmDamageRate >= 30
          ? "30~49% 구간"
          : "30% 미만 구간";

  return (
    <div className="space-y-5">
      <ExampleValuesNotice>표본 5구역 중 조사자 확정값이 없는 구역, 필지 2 면적·피해율은 화면 예시 값입니다. 확정값이 들어온 구역만 실측입니다.</ExampleValuesNotice>
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 피해율 검산 · {activeCase.reportNumber}
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">피해율 검산</h1>
          <p className="mt-1 text-[14px] text-[#58616A]">
            감귤밭 5등분 표본조사 실측값과 낙과·낙엽 동시 피해율 산출 근거를 검산합니다.
          </p>
        </div>
        <span className="inline-flex h-8 items-center rounded-full bg-[#EFF6FF] px-3.5 text-[12px] font-bold text-[#1D4ED8]">
          감귤 1그룹 궁천 · 20년생
        </span>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">품종 · 표준수확량</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#1E2124]">4,094 kg/10a</div>
          <div className="mt-1 text-[11px] text-[#64748B]">감귤 1그룹 궁천 · 20년생 (55kg/주)</div>
        </div>
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">필지 1 동시 피해율 (노지)</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#256EF4]">{concurrentRounded}%</div>
          <div className="mt-1 text-[11px] text-[#64748B]">
            낙과 {avgFallenRate.toFixed(0)}% + (1-{(avgFallenRate / 100).toFixed(2)})×낙엽{" "}
            {avgLeafRate.toFixed(0)}% = {concurrentRaw.toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">수확불가 환산면적 (B)</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#256EF4]">
            {totalConverted.toLocaleString("ko-KR")} ㎡
          </div>
          <div className="mt-1 text-[11px] text-[#64748B]">
            노지 {parcel1Converted.toLocaleString("ko-KR")}㎡ + 하우스{" "}
            {parcel2Converted.toLocaleString("ko-KR")}㎡ (경작 {totalArea.toLocaleString("ko-KR")}㎡)
          </div>
        </div>
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">농가단위 피해율 (B/A)</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#16A34A]">{farmDamageRateText}%</div>
          <div className="mt-1 text-[11px] text-[#64748B]">지원 대상과 적용 요건은 별도 확인</div>
        </div>
      </div>

      {/* Main 2-Column Area */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.58fr_1fr]">
        {/* Left Column */}
        <div className="space-y-4">
          {/* 5-Zone Sampling Table */}
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E2124]">
                필지 1 ({activeCase.location} · {activeCase.cropType}) 5등분 표본조사 검산표
              </h2>
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#1D4ED8]">
                5구역 × 대표 1주 = 5주
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-2 text-left text-[13px]">
                <thead>
                  <tr className="rounded-lg bg-[#F4F6F9] text-[12px] text-[#475569]">
                    <th className="rounded-l-lg px-3.5 py-2.5 font-semibold">구역(표본주)</th>
                    <th className="px-3 py-2.5 font-semibold">낙과수</th>
                    <th className="px-3 py-2.5 font-semibold">착과수</th>
                    <th className="px-3 py-2.5 font-semibold">1주당 낙과율 (시각화)</th>
                    <th className="px-3 py-2.5 font-semibold">4가지 평균 낙엽·파엽</th>
                    <th className="rounded-r-lg px-3 py-2.5 font-semibold">판정</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((z) => (
                    <tr key={z.zoneNo} className="bg-white">
                      <td className="rounded-l-lg border-y border-l border-[#E8EDF3] px-3.5 py-2.5 font-medium text-[#1E2124]">
                        {z.zoneNo}구역 · 대표 {z.zoneNo}주
                        {z.isLive && (
                          <span className="ml-1.5 rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                            실측
                          </span>
                        )}
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                        {z.fallen}개
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                        {z.attached}개
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-11 font-bold text-[#1E2124]">
                            {z.fallenRate.toFixed(1)}%
                          </span>
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-[#E5E9F0]">
                            <div
                              className="h-full rounded-full bg-[#256EF4]"
                              style={{ width: `${Math.min(100, z.fallenRate * 2.2)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                        {z.leafRate.toFixed(1)}% (4가지 평균)
                      </td>
                      <td className="rounded-r-lg border-y border-r border-[#E8EDF3] px-3 py-2.5 font-bold text-[#16A34A]">
                        산정 포함
                      </td>
                    </tr>
                  ))}
                  {/* Summary Row */}
                  <tr className="bg-[#EFF6FF]">
                    <td className="rounded-l-lg border-y border-l border-[#BFDBFE] px-3.5 py-2.5 font-bold text-[#1D4ED8]">
                      필지 평균 (÷5주)
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      평균 {avgFallen}
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      평균 {avgAttached}
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-11 font-bold text-[#1D4ED8]">
                          {avgFallenRate.toFixed(1)}%
                        </span>
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-[#DBEAFE]">
                          <div
                            className="h-full rounded-full bg-[#256EF4]"
                            style={{ width: `${Math.min(100, avgFallenRate * 2.2)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      {avgLeafRate.toFixed(1)}% (감귤 적용)
                    </td>
                    <td className="rounded-r-lg border-y border-r border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      기준 충족
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Criteria Auto-Verification */}
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E2124]">
                산정 기준 · 제외 조건 자동 검증
              </h2>
              <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#15803D]">
                전 항목 적합
              </span>
            </div>
            <ul className="space-y-2 text-[13px] text-[#334155]">
              <li className="flex items-center gap-2">
                <GreenCheckIcon />
                <span>
                  낙과율 10% 이하 산정 제외 기준 검증: 평균 {avgFallenRate.toFixed(1)}% (&gt;10%) → 수확기 조사 낙과율 그대로 적용
                </span>
              </li>
              <li className="flex items-center gap-2">
                <GreenCheckIcon />
                <span>
                  낙엽(파엽)율 20% 이하 산정 제외 &amp; 감귤 특례: 평균 {avgLeafRate.toFixed(1)}% (&gt;20%) → 생육단계 구분 없이 그대로 적용
                </span>
              </li>
              <li className="flex items-center gap-2">
                <GreenCheckIcon />
                <span>
                  중복 피해 합산 검증: 과실({avgFallenRate.toFixed(0)}%) + 잎(
                  {Math.round(concurrentRaw - avgFallenRate)}%) + 가지(0%) → 합계 {concurrentRounded}% (상한 100% 이내)
                </span>
              </li>
            </ul>
          </section>

          {/* Parcel 2 Summary */}
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E2124]">
                필지 2 (남원리 125-1 · 하우스감귤 + 비닐하우스) 검산
              </h2>
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#1D4ED8]">
                피해율 {parcel2Rate}% · 환산 {parcel2Converted.toLocaleString("ko-KR")}㎡
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E5E9F0] bg-[#FAFBFC] p-3.5">
                <div className="text-[12px] text-[#64748B]">
                  하우스감귤 ({parcel2Area.toLocaleString("ko-KR")}㎡)
                </div>
                <div className="mt-1 text-[13px] font-bold text-[#1D4ED8]">
                  피해율 {parcel2Rate}% → 환산 {parcel2Converted.toLocaleString("ko-KR")}㎡
                </div>
              </div>
              <div className="rounded-lg border border-[#E5E9F0] bg-[#FAFBFC] p-3.5">
                <div className="text-[12px] text-[#64748B]">비닐하우스 피복 파손 (2019년 설치)</div>
                <div className="mt-1 text-[13px] font-bold text-[#1E2124]">
                  {ledgerForm.facilityDamage}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[#475569]">
                  필지별 수확불가 환산면적 비중 (총 {totalConverted.toLocaleString("ko-KR")}㎡)
                </span>
                <span className="font-bold text-[#1D4ED8]">
                  노지감귤 {parcel1Share}% · 하우스감귤 {parcel2Share}%
                </span>
              </div>
              <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-[#256EF4]"
                  style={{ width: `${parcel1Share}%` }}
                />
                <div
                  className="h-full rounded-full bg-[#60A5FA]"
                  style={{ width: `${parcel2Share}%` }}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Step-by-step Auto Formula Card */}
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E2124]">피해율 단계별 자동 계산</h2>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                소수점 반올림
              </span>
            </div>

            <div className="space-y-3">
              <div className="rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-bold text-[#1E2124]">① 낙과·낙엽(파엽) 동시 피해율</span>
                  <span className="font-bold text-[#1D4ED8]">{concurrentRounded}% (필지 1 최종)</span>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#64748B]">
                  [낙과율 + (1 - 낙과율) × 낙엽율] × 100
                  <br />= [{(avgFallenRate / 100).toFixed(2)} + (1 - {(avgFallenRate / 100).toFixed(2)}) ×{" "}
                  {(avgLeafRate / 100).toFixed(2)}] × 100 = {concurrentRaw.toFixed(1)}% → 반올림{" "}
                  {concurrentRounded}%
                </p>
              </div>

              <div className="rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-bold text-[#1E2124]">② 필지별 수확불가 환산면적 (B)</span>
                  <span className="font-bold text-[#1D4ED8]">
                    합계 B = {totalConverted.toLocaleString("ko-KR")}㎡
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#64748B]">
                  필지 1 (노지감귤): {parcel1Area.toLocaleString("ko-KR")}㎡ × {concurrentRounded}% ={" "}
                  {parcel1Converted.toLocaleString("ko-KR")}㎡
                  <br />
                  필지 2 (하우스감귤): {parcel2Area.toLocaleString("ko-KR")}㎡ × {parcel2Rate}% ={" "}
                  {parcel2Converted.toLocaleString("ko-KR")}㎡
                </p>
              </div>

              <div className="rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-bold text-[#1E2124]">③ 농가단위 피해율 (B / A) 및 지원 판정</span>
                  <span className="font-bold text-[#1D4ED8]">{farmDamageRateText}% 검토 대상</span>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#64748B]">
                  환산면적 B({totalConverted.toLocaleString("ko-KR")}㎡) ÷ 총 경작면적 A(
                  {totalArea.toLocaleString("ko-KR")}㎡)
                  <br />= {farmDamageRate.toFixed(2)}% → 농약대(20~70%) · 정책자금 1년 감면
                </p>
              </div>
            </div>
          </section>

          {/* Support Tier Scale Gauge */}
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-bold text-[#1E2124]">농가단위 피해율 지원 등급 구간</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                <GreenCheckIcon size={12} />
                {farmDamageRateText}% · {tierLabel}
              </span>
            </div>

            <div className="relative mt-5 mb-2">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E9F0]">
                <div
                  className="h-full rounded-full bg-[#256EF4]"
                  style={{ width: `${Math.min(100, Math.max(0, farmDamageRate))}%` }}
                />
              </div>
              <div
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#256EF4] bg-white shadow-sm"
                style={{ left: `${Math.min(98, Math.max(2, farmDamageRate))}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] font-semibold text-[#64748B]">
              <span className="text-[#1D4ED8]">0%</span>
              <span className="text-[#1D4ED8]">20%</span>
              <span className="text-[#1D4ED8]">30%</span>
              <span>50%</span>
              <span>70%</span>
              <span>100%</span>
            </div>
            <p className="mt-2.5 text-[11px] text-[#64748B]">
              기준: 농약대(20~70%) · 정책자금 1년(30~49%) · 생계·2년(50%↑) · 대파대(70%↑)
            </p>
          </section>

          {/* Right Action Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate("ledger-draft")}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#256EF4] text-[14px] font-bold text-white hover:bg-[#1D56C8]"
            >
              검산 완료 · 조사대장 확인
            </button>
            <Link
              href={`/official/reports/${activeCase.liveId}`}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[14px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
            >
              사건 상세로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   09 · 조사대장 확인·보완 및 서류 업로드 (Figma 89:1518)
   ============================================================================ */
export function LedgerDraftView({
  activeCase,
  detail,
  ledgerForm,
  onChangeLedgerForm,
  onNavigate,
}: {
  activeCase: OfficialCaseRow;
  detail: ReportDetail | null;
  ledgerForm: LedgerFormState;
  onChangeLedgerForm: (patch: Partial<LedgerFormState>) => void;
  onNavigate: (view: OfficialView) => void;
}) {
  const rate = ledgerDamageRate(ledgerForm);
  const damageItems = detail?.report.damageItems ?? [];

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onChangeLedgerForm({ uploadedPdfName: file.name });
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사대장 확인·보완 · {activeCase.reportNumber}
      </div>

      {/* Header + Right Stage Pill */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">조사대장 확인·보완</h1>
          <p className="mt-1 text-[14px] text-[#58616A]">
            현장조사반이 작성·전달한 조사대장을 확인·보완하거나 종이 서류를 업로드해 최종 검토·NDMS 확정합니다.
          </p>
        </div>
        <div className="inline-flex h-9 items-center gap-2 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-4 text-[12px]">
          <span className="font-bold text-[#1D4ED8]">1단계 · 현장 제출본 확인·보완</span>
          <span className="text-[#94A3B8]">&rarr;</span>
          <span className="font-semibold text-[#64748B]">2단계 · 최종 검토·NDMS 확정</span>
        </div>
      </div>

      {/* Top Status + PDF Upload Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
          <span className="rounded-full bg-[#256EF4] px-3 py-1 text-[11px] font-bold text-white">
            현장조사반 제출 완료
          </span>
          <span className="font-semibold text-[#1E2124]">
            {activeCase.region} 조사 1팀 · 2026.12.13 제출 (수정·보완 후 보관 및 NDMS 전산 입력 가능)
          </span>
          {ledgerForm.uploadedPdfName && (
            <span className="rounded bg-white px-2.5 py-0.5 text-[12px] font-bold text-[#15803D]">
              첨부됨: {ledgerForm.uploadedPdfName}
            </span>
          )}
        </div>
        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#93C5FD] bg-white px-3.5 text-[12px] font-bold text-[#1D4ED8] hover:bg-[#F8FBFF]">
          <UploadIcon />
          종이 조사대장 PDF 업로드
          <input
            type="file"
            accept=".pdf,image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {/* Section 1: 4x2 Grid */}
      <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#1E2124]">
            1. 피해개요 · 인적사항 · 가족 · 학생 · 조사확인 (1쪽)
          </h2>
          <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#1D4ED8]">
            현장조사반 제출값 수신
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">재해명 · 재해기간*</span>
            <input
              type="text"
              value={ledgerForm.disasterNamePeriod}
              onChange={(e) => onChangeLedgerForm({ disasterNamePeriod: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">조사일자*</span>
            <input
              type="text"
              value={ledgerForm.inspectionDate}
              onChange={(e) => onChangeLedgerForm({ inspectionDate: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">피해농가 성명*</span>
            <input
              type="text"
              value={ledgerForm.farmerName}
              onChange={(e) => onChangeLedgerForm({ farmerName: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">주민등록번호*</span>
            <input
              type="text"
              value={ledgerForm.residentIdMasked}
              onChange={(e) => onChangeLedgerForm({ residentIdMasked: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">주소*</span>
            <input
              type="text"
              value={ledgerForm.address}
              onChange={(e) => onChangeLedgerForm({ address: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">가족사항 (계 / 남·여)*</span>
            <input
              type="text"
              value={ledgerForm.familySummary}
              onChange={(e) => onChangeLedgerForm({ familySummary: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">학생현황 (고등학생)*</span>
            <input
              type="text"
              value={ledgerForm.studentSummary}
              onChange={(e) => onChangeLedgerForm({ studentSummary: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold text-[#475569]">조사확인 서명 (읍·면·동장 / 공무원)*</span>
            <input
              type="text"
              value={ledgerForm.officerSignatures}
              onChange={(e) => onChangeLedgerForm({ officerSignatures: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-medium text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* Section 2 & 3 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#1E2124]">
              2. 농지소유규모 · 농가단위피해율 · 융자 (1쪽)
            </h2>
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
              자동 산출 B/A
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">경작면적 A (소계)*</span>
              <input
                type="number"
                value={ledgerForm.cultivationAreaM2 ?? ""}
                placeholder="미확인"
                onChange={(e) =>
                  onChangeLedgerForm({
                    cultivationAreaM2: e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-semibold text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">수확불가 환산면적 B*</span>
              <input
                type="number"
                value={ledgerForm.convertedDamageM2 ?? ""}
                placeholder="미확인"
                onChange={(e) =>
                  onChangeLedgerForm({
                    convertedDamageM2: e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] font-semibold text-[#1E2124] focus:border-[#256EF4] focus:bg-white focus:outline-none"
              />
            </label>
            <div>
              <span className="text-[12px] font-semibold text-[#475569]">농가단위 피해율 (B/A)</span>
              <div className="mt-1.5 flex h-10 items-center rounded-lg border border-[#93C5FD] bg-[#EFF6FF] px-3 text-[14px] font-bold text-[#1D4ED8]">
                {rate} %
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">소유 / 임차 구분*</span>
              <input
                type="text"
                value={ledgerForm.ownershipSummary}
                onChange={(e) => onChangeLedgerForm({ ownershipSummary: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] text-[#1E2124]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">농업정책자금 융자 상황</span>
              <input
                type="text"
                value={ledgerForm.policyLoanSummary}
                onChange={(e) => onChangeLedgerForm({ policyLoanSummary: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] text-[#1E2124]"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#1E2124]">
              3. 경작지별 피해상황 · 소유/임차 (1쪽)
            </h2>
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
              신고 항목 {damageItems.length}건
            </span>
          </div>

          <div className="space-y-2.5">
            {damageItems.map((item) => (
              <div
                key={item.itemNo}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] px-3.5 py-3 text-[13px]"
              >
                <span className="font-medium text-[#1E2124]">
                  {item.itemNo}. {item.facilityName} · 전체 {formatArea(item.totalAreaM2)} · {activeCase.location}
                </span>
                <span className="font-bold text-[#1D4ED8]">
                  신고 {formatDamageQuantity(item.reportedQuantity)} · 현장 확인값은 조사 결과로 입력
                </span>
              </div>
            ))}
            {damageItems.length === 0 && (
              <p className="rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] px-3.5 py-3 text-[13px] text-[#64748B]">
                신고된 피해 항목 정보를 불러오지 못했습니다.
              </p>
            )}
          </div>

          <p className="mt-3 text-[12px] text-[#64748B]">
            ※ 현장 검산 합계: 경작 A {formatLedgerM2(ledgerForm.cultivationAreaM2)}㎡ · 환산 B{" "}
            {formatLedgerM2(ledgerForm.convertedDamageM2)}㎡ · 농가 피해율 {rate}%
          </p>
        </section>
      </div>

      {/* Section 4 & 5 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#1E2124]">4. 가축 피해상황 (2쪽)</h2>
            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#64748B]">
              해당 없음
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">가축·누에·곤충 피해 여부</span>
              <input
                type="text"
                value={ledgerForm.livestockStatus}
                onChange={(e) => onChangeLedgerForm({ livestockStatus: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] text-[#1E2124]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">총사육규모 / 피해물량·금액</span>
              <input
                type="text"
                value={ledgerForm.livestockAmount}
                onChange={(e) => onChangeLedgerForm({ livestockAmount: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] text-[#1E2124]"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#1E2124]">5. 농업시설 피해상황 (2쪽)</h2>
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
              비닐하우스 1건
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">시설 구분 · 소재지</span>
              <input
                type="text"
                value={ledgerForm.facilitySummary}
                onChange={(e) => onChangeLedgerForm({ facilitySummary: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] text-[#1E2124]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">설치면적 / 설치년도</span>
              <input
                type="text"
                value={ledgerForm.facilityInstalled}
                onChange={(e) => onChangeLedgerForm({ facilityInstalled: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] text-[#1E2124]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#475569]">피해면적(피해율) / 피해액</span>
              <input
                type="text"
                value={ledgerForm.facilityDamage}
                onChange={(e) => onChangeLedgerForm({ facilityDamage: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DCE4] bg-[#F8FAFC] px-3 text-[13px] text-[#1E2124]"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Section 6: Mandatory Consents */}
      <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#1E2124]">
            6. 필수 동의서 확인 및 피해농가 서명 (3쪽)
          </h2>
          <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#15803D]">
            3종 동의 · 서명 완료
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "행정정보 공동이용 동의서 (전자정부법 제36조)",
            "개인정보 수집·이용 동의 (지원 혜택·정책 활용)",
            "개인정보 제3자 제공 동의 (간접지원)",
            `피해농가 확인 서명: ${ledgerForm.farmerName} (인)`,
          ].map((label) => (
            <div
              key={label}
              className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5 text-[12px] font-semibold text-[#15803D]"
            >
              <GreenCheckIcon size={14} />
              <span className="leading-snug">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[12px] text-[#64748B]">
          ※ 읍·면·동 담당 공무원이 현장 제출본(또는 업로드 서류)을 확인·보완한 뒤 최종 검토 및 NDMS 전산 확정을 진행합니다.
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("allocation-done")}
            className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
          >
            배정 결과 보기
          </button>
          <button
            type="button"
            onClick={() => onNavigate("ledger-confirm")}
            className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-[#256EF4] px-5 text-[13px] font-bold text-white hover:bg-[#1D56C8]"
          >
            확인·보완 완료 · 최종 검토
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   10-1 / 10-2 / 10-3 · 조사대장 최종 검토 (Figma 354:816 / 416:1304 / 416:1445)
   ============================================================================ */
export function LedgerConfirmPagesView({
  activeCase,
  ledgerForm,
  onNavigate,
}: {
  activeCase: OfficialCaseRow;
  ledgerForm: LedgerFormState;
  onNavigate: (view: OfficialView) => void;
}) {
  const [page, setPage] = useState<1 | 2 | 3>(1);
  const rate = ledgerDamageRate(ledgerForm);

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사대장 &gt; 최종 검토 · {activeCase.reportNumber}
      </div>

      <div className="border-b border-[#E5E8EB] pb-4">
        <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">조사대장 최종 검토</h1>
        <p className="mt-1 text-[14px] text-[#58616A]">
          읍·면·동 보관용 농가별 조사대장 3쪽을 최종 검토하고 읍·면·동장 확인·NDMS 전산 확정을 완료합니다.
        </p>
      </div>

      {/* Main Split Container (matches 10-1.png, 10-2.png, 10-3.png) */}
      <div className="grid grid-cols-1 gap-5 rounded-2xl border border-[#DCE3EC] bg-[#F4F6F9] p-5 lg:grid-cols-[1.85fr_1fr]">
        {/* Left: Legal Form A4 Preview */}
        <div className="flex flex-col justify-between rounded-xl border border-[#D4DDE8] bg-[#E8EEF6] p-5">
          <div className="mx-auto w-full max-w-[540px] rounded bg-white p-6 text-[#1E2124] shadow-sm ring-1 ring-[#CBD5E1]">
            {page === 1 && (
              <div className="space-y-3 text-[10px]">
                <div className="text-[9px] text-[#475569]">
                  ■ 농업재해 피해조사 보고요령 [별지 제4호서식]
                </div>
                <div className="text-center text-[14px] font-bold tracking-tight">
                  농가별 농업피해 조사대장(읍·면·동 보관용)
                </div>

                {/* 1. 피해개요 */}
                <table className="w-full border-collapse border border-[#334155]">
                  <tbody>
                    <tr className="bg-[#F8FAFC]">
                      <td colSpan={8} className="border border-[#334155] px-2 py-1 font-bold">
                        1. 피해개요 : 재해명{" "}
                        <span className="text-[#1D4ED8]">{ledgerForm.disasterNamePeriod}</span> /
                        조사일자 : <span className="text-[#1D4ED8]">{ledgerForm.inspectionDate}</span>
                      </td>
                    </tr>
                    <tr>
                      <td rowSpan={3} className="w-10 border border-[#334155] bg-[#F8FAFC] px-1 text-center font-semibold">
                        인적<br />사항
                      </td>
                      <td className="w-14 border border-[#334155] bg-[#F8FAFC] px-1.5 py-1 text-center">주소</td>
                      <td className="border border-[#334155] px-1.5 py-1 font-semibold text-[#1D4ED8]">
                        {ledgerForm.address}
                      </td>
                      <td rowSpan={3} className="w-10 border border-[#334155] bg-[#F8FAFC] px-1 text-center font-semibold">
                        가족<br />사항
                      </td>
                      <td className="w-16 border border-[#334155] px-1.5 py-1 text-center">
                        계 <span className="font-bold text-[#1D4ED8]">3</span>명
                      </td>
                      <td rowSpan={3} className="w-10 border border-[#334155] bg-[#F8FAFC] px-1 text-center font-semibold">
                        학생<br />현황
                      </td>
                      <td className="border border-[#334155] px-1.5 py-1 text-center">
                        계 <span className="font-bold text-[#1D4ED8]">0</span>명
                      </td>
                      <td className="border border-[#334155] bg-[#F8FAFC] px-1.5 py-1 text-center font-semibold">
                        서명
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-[#334155] bg-[#F8FAFC] px-1.5 py-1 text-center">성명</td>
                      <td className="border border-[#334155] px-1.5 py-1 font-bold text-[#1D4ED8]">
                        {ledgerForm.farmerName}
                      </td>
                      <td className="border border-[#334155] px-1.5 py-1 text-center">
                        남 <span className="font-bold text-[#1D4ED8]">2</span>
                      </td>
                      <td rowSpan={2} className="border border-[#334155] px-1.5 py-1 text-[9px] text-[#475569]">
                        소재지: {activeCase.region}
                        <br />
                        해당 없음
                      </td>
                      <td className="border border-[#334155] px-1.5 py-1 text-center">
                        읍·면장 <span className="font-bold text-[#1D4ED8]">김○○</span> 인
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-[#334155] bg-[#F8FAFC] px-1.5 py-1 text-center">주민번호</td>
                      <td className="border border-[#334155] px-1.5 py-1 font-semibold text-[#1D4ED8]">
                        {ledgerForm.residentIdMasked}
                      </td>
                      <td className="border border-[#334155] px-1.5 py-1 text-center">
                        여 <span className="font-bold text-[#1D4ED8]">1</span>
                      </td>
                      <td className="border border-[#334155] px-1.5 py-1 text-center">
                        공무원 <span className="font-bold text-[#1D4ED8]">이○○</span> 인
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="text-[9px] text-[#475569]">
                  ※ 읍·면·동장은 농가별 농업피해조사대장의 정확성 여부를 확인하고 서명날인
                </div>

                {/* 2. 농지소유규모 */}
                <div className="font-bold">2. 농지소유규모·농가단위피해율 및 융자상황</div>
                <table className="w-full border-collapse border border-[#334155] text-center">
                  <thead>
                    <tr className="bg-[#F8FAFC]">
                      <th className="border border-[#334155] px-1.5 py-1">구분</th>
                      <th className="border border-[#334155] px-1.5 py-1">경작면적 (A)</th>
                      <th className="border border-[#334155] px-1.5 py-1">수확할 수 없는 환산면적 (B)</th>
                      <th className="border border-[#334155] px-1.5 py-1">농가단위 피해율 (B/A)</th>
                      <th className="border border-[#334155] px-1.5 py-1">농업정책자금 융자 상황</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-[#334155] bg-[#F8FAFC] py-1 font-semibold">소계</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">
                        {formatLedgerM2(ledgerForm.cultivationAreaM2)} ㎡
                      </td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">
                        {formatLedgerM2(ledgerForm.convertedDamageM2)} ㎡
                      </td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">{rate}%</td>
                      <td className="border border-[#334155] py-1 font-semibold text-[#1D4ED8]">
                        {ledgerForm.policyLoanSummary}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-[#334155] bg-[#F8FAFC] py-1">소유</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">
                        {formatLedgerM2(ledgerForm.cultivationAreaM2)}
                      </td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">
                        {formatLedgerM2(ledgerForm.convertedDamageM2)}
                      </td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">{rate}%</td>
                      <td className="border border-[#334155] py-1 text-[#64748B]">농축산경영자금</td>
                    </tr>
                    <tr>
                      <td className="border border-[#334155] bg-[#F8FAFC] py-1">임차</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">0</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">0</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">0.0%</td>
                      <td className="border border-[#334155] py-1 text-[#64748B]">-</td>
                    </tr>
                  </tbody>
                </table>

                {/* 3. 경작지별 피해상황 */}
                <div className="font-bold">3. 경작지별 피해상황</div>
                <table className="w-full border-collapse border border-[#334155] text-center">
                  <thead>
                    <tr className="bg-[#F8FAFC]">
                      <th className="border border-[#334155] px-1 py-1">구분</th>
                      <th className="border border-[#334155] px-1 py-1">소재지 (면·리·번지)</th>
                      <th className="border border-[#334155] px-1 py-1">면적(㎡)</th>
                      <th className="border border-[#334155] px-1 py-1">작물명</th>
                      <th className="border border-[#334155] px-1 py-1">피해율</th>
                      <th className="border border-[#334155] px-1 py-1">환산면적(㎡)</th>
                      <th className="border border-[#334155] px-1 py-1">계</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-[#334155] bg-[#F8FAFC] py-1 font-semibold">계</td>
                      <td className="border border-[#334155] py-1">-</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">
                        {formatLedgerM2(ledgerForm.cultivationAreaM2)}
                      </td>
                      <td className="border border-[#334155] py-1">감귤 2필지</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">{rate}%</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">
                        {formatLedgerM2(ledgerForm.convertedDamageM2)}
                      </td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">
                        {formatLedgerM2(ledgerForm.convertedDamageM2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-[#334155] py-1">전</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">남원 남원리 123-4</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">3,300</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">노지감귤</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">48%</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">1,584</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">1,584</td>
                    </tr>
                    <tr>
                      <td className="border border-[#334155] py-1">전</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">남원 남원리 125-1</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">1,650</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">하우스감귤</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">38%</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">627</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">627</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {page === 2 && (
              <div className="space-y-4 text-[10px]">
                <div className="font-bold text-[11px]">4. 가축 피해상황</div>
                <table className="w-full border-collapse border border-[#334155] text-center">
                  <thead>
                    <tr className="bg-[#F8FAFC]">
                      <th colSpan={2} className="border border-[#334155] py-1.5">구분</th>
                      <th className="border border-[#334155] py-1.5">총사육규모</th>
                      <th className="border border-[#334155] py-1.5">피해 물량</th>
                      <th className="border border-[#334155] py-1.5">피해 금액</th>
                      <th className="border border-[#334155] py-1.5">피해율</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td rowSpan={5} className="w-12 border border-[#334155] bg-[#F8FAFC] font-semibold">가축</td>
                      <td className="border border-[#334155] py-1 font-semibold">소계</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">0 마리</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">0 마리</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">0 천원</td>
                      <td className="border border-[#334155] py-1 text-[#1D4ED8]">0%</td>
                    </tr>
                    {["소 (한육우·젖소)", "돼지", "닭 (육계·산란계)", "오리 · 기타 축종"].map((row) => (
                      <tr key={row}>
                        <td className="border border-[#334155] py-1">{row}</td>
                        <td className="border border-[#334155] py-1 text-[#94A3B8]">-</td>
                        <td className="border border-[#334155] py-1 text-[#94A3B8]">-</td>
                        <td className="border border-[#334155] py-1 text-[#94A3B8]">-</td>
                        <td className="border border-[#334155] py-1 text-[#94A3B8]">-</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={2} className="border border-[#334155] bg-[#F8FAFC] py-1 font-semibold">
                        누에 · 곤충 소계
                      </td>
                      <td colSpan={4} className="border border-[#334155] py-1 font-semibold text-[#1D4ED8]">
                        {ledgerForm.livestockStatus}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="pt-1">
                  <div className="font-bold text-[11px]">5. 농업시설 피해상황</div>
                  <div className="text-[9px] text-[#475569]">[비닐하우스, 축사, 잠실, 기타(읍·면보관용)]</div>
                </div>
                <table className="w-full border-collapse border border-[#334155] text-center">
                  <thead>
                    <tr className="bg-[#F8FAFC]">
                      <th className="border border-[#334155] px-1 py-1">구분</th>
                      <th className="border border-[#334155] px-1 py-1">소재지</th>
                      <th className="border border-[#334155] px-1 py-1">설치면적</th>
                      <th className="border border-[#334155] px-1 py-1">피해율</th>
                      <th className="border border-[#334155] px-1 py-1">설치년도</th>
                      <th className="border border-[#334155] px-1 py-1">피해면적</th>
                      <th className="border border-[#334155] px-1 py-1">피해액</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-[#334155] bg-[#F8FAFC] py-1 font-semibold">소계</td>
                      <td className="border border-[#334155] py-1">-</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">1,650 ㎡</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">39%</td>
                      <td className="border border-[#334155] py-1">-</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">650 ㎡</td>
                      <td className="border border-[#334155] py-1 font-bold text-[#1D4ED8]">12,400 천원</td>
                    </tr>
                    <tr>
                      <td className="border border-[#334155] py-1.5 font-semibold text-[#1D4ED8]">비닐하우스</td>
                      <td className="border border-[#334155] py-1.5 text-[#1D4ED8]">남원읍 남원리 125-1</td>
                      <td className="border border-[#334155] py-1.5 text-[#1D4ED8]">1,650</td>
                      <td className="border border-[#334155] py-1.5 text-[#1D4ED8]">39%</td>
                      <td className="border border-[#334155] py-1.5 text-[#1D4ED8]">2019년</td>
                      <td className="border border-[#334155] py-1.5 text-[#1D4ED8]">650</td>
                      <td className="border border-[#334155] py-1.5 text-[#1D4ED8]">12,400</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {page === 3 && (
              <div className="space-y-4 text-[10px]">
                {[
                  {
                    title: "행정정보 공동이용 동의서",
                    body: "본인은 이 건 업무처리와 관련하여 담당 공무원이 「전자정부법」 제36조제1항에 따른 행정정보의 공동이용을 통해 주민등록표 등본, 소득금액 증명, 가족관계증명서, 농업경영체등록확인서, 축산업허가(등록)증을 확인하는 것에 동의합니다.",
                    note: "* 동의하지 않는 경우에는 신고인이 직접 관련 서류를 제출해야 합니다.",
                  },
                  {
                    title: "개인정보 수집 · 이용 동의",
                    body: "본인의 조사대장에 따라 취득한 개인정보를 특별자치시장·특별자치도지사·시장·군수·구청장이 각종 지원 혜택의 확인, 농업재해 정책 활용 등을 위한 자료로 수집·이용하는 것에 동의합니다.",
                    note: null,
                  },
                  {
                    title: "개인정보 제3자 제공 · 활용 동의",
                    body: "본인의 조사대장에 따라 취득한 개인정보를 특별자치시장·특별자치도지사·시장·군수·구청장이 농업정책자금 상환연기·이자감면 등 간접 지원을 위한 자료로 공공기관 및 「자연재난 구호 및 복구 비용 부담기준 등에 관한 규정」 제12조제2항 각 호의 기관에서 활용할 수 있도록 관련 정보를 제공하는 것에 동의합니다.",
                    note: "* 동의하지 않으면 「자연재난 구호 및 복구 비용 부담기준 등에 관한 규정」 제12조제2항 각 호의 기관에 관한 서류를 직접 제출해야 합니다.",
                  },
                ].map((block) => (
                  <div key={block.title} className="border-b border-[#334155] pb-3 last:border-b-0">
                    <div className="bg-[#CBD5E1] py-1 text-center text-[11px] font-bold text-[#1E2124]">
                      {block.title}
                    </div>
                    <p className="mt-2 leading-relaxed text-[#334155]">{block.body}</p>
                    {block.note && <p className="mt-1 text-[9px] text-[#64748B]">{block.note}</p>}
                    <div className="mt-3 flex items-center justify-end gap-4 text-[10px]">
                      <span>피해농가</span>
                      <span className="font-bold text-[#1D4ED8]">{ledgerForm.farmerName} (인)</span>
                      <span className="text-[#64748B]">(서명 또는 인)</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 text-[12px] font-bold text-[#334155]">{page} / 3쪽</div>
        </div>

        {/* Right: Page Switcher + Confirm Box */}
        <aside className="flex flex-col rounded-xl border border-[#DCE3EC] bg-white p-5">
          <h2 className="text-[18px] font-bold text-[#1E2124]">농가별 농업피해 조사대장</h2>
          <p className="mt-1 text-[13px] text-[#64748B]">
            현장 제출·보완값이 3쪽 보관 서식에 반영됨
          </p>

          <div className="mt-4">
            <div className="text-[12px] font-bold text-[#334155]">페이지 선택</div>
            <div className="mt-2 space-y-2">
              {(
                [
                  { num: 1, label: "1쪽 피해개요·농지" },
                  { num: 2, label: "2쪽 가축·농업시설" },
                  { num: 3, label: "3쪽 동의서" },
                ] as const
              ).map((item) => {
                const active = page === item.num;
                return (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => setPage(item.num)}
                    className={`flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border text-[13px] font-bold transition ${
                      active
                        ? "border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-[#DCE3EC] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="my-5 border-t border-[#E5E9F0]" />

          <div className="space-y-2.5 text-[13px]">
            <div className="font-bold text-[#1E2124]">최종 검토·확정 확인</div>
            {page === 1 && (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">농가·피해율</span>
                  <span className="font-bold text-[#1E2124]">
                    {ledgerForm.farmerName} · {rate}%
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">면적(A/B)</span>
                  <span className="font-bold text-[#1E2124]">
                    {formatLedgerM2(ledgerForm.cultivationAreaM2)}/
                    {formatLedgerM2(ledgerForm.convertedDamageM2)}㎡
                  </span>
                </div>
                <p className="pt-1 text-[12px] text-[#64748B]">
                  읍·면·동 보관본 생성 · NDMS 전산 확정 대상
                </p>
              </>
            )}
            {page === 2 && (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">가축·시설</span>
                  <span className="font-bold text-[#1E2124]">가축 없음 · 하우스 1건</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">비닐하우스</span>
                  <span className="text-right font-bold text-[#1E2124]">
                    설치 1,650㎡ · 파손 650㎡ (39%)
                  </span>
                </div>
                <p className="pt-1 text-[12px] text-[#64748B]">
                  2쪽 가축(해당 없음) · 비닐하우스 피해액 1,240만원
                </p>
              </>
            )}
            {page === 3 && (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">동의 항목</span>
                  <span className="font-bold text-[#1E2124]">동의서 3종 · 서명 완료</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">농가 서명</span>
                  <span className="font-bold text-[#1E2124]">
                    피해농가 {ledgerForm.farmerName} (인) 확인
                  </span>
                </div>
                <p className="pt-1 text-[12px] text-[#64748B]">
                  3쪽 행정정보 공동이용 · 개인정보 수집 · 제3자 제공
                </p>
              </>
            )}
          </div>

          <div className="mt-auto space-y-2.5 pt-6">
            <button
              type="button"
              onClick={() => onNavigate("recovery-report")}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#256EF4] text-[14px] font-bold text-white hover:bg-[#1D56C8]"
            >
              검토 완료 · 복구비 확인
            </button>
            <button
              type="button"
              onClick={() => onNavigate("ledger-draft")}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[13px] font-semibold text-[#1D4ED8] hover:bg-[#F8FBFF]"
            >
              확인·보완 화면으로 돌아가기
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ============================================================================
   11 · 복구비 소요내역 및 시·군 보고 (Figma 387:587)
   ============================================================================ */
export function RecoveryReportView({
  allCases,
  onConfirmNdms,
  onNavigate,
}: {
  allCases: OfficialCaseRow[];
  onConfirmNdms: () => void;
  onNavigate: (view: OfficialView) => void;
}) {
  const farmCount = Math.max(allCases.length, 36);

  return (
    <div className="space-y-5">
      <ExampleValuesNotice>복구비 금액과 분담 비율은 서식 예시 값입니다. 실제 집계 값이 아닙니다.</ExampleValuesNotice>
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사대장 &gt; 복구비 소요내역 및 시·군 보고
      </div>

      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">복구비 소요내역</h1>
        <p className="mt-1 text-[14px] text-[#58616A]">
          확정된 농가별 조사대장 {farmCount}건을 집계해 복구비 소요내역과 국고·지방비 분담액을 자동 산출합니다.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">사유시설 복구비 총계</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#1E2124]">584.2 백만원</div>
          <div className="mt-1 text-[11px] text-[#64748B]">농작물·비닐하우스·간접지원 합계</div>
        </div>
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">재난지원금 (국고 70 · 지방 30)</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#256EF4]">469.4 백만원</div>
          <div className="mt-1 text-[11px] text-[#64748B]">국고 328.6 · 지방비 140.8 백만원</div>
        </div>
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">정책자금 이자감면·상환연기</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#16A34A]">31 농가</div>
          <div className="mt-1 text-[11px] text-[#64748B]">피해율 30~49%: 17호 / 50%↑: 14호</div>
        </div>
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#64748B]">관외출입 경작자</div>
          <div className="mt-1.5 text-[22px] font-bold text-[#EA580C]">4 농가</div>
          <div className="mt-1 text-[11px] text-[#64748B]">타 시·군 주소 경작자 별도 통보</div>
        </div>
      </div>

      {/* Main 2-Column Area */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-4">
          {/* Summary Table */}
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E2124]">
                사유시설 복구비 소요내역 총괄 (단위: 백만원)
              </h2>
              <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#15803D]">
                우박 30ha 기준 충족
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-2 text-left text-[13px]">
                <thead>
                  <tr className="bg-[#F4F6F9] text-[12px] text-[#475569]">
                    <th className="rounded-l-lg px-3.5 py-2.5 font-semibold">항목 구분</th>
                    <th className="px-3 py-2.5 font-semibold">물량</th>
                    <th className="px-3 py-2.5 font-semibold">재난지원금(국70·지30)</th>
                    <th className="px-3 py-2.5 font-semibold">융자</th>
                    <th className="px-3 py-2.5 font-semibold">자부담</th>
                    <th className="rounded-r-lg px-3 py-2.5 font-semibold">합계</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      item: "농작물 · 농약대 (과수 333원/㎡)",
                      qty: "112.2 ha",
                      grant: "373.6 (보조 100%)",
                      loan: "0.0",
                      self: "0.0",
                      total: "373.6",
                    },
                    {
                      item: "농작물 · 대파대 (1,614원/㎡)",
                      qty: "2.14 ha",
                      grant: "17.3 (보조 50%)",
                      loan: "10.4",
                      self: "6.9",
                      total: "34.6",
                    },
                    {
                      item: "시설물 · 비닐하우스 파손",
                      qty: "11,400 ㎡",
                      grant: "52.5 (보조 35%)",
                      loan: "82.5",
                      self: "15.0",
                      total: "150.0",
                    },
                    {
                      item: "간접지원 · 경영안정 / 학자금",
                      qty: "14 농가",
                      grant: "26.0 (지원금)",
                      loan: "—",
                      self: "—",
                      total: "26.0",
                    },
                  ].map((row) => (
                    <tr key={row.item} className="bg-white">
                      <td className="rounded-l-lg border-y border-l border-[#E8EDF3] px-3.5 py-2.5 font-medium text-[#1E2124]">
                        {row.item}
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                        {row.qty}
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                        {row.grant}
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                        {row.loan}
                      </td>
                      <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                        {row.self}
                      </td>
                      <td className="rounded-r-lg border-y border-r border-[#E8EDF3] px-3 py-2.5 font-bold text-[#1E2124]">
                        {row.total}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#EFF6FF]">
                    <td className="rounded-l-lg border-y border-l border-[#BFDBFE] px-3.5 py-2.5 font-bold text-[#1D4ED8]">
                      사유시설 총계
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      {farmCount} 농가
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      469.4 (국328.6·지140.8)
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      92.9
                    </td>
                    <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      21.9
                    </td>
                    <td className="rounded-r-lg border-y border-r border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                      584.2
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Auto Formula Card */}
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E2124]">복구비 자동 산정 공식</h2>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                자동 적용
              </span>
            </div>
            <ol className="space-y-2 text-[13px] text-[#334155]">
              <li>① 재난지원금 분담 비율: 국고 보조 70% + 지방비 보조 30%</li>
              <li>② 항목별 재난지원금 = 항목별 재난지수 ÷ (총재난지수 - 간접지원지수) × (총재난지원금액 - 간접지원금액)</li>
              <li>③ 항목별 자부담 = 항목별 복구비용 산정기준단가 × 피해면적(물량) × 자부담율(%)</li>
            </ol>
          </section>
        </div>

        {/* Right Column: Auto-Generated Linked Reports + Actions */}
        <div className="space-y-4">
          <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E2124]">연계 행정 보고서 자동 생성 (4종)</h2>
              <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                4종 완비
              </span>
            </div>
            <div className="space-y-2.5">
              {[
                {
                  title: "피해발생 상황 보고",
                  badge: "자동 생성",
                  desc: "최초·일일·최종 보고 · 작물(ha) / 시설(동·㎡) / 가축 집계",
                  target: "situation-report" as OfficialView,
                },
                {
                  title: "농업재해 복구비 소요내역",
                  badge: "산출 완료",
                  desc: "시군구별 피해현황 · 경영안정 · 학자금 · 정책자금 감면",
                  target: "recovery-report" as OfficialView,
                },
                {
                  title: "관외출입 경작자 피해 현황",
                  badge: "4건 분류",
                  desc: "타 시·군 주소 경작자 4농가 피해·총재난지수 별도 통보",
                  target: "situation-report" as OfficialView,
                },
                {
                  title: "농가별 농업피해 조사대장",
                  badge: `${farmCount}건 확정`,
                  desc: "읍·면·동 보관용 3쪽 서식 · 동의서 3종 및 연명 확인",
                  target: "ledger-confirm" as OfficialView,
                },
              ].map((doc) => (
                <button
                  key={doc.title}
                  type="button"
                  onClick={() => onNavigate(doc.target)}
                  className="block w-full cursor-pointer rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] p-3.5 text-left transition hover:border-[#93C5FD] hover:bg-[#F5F9FF]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-[#1E2124]">{doc.title}</span>
                    <span className="text-[12px] font-bold text-[#1D4ED8]">{doc.badge}</span>
                  </div>
                  <p className="mt-1 text-[12px] text-[#64748B]">{doc.desc}</p>
                </button>
              ))}
            </div>
          </section>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate("situation-report")}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[13px] font-bold text-[#1E2124] hover:bg-[#F8FAFC]"
            >
              상황 보고 · 관외출입 경작자 상세 보기
            </button>
            <button
              type="button"
              onClick={onConfirmNdms}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#256EF4] text-[14px] font-bold text-white hover:bg-[#1D56C8]"
            >
              복구비 소요내역 확정 · NDMS 전산 저장
            </button>
            <button
              type="button"
              onClick={() => onNavigate("ledger-confirm")}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
            >
              조사대장 서류 확인으로 돌아가기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   12 · 피해발생 상황 보고 · 관외출입 경작자 상세 (Figma 407:509)
   ============================================================================ */
export function SituationReportView({
  allCases,
  onConfirmNdms,
  onNavigate,
}: {
  allCases: OfficialCaseRow[];
  onConfirmNdms: () => void;
  onNavigate: (view: OfficialView) => void;
}) {
  const namwonCount = allCases.filter((c) => c.region === "남원읍").length || 18;
  const seongsanCount = allCases.filter((c) => c.region === "성산읍").length || 12;
  const pyoseonCount = allCases.filter((c) => c.region === "표선면").length || 6;
  const totalCount = namwonCount + seongsanCount + pyoseonCount;

  return (
    <div className="space-y-5">
      <ExampleValuesNotice>상황보고의 인력·건수·금액 중 신고 목록에서 오지 않은 값은 서식 예시 값입니다.</ExampleValuesNotice>
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사대장 &gt; 복구비 소요내역 &gt; 상황 보고 · 관외출입 상세
      </div>

      {/* Header + Right Report Time Pill */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#1E2124]">
            상황 보고 · 관외 경작자
          </h1>
          <p className="mt-1 text-[14px] text-[#58616A]">
            확정된 {totalCount}농가 조사대장 데이터를 바탕으로 시·군 최종 상황 보고와 관외출입 경작자 현황을 자동 집계합니다.
          </p>
        </div>
        <span className="inline-flex h-8 items-center rounded-full bg-[#EFF6FF] px-3.5 text-[12px] font-bold text-[#1D4ED8]">
          보고일시 2026.12.13 18:00 · 최종 보고
        </span>
      </div>

      {/* Card 1: Final Situation Report */}
      <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#1E2124]">피해발생 상황(최종) 보고</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#15803D]">
            <GreenCheckIcon size={12} />
            자동 집계 완료
          </span>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-[#F8FAFC] px-4 py-2.5 text-[12px]">
          <span className="font-bold text-[#1E2124]">발생일시: 2026.12.06 14:20</span>
          <span className="text-[#475569]">기상상황: 서귀포시 동부 우박 특보 (최대 직경 1.8cm)</span>
          <span className="font-bold text-[#1D4ED8]">피해원인: 국지성 우박</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-2 text-left text-[13px]">
            <thead>
              <tr className="bg-[#F4F6F9] text-[12px] text-[#475569]">
                <th className="rounded-l-lg px-3.5 py-2.5 font-semibold">피해 현황 구분</th>
                <th className="px-3 py-2.5 font-semibold">소계</th>
                <th className="px-3 py-2.5 font-semibold">남원읍 ({namwonCount}건)</th>
                <th className="px-3 py-2.5 font-semibold">성산읍 ({seongsanCount}건)</th>
                <th className="px-3 py-2.5 font-semibold">표선면 ({pyoseonCount}건)</th>
                <th className="rounded-r-lg px-3 py-2.5 font-semibold">추정 피해액 (백만원)</th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  kind: "농작물 (감귤·채소 · ha)",
                  total: "114.34 ha",
                  namwon: "62.40 ha",
                  seongsan: "35.10 ha",
                  pyoseon: "16.84 ha",
                  amount: "408.2",
                  highlight: true,
                },
                {
                  kind: "시설물 · 비닐하우스 (동/㎡)",
                  total: "18동 / 11,400㎡",
                  namwon: "10동 / 6,200㎡",
                  seongsan: "5동 / 3,300㎡",
                  pyoseon: "3동 / 1,900㎡",
                  amount: "150.0",
                  highlight: true,
                },
                {
                  kind: "가축 · 소·돼지·닭 (마리)",
                  total: "0 마리 (해당 없음)",
                  namwon: "0",
                  seongsan: "0",
                  pyoseon: "0",
                  amount: "0.0",
                  highlight: false,
                },
              ].map((row) => (
                <tr key={row.kind} className="bg-white">
                  <td className="rounded-l-lg border-y border-l border-[#E8EDF3] px-3.5 py-2.5 font-medium text-[#1E2124]">
                    {row.kind}
                  </td>
                  <td
                    className={`border-y border-[#E8EDF3] px-3 py-2.5 ${
                      row.highlight ? "font-bold text-[#1D4ED8]" : "text-[#475569]"
                    }`}
                  >
                    {row.total}
                  </td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                    {row.namwon}
                  </td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                    {row.seongsan}
                  </td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">
                    {row.pyoseon}
                  </td>
                  <td className="rounded-r-lg border-y border-r border-[#E8EDF3] px-3 py-2.5 font-bold text-[#1E2124]">
                    {row.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-2 text-[12px] text-[#64748B]">
          조치사항 및 계획: 읍·면·동 현장조사반 5팀(담당 공무원 6명) 파견 완료 · 농가별 조사대장 {totalCount}건 보관 및 NDMS 전산 확정 · 도청·농식품부 최종 보고 예정
        </p>
      </section>

      {/* Card 2: Out-of-jurisdiction Farmers */}
      <section className="rounded-xl border border-[#DCE3EC] bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#1E2124]">
            관외출입 경작자 농업 피해 현황 (타 시·군 주소지 통보 대상)
          </h2>
          <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-[11px] font-bold text-[#C2410C]">
            4농가 별도 분류
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-2 text-left text-[13px]">
            <thead>
              <tr className="bg-[#F4F6F9] text-[12px] text-[#475569]">
                <th className="rounded-l-lg px-3.5 py-2.5 font-semibold">경작자 주소 (거주지)</th>
                <th className="px-3 py-2.5 font-semibold">성명</th>
                <th className="px-3 py-2.5 font-semibold">전화번호</th>
                <th className="px-3 py-2.5 font-semibold">작물 · 시설</th>
                <th className="px-3 py-2.5 font-semibold">농지 소재지</th>
                <th className="px-3 py-2.5 font-semibold">면적(㎡)</th>
                <th className="px-3 py-2.5 font-semibold">피해율</th>
                <th className="px-3 py-2.5 font-semibold">복구비 소요액</th>
                <th className="rounded-r-lg px-3 py-2.5 font-semibold">총 재난지수</th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  residence: "제주시 아라일동 1420",
                  name: "강○○",
                  phone: "010-23**-1104",
                  crop: "노지감귤(궁천)",
                  farm: "남원읍 남원리 214",
                  area: "3,960㎡",
                  rate: "46%",
                  cost: "13.2 백만원",
                  index: "440",
                },
                {
                  residence: "제주시 노형동 918-2",
                  name: "고○○",
                  phone: "010-41**-8821",
                  crop: "하우스감귤",
                  farm: "남원읍 위미리 88-3",
                  area: "2,400㎡",
                  rate: "52%",
                  cost: "18.6 백만원",
                  index: "620",
                },
                {
                  residence: "제주시 연동 312-11",
                  name: "현○○",
                  phone: "010-77**-3019",
                  crop: "노지감귤(궁천)",
                  farm: "성산읍 신산리 501",
                  area: "2,970㎡",
                  rate: "38%",
                  cost: "9.9 백만원",
                  index: "330",
                },
                {
                  residence: "제주시 화북이동 604",
                  name: "양○○",
                  phone: "010-89**-4510",
                  crop: "비닐하우스",
                  farm: "표선면 표선리 119",
                  area: "1,650㎡",
                  rate: "41%",
                  cost: "14.5 백만원",
                  index: "485",
                },
              ].map((row) => (
                <tr key={row.residence} className="bg-white">
                  <td className="rounded-l-lg border-y border-l border-[#E8EDF3] px-3.5 py-2.5 text-[#1E2124]">
                    {row.residence}
                  </td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">{row.name}</td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">{row.phone}</td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">{row.crop}</td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">{row.farm}</td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">{row.area}</td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 font-bold text-[#1E2124]">
                    {row.rate}
                  </td>
                  <td className="border-y border-[#E8EDF3] px-3 py-2.5 text-[#334155]">{row.cost}</td>
                  <td className="rounded-r-lg border-y border-r border-[#E8EDF3] px-3 py-2.5 font-bold text-[#1D4ED8]">
                    {row.index}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#EFF6FF]">
                <td className="rounded-l-lg border-y border-l border-[#BFDBFE] px-3.5 py-2.5 font-bold text-[#1D4ED8]">
                  관외출입 합계 (제주시 통보)
                </td>
                <td colSpan={2} className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                  4농가
                </td>
                <td className="border-y border-[#BFDBFE] px-3 py-2.5 text-[#334155]">감귤 · 하우스</td>
                <td className="border-y border-[#BFDBFE] px-3 py-2.5 text-[#334155]">서귀포시 3개 읍·면</td>
                <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                  10,980㎡
                </td>
                <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                  평균 44%
                </td>
                <td className="border-y border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                  56.2 백만원
                </td>
                <td className="rounded-r-lg border-y border-r border-[#BFDBFE] px-3 py-2.5 font-bold text-[#1D4ED8]">
                  1,875
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => onNavigate("recovery-report")}
          className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-bold text-[#1E2124] hover:bg-[#F8FAFC]"
        >
          복구비 소요내역으로 돌아가기
        </button>
        <button
          type="button"
          onClick={onConfirmNdms}
          className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-[#256EF4] px-5 text-[13px] font-bold text-white hover:bg-[#1D56C8]"
        >
          최종 보고서 확정 · NDMS 전산 저장
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   13 · 조사대장 보관 및 NDMS 전산 확정 완료 (Figma 89:1801)
   ============================================================================ */
export function LedgerDoneView({
  activeCase,
  ledgerForm,
  onNavigate,
}: {
  activeCase: OfficialCaseRow;
  ledgerForm: LedgerFormState;
  onNavigate: (view: OfficialView) => void;
}) {
  const rate = ledgerDamageRate(ledgerForm);

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E8EB] pb-2.5 text-[12px] text-[#64748B]">
        홈 &gt; 행정 업무 &gt; 조사대장 저장 결과
      </div>

      <div className="border-b border-[#E5E8EB] pb-4">
        <h1 className="text-[28px] font-bold tracking-tight text-[#1E2124]">
          NDMS 전산 확정을 완료했습니다
        </h1>
        <p className="mt-1.5 text-[15px] text-[#58616A]">
          읍·면·동 보관용 조사대장 저장 및 NDMS 전산 등록이 완료되었습니다.
        </p>
      </div>

      <section className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5">
        <div className="flex items-center gap-2 text-[14px] font-bold text-[#15803D]">
          <GreenCheckCircleOutline size={18} />
          <span>보관 · NDMS 전산 확정 완료</span>
        </div>
        <p className="mt-2 text-[13px] font-medium text-[#166534]">
          {activeCase.reportNumber} · 현장 환산면적{" "}
          {formatLedgerM2(ledgerForm.convertedDamageM2)}㎡ (농가단위 피해율 {rate}%) · 읍·면·동 보관 및 NDMS 전산 확정이 완료되었습니다.
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/official/reports/${activeCase.liveId}`}
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#256EF4] px-5 text-[14px] font-bold text-white hover:bg-[#1D56C8]"
        >
          <DocumentIcon />
          신고 상세 보기
        </Link>
        <button
          type="button"
          onClick={() => onNavigate("dashboard")}
          className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-[#94A3B8] bg-white px-5 text-[14px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
        >
          대시보드로 돌아가기
        </button>
      </div>
    </div>
  );
}

export type { ReportDetail };

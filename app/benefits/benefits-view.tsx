"use client";

import Link from "next/link";
import { useState } from "react";

import { formatArea } from "../lib/format";

export interface BenefitReportOption {
  id: number;
  label: string;
  region: string;
  cropType: string;
  damageAreaM2: number;
  cultivationAreaM2: number;
}

const PESTICIDE_UNIT_KRW_PER_M2 = 333; // 2026 과수류 농약대 고시 기준 (1ha 약 333만 원)

export function BenefitsView({ options }: { options: BenefitReportOption[] }) {
  const [selectedId, setSelectedId] = useState<number>(options[0]?.id ?? 0);
  const [insured, setInsured] = useState(false);

  const active = options.find((item) => item.id === selectedId) ?? options[0];
  const area = active?.damageAreaM2 ?? 1800;
  const cultivation = active?.cultivationAreaM2 ?? 3300;
  const damageRate = cultivation > 0 ? Math.min(100, Math.round((area / cultivation) * 100)) : 55;
  const pesticideManWon = Math.max(1, Math.round((area * PESTICIDE_UNIT_KRW_PER_M2) / 10000));
  const loanExemption =
    damageRate >= 50 ? "2년 감면" : damageRate >= 30 ? "1년 감면" : "원칙 제외 (30% 미만)";
  const eligible = damageRate >= 30;

  return (
    <div className="ax-two-col">
      {/* 좌측 / 상단: 한눈에 보는 내 예상 보상 · 지원금 */}
      <section className="ax-panel" aria-label="예상 피해보상 및 지원금 요약">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[18px] font-bold tracking-tight text-[var(--foreground)] min-[900px]:text-[20px]">
            한눈에 보는 내 예상 보상 · 지원금
          </h1>
          <span className="rounded-full bg-[var(--peach-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent)]">
            2026 농식품부 고시 기준
          </span>
        </div>

        {/* 신고 선택 & 보험 가입 여부 확인 토글 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {options.length > 1 ? (
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="신고 건 선택">
              {options.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={opt.id === active?.id}
                  onClick={() => setSelectedId(opt.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition ${
                    opt.id === active?.id
                      ? "border-[var(--accent)] bg-[var(--peach-soft)] text-[var(--active)]"
                      : "border-[var(--line-strong)] bg-white text-[var(--muted)]"
                  }`}
                >
                  피해 {idx + 1} · {opt.cropType}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-[12px] font-medium text-[var(--muted)]">
              내 신고 피해 면적 기준 자동 매칭
            </span>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--fill)] px-3 py-1 text-[12px] font-semibold text-[var(--foreground-2)]">
            <input
              type="checkbox"
              checked={insured}
              onChange={(e) => setInsured(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            농작물재해보험 가입
          </label>
        </div>

        {/* AX 예상 지원 요약 카드 */}
        <div className="rounded-2xl border border-[#ffd8bf] bg-[#fff8f3] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-bold text-white">
              AX 자동 산출 · 2026 농식품부 기준
            </span>
            <span className="text-[12px] font-bold text-[#1b7a3e]">우박 30ha 충족</span>
          </div>
          <p className="mt-2.5 text-[12px] font-bold text-[var(--accent)]">
            {active ? `${active.label} (${active.region} ${active.cropType}` : "피해 1 (남원읍 노지감귤"} ·{" "}
            {formatArea(area)} · 추정 피해율 약 {damageRate}%) 기준
          </p>
          <p className="mt-1 text-[17px] font-bold leading-snug tracking-tight text-[var(--foreground)]">
            {!eligible
              ? "추정 피해율 30% 미만 · 국가 복구비 원칙 제외 구간"
              : insured
                ? `보험금 우선 수령 · 긴급 생계비·학자금·감귤 수매 예외 확인`
                : `예상 과수 농약대 약 ${pesticideManWon}만 원 + 정책자금 ${loanExemption} 대상`}
          </p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--muted)]">
            서귀포시 우박 피해(1,650ha+)는 국가 지원 기준(30ha 이상)을 충족하며, 2026년 과수 농약대(㎡당 약
            333원) 및 피해율 구간별 정책자금 감면 기준을 자동 매칭했어요.
          </p>
        </div>

        {/* 내가 신청·확인할 수 있는 지원 */}
        <div className="space-y-2.5">
          <h2 className="text-[15px] font-bold text-[var(--foreground)]">
            내가 신청·확인할 수 있는 지원
          </h2>

          <div className="ax-support-row">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[var(--foreground)]">
                농약대 (과수류 · 2026 고시 8.0% 인상)
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                ㎡당 약 333원 (1ha당 약 333만 원) · 보험 미가입 농가 기준
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                insured || !eligible
                  ? "bg-[#fff5f5] text-[#b42318]"
                  : "bg-[#e8f5e9] text-[#1b7a3e]"
              }`}
            >
              {!eligible ? "30% 미만 제외" : insured ? "보험 중복 제외" : `약 ${pesticideManWon}만 원`}
            </span>
          </div>

          <div className="ax-support-row">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[var(--foreground)]">
                대파대 (재정식·재파종 필요 시)
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                채소·과채 ㎡당 1,614원 등 (2026년 평균 6.9% 인상 반영)
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#e8f5e9] px-2.5 py-1 text-[11.5px] font-bold text-[#1b7a3e]">
              재파종 시
            </span>
          </div>

          <div className="ax-support-row">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[var(--foreground)]">
                농업정책자금 감면 · 재해대책경영자금
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                피해율 50% 이상: 상환연기·이자감면 2년 (30~49%는 1년) + 1.8% 융자
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                eligible ? "bg-[#e8f5e9] text-[#1b7a3e]" : "bg-[#fff5f5] text-[#b42318]"
              }`}
            >
              {loanExemption}
            </span>
          </div>

          <div className="ax-support-row">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[var(--foreground)]">
                긴급 생계비 · 고교 학자금 · 가공용 수매
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                생계비·학자금은 보험 가입자와도 중복 가능 + 제주 감귤 시장격리 수매
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#e8f5e9] px-2.5 py-1 text-[11.5px] font-bold text-[#1b7a3e]">
              중복 허용
            </span>
          </div>
        </div>
      </section>

      {/* 우측 / 하단: 못 받는 경우 · 제외 사례 & 실제 사례 */}
      <section className="ax-panel" aria-label="제외 사례 및 제주 실제 지원 사례">
        <div>
          <h2 className="text-[18px] font-bold tracking-tight text-[#d93025] min-[900px]:text-[20px]">
            못 받는 경우 · 꼭 확인할 제외 사례
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
            신청 전 불인정 기준을 미리 확인하면 누락·오해를 줄이고 받을 수 있는 예외 지원까지 챙길 수
            있어요.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="rounded-xl border border-[#fad2cf] bg-[#fff5f5] px-3.5 py-3">
            <p className="text-[13px] font-bold text-[#b42318]">
              ① 농작물재해보험 중복 지급 배제 (원칙)
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
              보험금을 수령하면 국가 농약대·대파대·시설복구비는 중복 지원 제외(환수 대상). 단, 긴급
              생계비·고교 학자금·병해충 확산 방지 농약대는 예외적으로 중복 수령 가능.
            </p>
          </div>

          <div className="rounded-xl border border-[#fad2cf] bg-[#fff5f5] px-3.5 py-3">
            <p className="text-[13px] font-bold text-[#b42318]">
              ② 농가 피해율 30% 미만 경미 피해
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
              농가 단위 피해율이 30% 미만이면 국가 재난지원금 및 정책자금 상환연기·이자감면 대상에서
              원칙적으로 제외됩니다.
            </p>
          </div>

          <div className="rounded-xl border border-[#fad2cf] bg-[#fff5f5] px-3.5 py-3">
            <p className="text-[13px] font-bold text-[#b42318]">
              ③ 신고 기한(10일) 초과 및 지번 누락
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
              「자연재난 구호 및 복구 비용 부담기준」에 따라 재난 종료일로부터 10일 이내 지번 주소
              기준으로 신고해야 지원 심사가 가능합니다.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#c7dcff] bg-[#eef4ff] px-4 py-3.5">
          <p className="text-[13px] font-bold text-[#0b50d0]">
            실제 사례 · 12월 6일 제주 서귀포(남원·표선·성산) 우박 피해 (1,650ha+)
          </p>
          <ul className="mt-1.5 space-y-1 text-[12px] leading-relaxed text-[#333d4b]">
            <li>
              • 우박 30ha 국가 기준 초과 → 농약대·대파대·경영안정지원금 지급 및 농협 무이자 자금·하우스
              비닐 지원
            </li>
            <li>
              • 상품성 상실 감귤 시장격리(가공용 수매) 및 산지 폐기 지원 병행 (농식품부·제주도·농협)
            </li>
          </ul>
        </div>

        <p className="text-[12px] leading-relaxed text-[var(--subtle)]">
          ※ 예상 지원금은 참고 안내이며, 실제 지원 대상·피해율·지급액은 관할 담당자 현장조사와
          복구계획 심의로 확정됩니다.
        </p>

        <div className="ax-actions">
          <Link href="/reports/new" className="design-button primary">
            이 기준으로 피해 신고 작성하기
          </Link>
          <Link href="/reports" className="design-button full">
            내 신고 목록 보기
          </Link>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { maskAccount } from "../lib/banks";
import {
  HOUSING_TYPE_OPTIONS,
  INDIRECT_SUPPORT_ITEMS,
  REPORTER_RELATION_OPTIONS,
  createDefaultSupplement,
  housingTypeLabel,
  reporterRelationLabel,
  type OfficialDisasterReportSupplement,
} from "../lib/disaster-report-form-data";
import type { FarmerProfile } from "../lib/farmer-profile";
import { formatArea, formatDamageQuantity } from "../lib/format";
import type { FormState, Report } from "../lib/types";
import { CheckMarkSvg } from "./agency-emblem";
import { FormAiProgress } from "./ai-progress-overlay";
import { SubmitButton } from "./buttons";
import { Field, Notice, inputClass } from "./parts";

/**
 * 「자연재난 구호 및 복구 비용 부담기준 등에 관한 규정」 [별지 제1호서식]
 * 자동 작성·확인·제출 폼.
 * - 온보딩·농지대장·AI 사진 분석 데이터로 채울 수 있는 항목을 자동으로 미리 채워 두고,
 *   추가 확인이 필요한 법정 서식 항목(주거 형태, 간접 지원, 확인 사항, 법정 동의)을
 *   모바일 친화적 예/아니오·칩 UI로 빠르게 선택해 바로 제출할 수 있게 한다.
 */
export function OfficialDisasterReportForm({
  action,
  report,
  profile,
  disasterLabelText,
  aiDescriptionDraft,
  requireReason,
  savedReason,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  report: Report;
  profile: FarmerProfile | null;
  disasterLabelText?: string;
  aiDescriptionDraft?: string | null;
  requireReason: boolean;
  savedReason?: string | null;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const [form, setForm] = useState<OfficialDisasterReportSupplement>(() =>
    createDefaultSupplement(
      profile?.name ?? "",
      Boolean(profile?.agreedPrivacy && profile?.agreedRegistry),
    ),
  );

  const items = report.damageItems ?? [];
  const address = report.location ?? profile?.parcels[0]?.address ?? "미확인";
  const victimName = profile?.name || "미확인";
  const birthDate = profile?.birthDate ? `${profile.birthDate}-*******` : "미확인";
  const phone = profile?.phone || "미확인";
  const bankSummary =
    profile?.bankName && profile?.accountNumber
      ? `${profile.bankName} ${maskAccount(profile.accountNumber)} (${profile.name})`
      : "미확인";

  const requiredConsentsChecked = form.agreedPublicData && form.agreedPersonalInfo;
  const allThirdPartyChecked =
    form.agreedThirdPartyIndirect &&
    form.agreedThirdPartyRelief &&
    form.agreedThirdPartyNotify;

  function patch(partial: Partial<OfficialDisasterReportSupplement>) {
    setForm((prev) => ({ ...prev, ...partial }));
  }

  function setAllIndirectNo() {
    patch({
      cityGasUsed: false,
      ownsVehicle: false,
      publicHousingRequested: false,
      crisisFamilySupportRequested: false,
      healthInsuranceArrears: false,
      fineDeferralRequested: false,
      disasterLossDeductionRequested: false,
    });
  }

  function toggleAllThirdParty() {
    const next = !allThirdPartyChecked;
    patch({
      agreedThirdPartyIndirect: next,
      agreedThirdPartyRelief: next,
      agreedThirdPartyNotify: next,
    });
  }

  return (
    <form action={formAction} className="space-y-6">
      <FormAiProgress preset="report-submit" />
      <input type="hidden" name="officialFormJson" value={JSON.stringify(form)} />
      {savedReason && (
        <input type="hidden" name="supplementUnavailableReason" value={savedReason} />
      )}

      {/* 서식 헤더 */}
      <div className="rounded-2xl bg-[#F7F8F9] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-[22px] items-center rounded-[6px] bg-[#FFEBE0] px-1.5 text-[12px] font-bold text-[#E14D00]">
            별지 제1호서식
          </span>
          <span className="text-[12px] font-semibold text-[#18A874]">
            자동 입력 완료
          </span>
        </div>
        <h2 className="mt-2 text-[17px] font-bold text-[#191F28]">
          자연재난 피해신고서 확인 및 제출
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[#6B7684]">
          등록된 정보와 AI 사진 분석으로 서식을 미리 채웠어요. 아래 확인 항목만 고르면 바로
          제출됩니다.
        </p>
      </div>

      {/* 1. 피해자 정보 */}
      <section className="space-y-3" aria-labelledby="legal-sec-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="legal-sec-1" className="text-[16px] font-bold text-[#191F28]">
            1. 피해자 정보
          </h3>
          <span className="text-[12px] font-medium text-[#6B7684]">등록 정보 자동 채움</span>
        </div>

        <dl className="divide-y divide-[#EEEFF1] rounded-2xl bg-[#F7F8F9] px-4">
          <AutoRow label="성명(대표자)" value={victimName} />
          <AutoRow label="생년월일" value={birthDate} />
          <AutoRow label="주소(사업장)" value={address} />
          <AutoRow label="이동전화" value={phone} />
          <AutoRow label="지급통장" value={bankSummary} />
        </dl>

        {/* 주거 형태 (별지 제1호서식 필수 선택) */}
        <div className="space-y-2 pt-1">
          <p className="text-[13.5px] font-semibold text-[#333D4B]">주거 형태</p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="주거 형태">
            {HOUSING_TYPE_OPTIONS.map((opt) => {
              const active = form.housingType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => patch({ housingType: opt.value })}
                  className={`min-h-[42px] cursor-pointer rounded-xl px-3 text-[13.5px] font-semibold transition ${
                    active
                      ? "bg-[#191F28] text-white"
                      : "bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 가족 수 · 고등학생 수 */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[#4E5968]">가족 수 (선택)</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              value={form.familyCount}
              onChange={(e) => patch({ familyCount: e.target.value })}
              placeholder="예: 3"
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[#4E5968]">고등학생 수 (선택)</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={10}
              value={form.highSchoolCount}
              onChange={(e) => patch({ highSchoolCount: e.target.value })}
              placeholder="없으면 비워두기"
              className={inputClass}
            />
          </label>
        </div>
      </section>

      {/* 2. 피해 내용 */}
      <section className="space-y-3 border-t border-[#F2F4F6] pt-5" aria-labelledby="legal-sec-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="legal-sec-2" className="text-[16px] font-bold text-[#191F28]">
            2. 피해 내용
          </h3>
          <span className="text-[12px] font-medium text-[#6B7684]">
            {disasterLabelText ? `${disasterLabelText} · ` : ""}AI·신고 데이터 자동 반영
          </span>
        </div>

        <dl className="divide-y divide-[#EEEFF1] rounded-2xl bg-[#F7F8F9] px-4">
          <AutoRow label="피해 발생 위치" value={address} />
          {items.length > 0 ? (
            items.map((item) => (
              <AutoRow
                key={item.itemNo}
                label={`①~⑩ 피해시설 ${item.itemNo}`}
                value={`${item.facilityName} · 총 ${formatArea(item.totalAreaM2)} · 신고 ${formatDamageQuantity(item.reportedQuantity)}`}
              />
            ))
          ) : (
            <>
              <AutoRow label="피해시설명 ①" value={report.cropType ?? "미확인"} />
              <AutoRow label="총면적(소유+임차)" value={formatArea(report.cultivationAreaM2)} />
              <AutoRow label="피해물량(신고)" value={formatArea(report.initialDamageAreaM2)} />
            </>
          )}
          {aiDescriptionDraft && (
            <AutoRow label="AI 관찰 요약" value={aiDescriptionDraft} />
          )}
        </dl>

        {/* 별지 제1호서식 2번 간접지원 항목 */}
        <div className="divide-y divide-[#F2F4F6]">
          <YesNoRow
            label="융자신청 여부"
            value={form.loanRequested}
            onChange={(v) => patch({ loanRequested: v })}
          />
          <YesNoRow
            label="국·공유재산 및 국유림 사용·대부 여부"
            value={form.publicLandUsed}
            onChange={(v) => patch({ publicLandUsed: v })}
          />
        </div>

        {/* 법정 음영 칸 안내 (담당 공무원 현지 확인 영역) */}
        <p className="text-[12.5px] leading-relaxed text-[#8B95A1]">
          확정 피해물량 · 피해 구분(매몰·침수·소파·반파·전파·유실) · 피해 원인은 담당 공무원이
          현지 확인 후 기입합니다.
        </p>
      </section>

      {/* 3. 간접 지원 (7개 항목) */}
      <section className="space-y-2 border-t border-[#F2F4F6] pt-5" aria-labelledby="legal-sec-3">
        <div className="flex items-center justify-between gap-2">
          <h3 id="legal-sec-3" className="text-[16px] font-bold text-[#191F28]">
            3. 간접 지원
          </h3>
          <button
            type="button"
            onClick={setAllIndirectNo}
            className="cursor-pointer text-[12.5px] font-semibold text-[#6B7684] transition hover:text-[#191F28]"
          >
            전체 아니오
          </button>
        </div>
        <p className="text-[12.5px] text-[#6B7684]">
          해당하는 항목만 &lsquo;예&rsquo;로 선택해 주세요. 실시기관 확인 후 지원 여부가 결정돼요.
        </p>

        <div className="divide-y divide-[#F2F4F6]">
          {INDIRECT_SUPPORT_ITEMS.map((item) => (
            <YesNoRow
              key={item.key}
              label={item.label}
              hint={item.hint}
              value={form[item.key]}
              onChange={(v) => patch({ [item.key]: v })}
            />
          ))}
        </div>
      </section>

      {/* 4. 확인 사항 */}
      <section className="space-y-3 border-t border-[#F2F4F6] pt-5" aria-labelledby="legal-sec-4">
        <h3 id="legal-sec-4" className="text-[16px] font-bold text-[#191F28]">
          4. 확인 사항
        </h3>

        <div className="divide-y divide-[#F2F4F6]">
          <div className="space-y-2 py-2.5">
            <YesNoRow
              label="동일세대 신고 여부"
              value={form.sameHouseholdReported}
              onChange={(v) => patch({ sameHouseholdReported: v })}
              compact
            />
            {form.sameHouseholdReported && (
              <input
                type="text"
                value={form.sameHouseholdDetail}
                onChange={(e) => patch({ sameHouseholdDetail: e.target.value })}
                placeholder="동일세대 신고 내용을 적어 주세요"
                className={inputClass}
              />
            )}
          </div>

          <div className="space-y-2 py-2.5">
            <YesNoRow
              label="다른 시·군·구에 동일한 피해신고 여부"
              value={form.otherRegionReported}
              onChange={(v) => patch({ otherRegionReported: v })}
              compact
            />
            {form.otherRegionReported && (
              <input
                type="text"
                value={form.otherRegionDetail}
                onChange={(e) => patch({ otherRegionDetail: e.target.value })}
                placeholder="신고한 시·군·구와 내용을 적어 주세요"
                className={inputClass}
              />
            )}
          </div>

          <div className="space-y-2 py-2.5">
            <YesNoRow
              label="풍수해·지진재해보험 가입 여부"
              value={form.stormInsuranceEnrolled}
              onChange={(v) =>
                patch({
                  stormInsuranceEnrolled: v,
                  ...(v ? { stormInsuranceIntent: false } : {}),
                })
              }
              compact
            />
            {!form.stormInsuranceEnrolled && (
              <div className="rounded-xl bg-[#F7F8F9] px-3.5 py-2">
                <YesNoRow
                  label="풍수해·지진재해보험 가입 의사"
                  hint="미가입 시 선택 · 추후 별도 가입 절차가 안내돼요"
                  value={form.stormInsuranceIntent}
                  onChange={(v) => patch({ stormInsuranceIntent: v })}
                  compact
                />
              </div>
            )}
          </div>
        </div>

        {/* 피해자와의 관계 */}
        <div className="space-y-2 pt-1">
          <p className="text-[13.5px] font-semibold text-[#333D4B]">신고인과 피해자와의 관계</p>
          <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="피해자와의 관계">
            {REPORTER_RELATION_OPTIONS.map((opt) => {
              const active = form.reporterRelation === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => patch({ reporterRelation: opt.value })}
                  className={`min-h-[40px] cursor-pointer rounded-xl px-2 text-[13px] font-semibold transition ${
                    active
                      ? "bg-[#191F28] text-white"
                      : "bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 제3쪽 법정 동의서 */}
      <section className="space-y-3 border-t border-[#F2F4F6] pt-5" aria-labelledby="legal-sec-consent">
        <div className="flex items-center justify-between gap-2">
          <h3 id="legal-sec-consent" className="text-[16px] font-bold text-[#191F28]">
            신고서 제출 동의
          </h3>
          <button
            type="button"
            onClick={toggleAllThirdParty}
            className="cursor-pointer text-[12.5px] font-semibold text-[#E14D00]"
          >
            {allThirdPartyChecked ? "제3자 제공 해제" : "제3자 제공 전체 동의"}
          </button>
        </div>

        <div className="divide-y divide-[#F2F4F6]">
          <ConsentToggleRow
            required
            label="행정정보 공동이용 동의"
            desc="주민등록표 등본·소득금액 증명·가족관계증명서 확인"
            checked={form.agreedPublicData}
            onToggle={() => patch({ agreedPublicData: !form.agreedPublicData })}
          />
          <ConsentToggleRow
            required
            label="개인정보 수집·이용 동의"
            desc="재난지원금 등 지원 혜택 확인을 위한 수집·이용"
            checked={form.agreedPersonalInfo}
            onToggle={() => patch({ agreedPersonalInfo: !form.agreedPersonalInfo })}
          />
          <ConsentToggleRow
            label="개인정보 제3자 제공 동의 (간접지원)"
            desc="융자 등 간접지원 실시기관 제공"
            checked={form.agreedThirdPartyIndirect}
            onToggle={() => patch({ agreedThirdPartyIndirect: !form.agreedThirdPartyIndirect })}
          />
          <ConsentToggleRow
            label="개인정보 제3자 제공 동의 (의연금품)"
            desc="재해구호법 배분위원회 제공"
            checked={form.agreedThirdPartyRelief}
            onToggle={() => patch({ agreedThirdPartyRelief: !form.agreedThirdPartyRelief })}
          />
          <ConsentToggleRow
            label="개인정보 제3자 제공 동의 (접수 알림)"
            desc="행정안전부 피해신고서 접수 여부 알림 발송"
            checked={form.agreedThirdPartyNotify}
            onToggle={() => patch({ agreedThirdPartyNotify: !form.agreedThirdPartyNotify })}
          />
        </div>
      </section>

      {/* 사진 미첨부 사유 (사진이 0장이고 기존 사유도 없을 때만 표시) */}
      {requireReason && !savedReason && (
        <Field label="사진을 첨부하기 어려운 사유" required>
          <textarea
            name="supplementUnavailableReason"
            rows={2}
            required
            defaultValue={state?.values?.supplementUnavailableReason}
            placeholder="예: 과수원 출입이 통제되어 전경을 찍을 수 없음"
            className={inputClass}
          />
        </Field>
      )}

      {!requiredConsentsChecked && (
        <p className="text-[13px] font-semibold text-[#D93025]">
          제출하려면 필수 동의 2건(행정정보 공동이용 · 개인정보 수집·이용)에 체크해 주세요.
        </p>
      )}

      {state?.error && (
        <div role="alert">
          <Notice tone="red">{state.error}</Notice>
        </div>
      )}

      <p className="text-[12.5px] leading-relaxed text-[#6B7684]">
        「자연재난 구호 및 복구 비용 부담기준 등에 관한 규정」 제9조에 따라 재난지원금을 받기 위해
        위와 같이 신고합니다. (서귀포시장·제주특별자치도지사 귀하)
      </p>

      <div className="screen-actions">
        <SubmitButton
          label="자연재난 피해신고서 제출하기"
          pendingLabel="신고서를 제출하는 중입니다"
          disabled={!requiredConsentsChecked}
        />
        <p className="text-center text-[12px] text-[var(--subtle)]">
          AI 확인은 참고용이에요. 피해 확인은 담당자가 해요.
        </p>
      </div>
    </form>
  );
}

/** 제출 완료 후 상세 화면에서 보여주는 별지 제1호서식 제출 내역 요약 */
export function SubmittedOfficialFormSummary({
  supplement,
  profile,
}: {
  supplement: OfficialDisasterReportSupplement;
  profile: FarmerProfile | null;
}) {
  const activeIndirects = INDIRECT_SUPPORT_ITEMS.filter((item) => supplement[item.key]).map(
    (item) => item.label,
  );

  return (
    <section
      className="space-y-3 border-t border-[var(--line)] pt-4"
      aria-label="제출된 자연재난 피해신고서 (별지 제1호서식)"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-heading">자연재난 피해신고서 (별지 제1호서식)</h2>
        <span className="text-[12px] font-semibold text-[#18A874]">제출 완료</span>
      </div>

      <dl className="divide-y divide-[#EEEFF1] rounded-2xl bg-[#F7F8F9] px-4">
        {profile?.name && <AutoRow label="피해자 성명" value={profile.name} />}
        <AutoRow label="주거 형태" value={housingTypeLabel(supplement.housingType)} />
        {supplement.familyCount && (
          <AutoRow
            label="세대 구성"
            value={`가족 ${supplement.familyCount}명${
              supplement.highSchoolCount ? ` · 고등학생 ${supplement.highSchoolCount}명` : ""
            }`}
          />
        )}
        <AutoRow
          label="융자 · 국공유지"
          value={`융자신청 ${supplement.loanRequested ? "예" : "아니오"} · 국공유재산 ${
            supplement.publicLandUsed ? "예" : "아니오"
          }`}
        />
        <AutoRow
          label="3. 간접 지원"
          value={activeIndirects.length > 0 ? activeIndirects.join(", ") : "해당 없음"}
        />
        <AutoRow
          label="4. 확인 사항"
          value={`동일세대 ${supplement.sameHouseholdReported ? "예" : "아니오"} · 타 시군구 ${
            supplement.otherRegionReported ? "예" : "아니오"
          } · 풍수해보험 ${
            supplement.stormInsuranceEnrolled
              ? "가입"
              : supplement.stormInsuranceIntent
                ? "미가입(가입 의사 있음)"
                : "미가입"
          }`}
        />
        <AutoRow
          label="신고인 관계"
          value={`${reporterRelationLabel(supplement.reporterRelation)}${
            supplement.reporterName ? ` (${supplement.reporterName})` : ""
          }`}
        />
      </dl>
    </section>
  );
}

function AutoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5 text-[13.5px]">
      <dt className="shrink-0 text-[#6B7684]">{label}</dt>
      <dd className="min-w-0 break-words text-right font-semibold text-[#191F28]">{value}</dd>
    </div>
  );
}

function YesNoRow({
  label,
  hint,
  value,
  onChange,
  compact = false,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (next: boolean) => void;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? "py-1" : "py-3"}`}>
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-[#191F28]">{label}</p>
        {hint && <p className="mt-0.5 text-[12px] text-[#8B95A1]">{hint}</p>}
      </div>
      <div className="inline-flex shrink-0 rounded-lg bg-[#F2F4F6] p-0.5" role="radiogroup" aria-label={label}>
        <button
          type="button"
          role="radio"
          aria-checked={value}
          onClick={() => onChange(true)}
          className={`min-h-[30px] min-w-[44px] cursor-pointer rounded-md px-2.5 text-[12.5px] font-bold transition ${
            value ? "bg-[#191F28] text-white" : "text-[#6B7684]"
          }`}
        >
          예
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          onClick={() => onChange(false)}
          className={`min-h-[30px] min-w-[52px] cursor-pointer rounded-md px-2.5 text-[12.5px] font-bold transition ${
            !value ? "bg-white text-[#191F28] shadow-[0_1px_2px_rgba(25,31,40,0.08)]" : "text-[#6B7684]"
          }`}
        >
          아니오
        </button>
      </div>
    </div>
  );
}

function ConsentToggleRow({
  required = false,
  label,
  desc,
  checked,
  onToggle,
}: {
  required?: boolean;
  label: string;
  desc: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={onToggle}
      className="flex w-full cursor-pointer items-start gap-3 py-3 text-left"
    >
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition ${
          checked
            ? "bg-[var(--accent)] text-white"
            : "border border-[#D1D6DB] bg-white text-transparent"
        }`}
      >
        <CheckMarkSvg size={12} />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block text-[14px] font-semibold text-[#191F28]">
          {required ? (
            <span className="mr-1 font-bold text-[#D93025]">[필수]</span>
          ) : (
            <span className="mr-1 font-medium text-[#8B95A1]">[선택]</span>
          )}
          {label}
        </strong>
        <span className="mt-0.5 block text-[12px] text-[#6B7684]">{desc}</span>
      </span>
    </button>
  );
}

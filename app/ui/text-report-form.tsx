"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createReport } from "../actions";
import type { Disaster } from "../lib/types";
import { SubmitButton } from "./buttons";
import { DamageItemFields } from "./damage-item-fields";
import { Field, inputClass, Notice } from "./parts";

export function TextReportForm({ disaster, idempotencyKey }: { disaster: Disaster; idempotencyKey: string }) {
  const [state, action] = useActionState(createReport, undefined);
  const values = state?.values;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="entryMode" value="text" />
      <input type="hidden" name="farmlandMode" value="manual" />
      <input type="hidden" name="disasterEventId" value={disaster.id} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <div className="ax-two-col">
        <div className="space-y-4">
          <section className="ax-panel">
            <h1 className="screen-title">사진 없이 피해 내용을 작성해요</h1>
            <p className="support-text">사진을 첨부하기 어려울 때 피해 내용을 글로 기록하고, 제출 전에 확인할 수 있어요.</p>
            <h2 className="section-heading">1. 신고인 정보</h2>
            <div className="report-summary">
              <p>재해 사건 · {disaster.name}</p>
              <p className="support-text">신고인 확인과 지급통장 등 보호가 필요한 정보는 담당자 확인 절차를 따릅니다.</p>
            </div>
          </section>
          <section className="ax-panel">
            <h2 className="section-heading">2. 피해 내용</h2>
            <Field label="피해 발생 위치"><input required name="location" className={inputClass} defaultValue={values?.location} /></Field>
            <div className="grid gap-3">
              <Field label="권역(읍면동)"><input required name="region" className={inputClass} defaultValue={values?.region} /></Field>
              <Field label="작물 또는 시설명"><input required name="cropType" className={inputClass} defaultValue={values?.cropType} /></Field>
            </div>
            <Field label="전체 경작 면적(㎡)" hint="확인한 경우"><input name="cultivationAreaM2" type="number" min={0} step="any" className={inputClass} defaultValue={values?.cultivationAreaM2} /></Field>
            <DamageItemFields items={[]} values={values} />
            <Field label="피해 상황 설명"><textarea required name="description" rows={4} className={inputClass} defaultValue={values?.description} /></Field>
            <Field label="사진을 첨부하기 어려운 이유"><textarea required name="supplementUnavailableReason" rows={2} className={inputClass} defaultValue={values?.supplementUnavailableReason} /></Field>
          </section>
        </div>
        <aside className="ax-panel self-start">
          <h2 className="section-heading">3. 간접 지원 및 확인 사항</h2>
          <p className="support-text">피해 구분과 확정 피해물량은 현장조사 후 담당자가 기록합니다.</p>
          <p className="support-text">보험 가입 여부, 중복 신고, 개인정보 제공 동의와 서명은 필요한 절차에서 확인합니다.</p>
          <Link href={`/reports/new?disasterId=${disaster.id}`} className="design-button ghost">사진으로 새 신고</Link>
        </aside>
      </div>
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <div className="screen-actions"><SubmitButton label="신고 내용 확인하기" pendingLabel="신고 초안을 만드는 중입니다" /></div>
    </form>
  );
}

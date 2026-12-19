"use client";

import { useActionState, useRef, useState } from "react";

import { CameraGuideView, type SelectedPhoto } from "../camera-guide/camera-guide-view";
import { createReport } from "../actions";
import { getDisasterFormConfig, getReportingPeriodStatus } from "../lib/disaster-forms";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject } from "../lib/photo-check";
import { formatShortDate } from "../lib/format";
import type { Disaster } from "../lib/types";
import { FormAiProgress } from "./ai-progress-overlay";
import { Field, Notice, inputClass } from "./parts";

export function ReportForm({
  disasters,
  idempotencyKey,
  defaultDisasterId,
  todayYmd,
}: {
  disasters: Disaster[];
  idempotencyKey: string;
  defaultDisasterId: number;
  todayYmd: string;
}) {
  const photos = useRef(new Map<GuidedPhotoSubject, SelectedPhoto>());
  const [photoCount, setPhotoCount] = useState(0);
  const [checking, setChecking] = useState<Set<GuidedPhotoSubject>>(new Set());
  const [state, formAction, pending] = useActionState(async (prev: Awaited<ReturnType<typeof createReport>>, form: FormData) => {
    Array.from(photos.current.values()).forEach(({ file, subject, revision }, index) => {
      form.set(`photo${index}`, file);
      form.set(`photoSubject${index}`, subject);
      form.set(`photoRevision${index}`, revision);
    });
    return createReport(prev, form);
  }, undefined);
  const [disasterId, setDisasterId] = useState(defaultDisasterId);
  const disaster = disasters.find((item) => item.id === disasterId) ?? disasters[0];
  const guide = getDisasterFormConfig(disaster.disasterType);
  const subjects = guide.photoDefaults.filter(
    (item): item is GuidedPhotoSubject => Object.hasOwn(PHOTO_CHECK_GUIDE, item),
  );
  const period = getReportingPeriodStatus(disaster, todayYmd);

  return (
    <form action={formAction} className="farmer-page-card farmer-card-mobile-plain">
      <FormAiProgress preset="report-create" />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="disasterEventId" value={disaster.id} />
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="screen-title">사유재산 피해신고 · 사진 올리기</h1>
          <span className="rounded-full bg-[var(--peach-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent)]">
            국민안전24 서식 기준 · 최대 10건
          </span>
        </div>
        <p className="support-text">
          등록된 농가 기본정보와 사진 분석으로 피해 신고 초안을 만들어요. 제출 전에 내용을 확인할 수 있어요.
        </p>
      </div>

      {/* 국민안전24 사유재산 피해신고서 기본정보 자동 입력 요약 (Figma 88:169 / 192:475) */}
      <details className="rounded-2xl border border-[var(--line)] bg-[var(--fill)] px-4 py-3">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[13.5px] font-bold text-[var(--foreground)]">
          <span>1. 기본정보 (피해자·신고자 · 자동 입력됨)</span>
          <span className="rounded-full bg-[#e8f5e9] px-2.5 py-0.5 text-[11px] font-bold text-[#1b7a3e]">
            실명·통장 확인
          </span>
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-xl bg-white px-3 py-2">
            <span className="block text-[11px] text-[var(--muted)]">피해자 성명 · 관계</span>
            <strong className="mt-0.5 block text-[var(--foreground)]">홍길동 · 본인</strong>
          </div>
          <div className="rounded-xl bg-white px-3 py-2">
            <span className="block text-[11px] text-[var(--muted)]">휴대전화</span>
            <strong className="mt-0.5 block text-[var(--foreground)]">010-1234-5678</strong>
          </div>
          <div className="col-span-2 rounded-xl bg-white px-3 py-2">
            <span className="block text-[11px] text-[var(--muted)]">지번주소</span>
            <strong className="mt-0.5 block text-[var(--foreground)]">
              제주특별자치도 서귀포시 남원읍 남원리 123-4
            </strong>
          </div>
          <div className="col-span-2 rounded-xl bg-white px-3 py-2">
            <span className="block text-[11px] text-[var(--muted)]">지급통장 · 개인정보 동의</span>
            <strong className="mt-0.5 block text-[var(--foreground)]">
              농협중앙회 302-0123-4567-81 (홍길동) · 필수 동의 완료
            </strong>
          </div>
        </div>
      </details>

      {disasters.length > 1 && (
        <Field label="재해 사건">
          <select
            className={inputClass}
            value={disaster.id}
            disabled={pending}
            onChange={(event) => {
              photos.current.clear();
              setPhotoCount(0);
              setChecking(new Set());
              setDisasterId(Number(event.target.value));
            }}
          >
            {disasters.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </Field>
      )}
      {!period.isOpen && (
        <Notice>신고 기한({formatShortDate(disaster.reportingDeadline)})이 지났어요. 제출하면 기한 후 자료로 표시돼요.</Notice>
      )}
      <section id="guided-photos" className="space-y-3" aria-label="촬영 대상별 사진">
        <h2 className="section-heading">촬영 대상별 사진</h2>
        <p className="support-text">사진을 고르면 AI가 대상과 화질을 확인해요. 안전한 위치에서 한 장 이상 올려 주세요.</p>
        <div key={disaster.id} className="grid gap-3 lg:grid-cols-3">
          {subjects.map((subject) => (
            <CameraGuideView
              key={subject}
              subject={subject}
              disasterEventId={disaster.id}
              disabled={pending}
              onPhoto={(photo) => {
                if (photo) photos.current.set(subject, photo);
                else photos.current.delete(subject);
                setPhotoCount(photos.current.size);
              }}
              onChecking={(active) => setChecking((current) => {
                const next = new Set(current);
                if (active) next.add(subject);
                else next.delete(subject);
                return next;
              })}
            />
          ))}
        </div>
      </section>
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <div className="fixed-actions">
        <button type="submit" className="design-button primary" disabled={pending || photoCount === 0 || checking.size > 0}>
          {pending ? "신고 초안을 만드는 중입니다" : checking.size > 0 ? "사진 확인 중입니다" : "신고 초안 만들기"}
        </button>
      </div>
    </form>
  );
}

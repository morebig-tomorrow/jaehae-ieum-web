import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import {
  addEvidence,
  applyDraftFarmland,
  replaceReportPhoto,
  reviewAndShowReport,
  reviewReport,
  saveSupplementReason,
  submitReport,
} from "@/app/actions";
import { api } from "@/app/lib/api";
import { MAX_DAMAGE_ITEMS } from "@/app/lib/damage-items";
import { DEMO_FARMER_ID, DEMO_FARMER_LABEL } from "@/app/lib/demo";
import { getSubmittedFormSupplement } from "@/app/lib/disaster-report-form-session";
import { getFarmerProfile } from "@/app/lib/farmer-session";
import { getFarmlandDirectory } from "@/app/lib/farmland";
import { formatArea, formatDamageQuantity, formatDateTime, formatShortDate } from "@/app/lib/format";
import { disasterLabel, FIELD_LABEL, STATUS_LABEL, SUBJECT_LABEL } from "@/app/lib/labels";
import { photoDamageFindings } from "@/app/lib/photo-damage";
import { retakeMessage } from "@/app/lib/photo-check";
import { getDemoReport } from "@/app/lib/report-page";
import { reportDamageDraft } from "@/app/lib/report-damage-draft";
import type { DamageItem, Evidence, Observation, ReviewResult } from "@/app/lib/types";
import { ActionButton } from "@/app/ui/buttons";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
import { DraftFarmlandForm } from "@/app/ui/draft-farmland-form";
import { EvidenceForm } from "@/app/ui/evidence-form";
import { EvidenceGrid, photoLabels } from "@/app/ui/evidence-grid";
import { EvidenceImage } from "@/app/ui/evidence-image";
import { FarmerFindingList } from "@/app/ui/findings";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { Badge, Notice, Skeleton } from "@/app/ui/parts";
import { ReasonForm } from "@/app/ui/reason-form";
import {
  OfficialDisasterReportForm,
  SubmittedOfficialFormSummary,
} from "@/app/ui/official-disaster-report-form";
import { ReportManageActions } from "@/app/ui/report-manage-actions";
import { RetakePhotoForm } from "@/app/ui/retake-photo-form";
import { ReportSteps } from "@/app/ui/report-steps";

async function ReportContent({ params, searchParams }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const [{ report, initialObservation, latestReview, missingFields }, profile] = await Promise.all([
    getDemoReport(id),
    getFarmerProfile(),
  ]);
  const { step, itemNo } = await searchParams;
  const draft = report.status === "DRAFT";
  const disaster = (await api.disasters()).find(({ id: did }) => did === report.disasterEventId);

  if (!draft) {
    const submittedForm = await getSubmittedFormSupplement(report.id);
    const farmTitle =
      report.region && report.cropType
        ? `${report.region} ${report.cropType.includes("감귤") ? "감귤밭" : report.cropType}`
        : [report.region, report.cropType].filter(Boolean).join(" ") || "신고 상세";

    const submittedDescription = initialObservation.description?.trim()
      ?? reportDamageDraft(photoDamageFindings(latestReview, initialObservation.evidences));
    const timeline = await api.timeline(report.id).catch(() => null);
    const observations = timeline?.entries.map(({ observation }) => observation) ?? [initialObservation];
    const latestArea = observations.findLast(({ estimatedDamageAreaM2 }) => estimatedDamageAreaM2 != null)
      ?.estimatedDamageAreaM2 ?? report.initialDamageAreaM2;

    return (
      <>
        <DesignHeader back="/reports" title="신고 상세" borderless farmerNavActive="reports" />
        <div className="farmer-home-surface farmer-plain">
          <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
            <div className="grid gap-6 min-[900px]:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
              <section className="min-w-0 space-y-4" aria-label="신고 정보">
                <div>
                  <Badge tone={report.status === "SUBMITTED" ? "blue" : "neutral"}>{STATUS_LABEL[report.status]}</Badge>
                  <h1 className="screen-title mt-2">{farmTitle}</h1>
                  <p className="support-text mt-1">
                    {[report.cropType, disaster && `${disasterLabel(disaster.disasterType)} 피해`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <dl className="divide-y divide-[var(--line)] rounded-2xl bg-[var(--fill)] px-4">
                  {report.reportNumber && (
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-3 text-sm">
                      <dt className="text-[var(--muted)]">신고번호</dt>
                      <dd className="break-words font-bold">{report.reportNumber}</dd>
                    </div>
                  )}
                  {report.reportedAt && (
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-3 text-sm">
                      <dt className="text-[var(--muted)]">제출 일시</dt>
                      <dd className="font-semibold">{formatDateTime(report.reportedAt)}</dd>
                    </div>
                  )}
                  <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-3 text-sm">
                    <dt className="text-[var(--muted)]">신고자 추정 피해 면적</dt>
                    <dd className="font-semibold">{formatArea(latestArea)}</dd>
                  </div>
                </dl>
                {submittedDescription && (
                  <section className="space-y-1.5 border-t border-[var(--line)] pt-4">
                    <h2 className="section-heading">제출한 피해 설명</h2>
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{submittedDescription}</p>
                    {!initialObservation.description?.trim() && <p className="support-text">AI 사진 관찰을 바탕으로 작성한 설명이에요.</p>}
                  </section>
                )}
                {submittedForm && (
                  <SubmittedOfficialFormSummary supplement={submittedForm} profile={profile} />
                )}
              </section>
              <section className="min-w-0 space-y-4" aria-label="제출한 피해 기록">
                <ReportTimeline reportId={report.id} observations={observations} />
                {(report.damageItems?.length ?? 0) > 1 && (
                  <div className="space-y-2">
                    <h2 className="section-heading">피해 항목별 최초 기록</h2>
                    <DamageItemCards
                      items={report.damageItems ?? []}
                      evidences={initialObservation.evidences}
                      itemHref={(no) => `/reports/${report.id}/observations/${initialObservation.id}?itemNo=${no}`}
                    />
                  </div>
                )}
                {report.status === "SUBMITTED" && (
                  <details className="border-t border-[var(--line)] pt-3">
                    <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-[var(--muted)]">신고 관리</summary>
                    <ReportManageActions
                      reportId={report.id}
                      reportNumber={report.reportNumber}
                      title={farmTitle}
                      summary={`최초 신고 ${formatArea(report.initialDamageAreaM2)} · 기록 ${observations.length}건`}
                      canManage
                    />
                  </details>
                )}
              </section>
            </div>
          </main>
        </div>
        <FarmerPcFooter />
      </>
    );
  }

  await io();
  const evidences = initialObservation.evidences;
  const review = latestReview?.source === "LIVE" && latestReview.status === "COMPLETED" ? (latestReview.result as ReviewResult | null) : null;
  const missing = review?.missing_evidence ?? [];
  const photoResults = new Map(review?.photos?.map((photo) => [String(photo.evidence_id), photo]));
  // 교체·추가한 뒤 재검토가 실패하면 마지막 검토 결과에 없는 사진이 남는다.
  const unreviewed = !!review?.photos && evidences.some((photo) => !photoResults.has(String(photo.id)));
  const retakeCards = evidences.flatMap((photo) => {
    const result = photoResults.get(String(photo.id));
    if (result?.status !== "RETAKE") return [];
    const label = SUBJECT_LABEL[photo.subject];
    return [
      <section className="review-card warn space-y-3" key={photo.id} aria-label={`${label} 다시 촬영 권장`}>
        <h2 className="review-card-title">
          <FigmaIcon name="2d-notice-warn" size={26} />
          {label} · 다시 촬영 권장
        </h2>
        <div className="flex items-start gap-3">
          <div className="w-24 shrink-0 overflow-hidden rounded-xl">
            <EvidenceImage src={photo.url} alt={label} />
          </div>
          <p className="review-card-body min-w-0">{retakeMessage(result)}</p>
        </div>
        <RetakePhotoForm action={replaceReportPhoto.bind(null, report.id, photo.id)} label={label} />
      </section>,
    ];
  });
  const needsRetake = retakeCards.length > 0;
  const retakeSection = needsRetake && (
    <>
      {retakeCards}
      <p className="support-text">지금 사진 그대로 신고를 제출할 수도 있어요.</p>
    </>
  );
  const unreviewedNotice = unreviewed && (
    <div className="callout-amber space-y-2">
      <div className="callout-amber-title">
        <FigmaIcon name="2d-notice-warn" size={26} />
        새 사진을 아직 검토하지 못했어요
      </div>
      <p>사진은 저장되어 있어요. 다시 확인하거나 그대로 제출할 수 있어요.</p>
      <ActionButton
        action={reviewReport.bind(null, report.id)}
        label="AI 사진 다시 확인하기"
        pendingLabel="AI가 사진을 검토하는 중입니다"
        variant="secondary"
        aiPreset="photo-review"
      />
    </div>
  );
  const base = `/reports/${report.id}`;
  const items = report.damageItems ?? [];
  const selectedItem = items.find((item) => String(item.itemNo) === itemNo);
  const visibleEvidence = selectedItem ? evidences.filter((photo) => photo.damageItemNo === selectedItem.itemNo || (items.length === 1 && photo.damageItemNo == null)) : evidences;

  if (step === "photos" || step === "photo-status") {
    const isStatus = step === "photo-status";
    return (
      <DraftFrame back={base} title={isStatus ? "촬영 대상별 AI 확인 상태" : "피해 사진"}>
        {!isStatus && <ReportSteps step={2} />}
        <div>
          <h1 className="screen-title">{isStatus ? "촬영 대상별 사진" : "피해를 사진으로 남겨요"}</h1>
          <p className="support-text">{isStatus ? "이 신고에 올린 사진과 마지막 AI 검토 결과를 확인하세요." : "처음 찍은 사진은 신고 내역에 그대로 남아요."}</p>
        </div>
        {items.length > 1 && (
          <nav aria-label="피해 항목별 사진" className="flex flex-wrap gap-2">
            <Link className="design-button" aria-current={!selectedItem ? "page" : undefined} href={`${base}?step=${step}`}>전체 사진</Link>
            {items.map((item) => (
              <Link key={item.itemNo} className={`design-button ${item === selectedItem ? "primary" : ""}`}
                aria-current={item === selectedItem ? "page" : undefined}
                href={`${base}?step=${step}&itemNo=${item.itemNo}`}>피해 {item.itemNo} · {item.facilityName}</Link>
            ))}
          </nav>
        )}
        {isStatus ? (
          <div className="grid gap-3">
            {unreviewedNotice}
            {!review && evidences.length > 0 && (
              <ActionButton action={reviewReport.bind(null, report.id)} label="AI 사진 다시 확인하기"
                pendingLabel="AI가 사진을 검토하는 중입니다" variant="secondary" aiPreset="photo-review" />
            )}
            {visibleEvidence.map((photo) => {
              const quality = photoResults.get(String(photo.id));
              const satisfied = review?.satisfied_evidence?.some((entry) => entry.evidence_ids?.map(String).includes(String(photo.id)));
              const label = quality?.status === "RETAKE" ? "다시 촬영 권장" : quality?.status === "SUITABLE" || satisfied ? "촬영 적합" : "미확인";
              return (
                <section className="space-y-2 rounded-xl border border-[var(--line)] p-3" key={photo.id}>
                  <h2 className="section-heading">{SUBJECT_LABEL[photo.subject]}</h2>
                  <EvidenceImage src={photo.url} alt={SUBJECT_LABEL[photo.subject]} />
                  <Badge tone={label === "촬영 적합" ? "green" : label === "다시 촬영 권장" ? "amber" : "neutral"}>{label}</Badge>
                  {quality?.status === "RETAKE" && (
                    <>
                      <p className="support-text">{retakeMessage(quality)}</p>
                      <RetakePhotoForm action={replaceReportPhoto.bind(null, report.id, photo.id)} label={SUBJECT_LABEL[photo.subject]} />
                    </>
                  )}
                </section>
              );
            })}
            {!visibleEvidence.length && <p className="support-text">첨부한 사진이 없어요.</p>}
          </div>
        ) : <EvidenceGrid evidences={visibleEvidence} />}
        <div className="screen-actions">
          {isStatus ? <Link href={`${base}?step=photos`} className="design-button primary">사진 추가하기</Link> : (
            <>
              <EvidenceForm action={addEvidence.bind(null, report.id)} damageItems={selectedItem ? [selectedItem] : items}
                idempotencyKey={crypto.randomUUID()} />
              <ActionButton action={reviewAndShowReport.bind(null, report.id)}
                label="AI로 사진 확인하기" pendingLabel="AI가 사진을 확인하는 중입니다"
                variant="secondary" aiPreset="photo-review" />
            </>
          )}
          <Link href={`${base}?step=confirm`} className="design-button ghost">신고 내용 확인하기</Link>
        </div>
      </DraftFrame>
    );
  }

  if (step === "reason") {
    return (
      <DraftFrame back={base} title="보완할 수 없는 이유">
        <div>
          <h1 className="screen-title">다음에 사진을 남겨도 돼요</h1>
          <p className="support-text">사진이 부족해도 최초 신고를 제출할 수 있어요.</p>
        </div>
        <ReasonForm
          action={saveSupplementReason.bind(null, report.id)}
          saved={report.supplementUnavailableReason}
        />
      </DraftFrame>
    );
  }

  // 초안의 기본 화면은 신고 내용 확인이다. 예전 "사진 사전검토" 화면은 여기로 합쳤다.
  {
    const needsFarmland = !report.location || !report.region || !report.cropType;
    const farmland = needsFarmland ? await getFarmlandDirectory(DEMO_FARMER_ID).catch(() => null) : null;
    const findings = photoDamageFindings(latestReview, evidences);
    const description = initialObservation.description?.trim();
    const aiDraft = reportDamageDraft(findings);
    const reportDescription = description ?? aiDraft;
    const comparison = description && !unreviewed ? review?.consistency?.explanation?.trim() : undefined;
    const observedCount = findings.filter(({ certainty }) => certainty === "OBSERVED").length;
    const suspectedCount = findings.length - observedCount;
    const draftPct =
      report.cultivationAreaM2 && report.initialDamageAreaM2 != null
        ? Math.min(100, Math.round((report.initialDamageAreaM2 / report.cultivationAreaM2) * 100))
        : null;
    return (
      <DraftFrame back="/reports" title="신고 내용 확인" sidebar={
        <>
          <section className="ax-panel">
            <h2 className="section-heading">제출 전 확인</h2>
            <p className="support-text">제출하면 피해 항목별 최초 신고와 첨부 사진이 보존돼요.</p>
            <dl className="report-summary">
              <div><dt>재해 유형</dt><dd>{disaster ? disasterLabel(disaster.disasterType) : "미확인"}</dd></div>
              <div><dt>작성한 피해 현황</dt><dd>{items.length} / 10건</dd></div>
              <div><dt>첨부 사진</dt><dd>{evidences.length}장</dd></div>
            </dl>
          </section>
        </>
      }>
        <div className="space-y-1.5 pb-1">
          <h1 className="screen-title">이 내용으로 신고할까요?</h1>
          <p className="support-text">피해 장소와 피해 내용을 확인한 뒤 제출해 주세요.</p>
        </div>

        <ConfirmSection title="기본 정보" editHref={`${base}/edit?section=basic`}>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-xl bg-[var(--fill)] p-3.5">
            <ConfirmRow label="피해 장소" full>{report.location ?? "미확인"}</ConfirmRow>
            <ConfirmRow label="작물·품목">{report.cropType ?? "미확인"}</ConfirmRow>
            <ConfirmRow label="경작 면적">{formatArea(report.cultivationAreaM2)}</ConfirmRow>
            <ConfirmRow label="피해 발생">
              {disaster ? `${formatShortDate(disaster.occurredAt)} · ${disasterLabel(disaster.disasterType)}` : "미확인"}
            </ConfirmRow>
            <ConfirmRow label="신고인">{profile?.name || DEMO_FARMER_LABEL}</ConfirmRow>
            <ConfirmRow label="제출 일시" full>제출하면 기록돼요</ConfirmRow>
          </dl>
        </ConfirmSection>

        <ConfirmSection id="damage-items-summary" title="피해 내용" editHref={`${base}/edit?section=damage`}>
          <dl className="space-y-2">
            <ConfirmRow label="신고인이 추정한 전체 피해 면적">
              {formatArea(report.initialDamageAreaM2)}{draftPct != null && ` · 경작 면적의 약 ${draftPct}%`}
            </ConfirmRow>
          </dl>
          {items.length > 0 && (
            <DamageItemCards items={items} evidences={evidences} itemHref={(no) => `${base}/edit?section=item&item=${no}`} actionLabel="수정" />
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {items.length < MAX_DAMAGE_ITEMS && (
              <Link href={`${base}/edit?section=item&item=new`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--fill)] px-3 text-sm font-bold text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]">
                <FigmaIcon name="plus-small" size={16} />
                피해 항목 추가
              </Link>
            )}
            <p className="text-sm text-[var(--muted)]">
              {items.length} / {MAX_DAMAGE_ITEMS}건{items.length >= MAX_DAMAGE_ITEMS && " · 등록 한도에 도달했어요"}
            </p>
          </div>
          <div className="space-y-3 rounded-xl bg-[var(--fill)] p-3.5">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold">신고에 들어갈 피해 설명</h3>
              {reportDescription ? (
                <>
                  <p className="text-xs font-semibold text-[var(--muted)]">{description ? "신고인이 저장한 설명" : "AI가 사진을 보고 작성한 초안"}</p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--foreground-2)]">{reportDescription}</p>
                </>
              ) : (
                <p className="support-text">확인된 피해 설명이 없어요. 아는 내용이 있으면 수정 화면에서 적을 수 있어요.</p>
              )}
            </div>
            {description != null && aiDraft && description !== aiDraft && (
              <details>
                <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold">AI가 사진을 보고 작성한 초안</summary>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--foreground-2)]">{aiDraft}</p>
              </details>
            )}
          </div>

          {evidences.length > 0 && (
            <section className="space-y-3 border-t border-[var(--line)] pt-3" aria-labelledby="ai-review-summary">
              <div className="flex flex-wrap items-center gap-2">
                <h3 id="ai-review-summary" className="flex items-center gap-1.5 text-[17px] font-bold text-[var(--foreground)]">
                  <FigmaIcon name="2d-ai-scan" size={26} />
                  AI 피해 요약
                </h3>
                {findings.length > 0 && (
                  <p className="text-[13px] font-medium text-[var(--muted)]">
                    {[observedCount > 0 && `관찰 ${observedCount}건`, suspectedCount > 0 && `의심 ${suspectedCount}건`].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              {comparison && (
                <div>
                  <p className="text-sm font-bold">설명과 사진을 비교한 결과</p>
                  <p className="mt-1 break-words text-sm leading-relaxed text-[var(--foreground-2)]">{comparison}</p>
                </div>
              )}
              {findings.length > 0 ? (
                <>
                  <p className="text-[13px] leading-relaxed text-[var(--muted)]">사진에서 보이는 징후예요. 항목을 누르면 설명과 근거 사진을 볼 수 있어요.</p>
                  <FarmerFindingList findings={findings} labels={photoLabels([{ evidences }])} />
                </>
              ) : (
                <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--foreground-2)]">
                  {needsRetake
                    ? "다시 촬영을 권장하는 사진은 피해 추정에서 뺐어요."
                    : review
                      ? "사진에서 뚜렷한 피해 현상을 찾지 못했어요."
                      : "AI 확인을 마치지 못했어요. 이대로 제출해도 괜찮아요."}
                </p>
              )}
              {!review && (
                <div className="mt-3">
                  <ActionButton
                    action={reviewReport.bind(null, report.id)}
                    label="AI 확인 다시 하기"
                    pendingLabel="AI가 사진을 확인하는 중입니다"
                    variant="secondary"
                    aiPreset="photo-review"
                  />
                </div>
              )}
            </section>
          )}
        </ConfirmSection>

        <ConfirmSection title={`첨부 사진 ${evidences.length}장`} editHref={`${base}?step=photos`} editLabel="사진 추가">
          {evidences.length > 0 ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2.5">
              {evidences.map((evidence, i) => (
                <li key={evidence.id} id={`photo-${evidence.id}`} className="min-w-0 max-w-[112px] scroll-mt-20 rounded-xl p-1 target:ring-2 target:ring-[var(--accent)]" tabIndex={-1}>
                  <div className="overflow-hidden rounded-lg bg-[var(--fill)]">
                    <EvidenceImage src={evidence.url} alt={`사진 ${i + 1}: ${SUBJECT_LABEL[evidence.subject]}`} />
                  </div>
                  <p className="mt-1 text-xs leading-snug text-[var(--muted)]"><strong className="text-[var(--foreground)]">사진 {i + 1}</strong> · {SUBJECT_LABEL[evidence.subject]}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl bg-[var(--fill)] p-3.5">
              <p className="support-text">첨부한 사진이 없어요. 글로 작성한 내용도 제출할 수 있어요.</p>
              {report.supplementUnavailableReason && <p className="support-text mt-1.5">미첨부 사유 · {report.supplementUnavailableReason}</p>}
            </div>
          )}
        </ConfirmSection>

        {missing.length > 0 && (
          <section className="rounded-2xl bg-[var(--fill)] p-4" aria-labelledby="recommended-photos">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 id="recommended-photos" className="text-base font-bold text-[var(--foreground)]">추가하면 좋은 사진</h2>
              <span className="text-[12px] font-semibold text-[var(--muted)]">선택 사항</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">지금 올린 사진으로도 신고할 수 있어요.</p>
            <ul className="mt-3 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {missing.map((item) => {
                const name = SUBJECT_LABEL[item.type] ?? item.label.replace(/\s*사진$/, "");
                const prefix = items.length > 1 && item.damage_item_no != null ? `피해 ${item.damage_item_no} · ` : "";
                const hint = item.type === "WHOLE_TREE"
                  ? "나무 한 그루가 가지 끝까지 보이게 찍어 주세요."
                  : item.type === "FIELD_OVERVIEW"
                    ? "밭의 경계와 나무가 늘어선 모습이 함께 보이게 찍어 주세요."
                    : review?.guidance?.find((entry) => entry.target === item.type && entry.damage_item_no === item.damage_item_no)?.instruction;
                return (
                  <li key={`${item.damage_item_no ?? "all"}:${item.type}`} className="flex items-start gap-2.5 py-3">
                    <FigmaIcon name="icon-camera-dark" size={18} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{prefix}{name} 사진</p>
                      {(hint || item.reason) && <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--muted)]">{hint || item.reason}</p>}
                      {hint && item.reason && (
                        <details className="mt-1.5 text-[13px] text-[var(--muted)]">
                          <summary className="cursor-pointer">추천 이유</summary>
                          <p className="mt-1 leading-relaxed">{item.reason}</p>
                        </details>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link href={`${base}?step=photos`} className="design-button full mt-3 bg-white">
              사진 추가하기
            </Link>
          </section>
        )}

        {needsFarmland && !!farmland?.parcels.length && (
          <DraftFarmlandForm directory={farmland} action={applyDraftFarmland.bind(null, report.id)} />
        )}

        {unreviewedNotice}
        {retakeSection}

        {missingFields.length > 0 && (
          <Notice>
            제출 전 {missingFields.map((field) => FIELD_LABEL[field] ?? field).join(", ")} 항목을
            입력해 주세요.
          </Notice>
        )}

        {missingFields.length === 0 ? (
          <OfficialDisasterReportForm
            action={submitReport.bind(null, report.id)}
            report={report}
            profile={profile}
            disasterLabelText={disaster ? disasterLabel(disaster.disasterType) : undefined}
            aiDescriptionDraft={reportDescription}
            requireReason={evidences.length === 0}
            savedReason={report.supplementUnavailableReason}
          />
        ) : (
          <div className="screen-actions">
            <Link href={`${base}/edit`} className="design-button primary full">
              빠진 항목 입력하기
            </Link>
            <p className="text-center text-[12px] text-[var(--subtle)]">
              AI 확인은 참고용이에요. 피해 확인은 담당자가 해요.
            </p>
          </div>
        )}
      </DraftFrame>
    );
  }

}

function DamageItemCards({ items, evidences, itemHref, actionLabel = "원본 보기" }: {
  items: DamageItem[];
  evidences: Evidence[];
  itemHref: (itemNo: number) => string;
  actionLabel?: string;
}) {
  return (
    <ul className="grid gap-2">
      {items.map((item) => {
        const count = evidences.filter((photo) => photo.damageItemNo === item.itemNo || (items.length === 1 && photo.damageItemNo == null)).length;
        return (
          <li className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] bg-white p-3.5" key={item.itemNo}>
            <div className="min-w-0 flex-1">
              <strong>피해 {item.itemNo} · {item.facilityName}</strong>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
                신고 피해량 {formatDamageQuantity(item.reportedQuantity)} · 사진 {count}장
              </p>
              {item.totalAreaM2 != null && <p className="text-[13px] text-[var(--muted)]">전체 면적 {formatArea(item.totalAreaM2)}</p>}
            </div>
            <Link href={itemHref(item.itemNo)} className="design-button" aria-label={`피해 ${item.itemNo} ${actionLabel}`}>{actionLabel}</Link>
          </li>
        );
      })}
    </ul>
  );
}

/** 신고 내용 확인 화면의 묶음. 제목 옆 "수정"으로 해당 화면에 바로 간다. */
function ConfirmSection({
  id,
  title,
  editHref,
  editLabel = "수정",
  children,
}: {
  id?: string;
  title: string;
  editHref: string;
  editLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 space-y-2 border-t border-[var(--line)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[17px] font-bold text-[var(--foreground)]">{title}</h2>
        <Link
          href={editHref}
          aria-label={editLabel === "수정" ? `${title} 수정` : undefined}
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-bold text-[var(--foreground-2)] hover:bg-[var(--fill)]"
        >
          {editLabel}
        </Link>
      </div>
      {children}
    </section>
  );
}

function ConfirmRow({ label, children, full = false }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`min-w-0 ${full ? "col-span-2" : ""}`}>
      <dt className="text-[13px] text-[var(--muted)]">{label}</dt>
      <dd className="mt-0.5 break-words text-[15px] font-semibold text-[var(--foreground)]">
        {children}
      </dd>
    </div>
  );
}

/** 최초 신고 확정 전 단계 화면의 공통 틀. 모바일은 하단 행동 영역을 화면 아래에 고정한다. */
function DraftFrame({
  back,
  title,
  children,
  sidebar,
}: {
  back: string;
  title: string;
  children: React.ReactNode;
  sidebar?: React.ReactNode;
}) {
  return (
    <>
      <DesignHeader back={back} title={title} borderless farmerNavActive="reports" />
      <div className="farmer-home-surface draft-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main draft-step">
          <div className={sidebar ? "farmer-home-grid" : undefined}>
            <section className={`farmer-page-card farmer-card-mobile-plain ${sidebar ? "" : "draft-step-card"}`}>{children}</section>
            {sidebar && <aside className="farmer-pc-only space-y-4">{sidebar}</aside>}
          </div>
        </main>
      </div>
      <FarmerPcFooter />
    </>
  );
}

function ReportTimeline({ reportId, observations }: { reportId: number; observations: Observation[] }) {
  return (
    <>
      <h2 className="section-heading">날짜별 피해 기록</h2>
      <ol className="grid gap-2" aria-label="피해 기록 타임라인">
        {observations.toReversed().map((observation) => {
          const title = observation.observationType === "INITIAL" ? "최초 신고" : "추가 기록";
          const photo = observation.evidences[0];
          const summary = observation.symptoms.join(" · ") || observation.description;
          return (
            <li key={observation.id}>
              <Link href={`/reports/${reportId}/observations/${observation.id}`}
                className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-white p-3 transition hover:bg-[var(--fill)]">
                <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[var(--fill)]">
                  {photo ? <EvidenceImage src={photo.url} alt="" /> : <FigmaIcon name="icon-file-muted" size={23} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {formatShortDate(observation.observedAt ?? observation.submittedAt)} · 사진 {observation.evidences.length}장
                  </p>
                  {summary && <p className="mt-0.5 truncate text-[13px] text-[var(--muted)]">{summary}</p>}
                  {observation.afterDeadline && <Badge tone="amber">신고 기한 이후</Badge>}
                </div>
                <FigmaIcon name="icon-chevron-muted" size={18} />
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/reports/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <ReportContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

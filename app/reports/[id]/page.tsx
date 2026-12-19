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
import { DEMO_FARMER_ID, DEMO_FARMER_LABEL } from "@/app/lib/demo";
import { getFarmlandDirectory } from "@/app/lib/farmland";
import { formatArea, formatDamageQuantity, formatShortDate } from "@/app/lib/format";
import { disasterLabel, FIELD_LABEL, STATUS_LABEL, SUBJECT_LABEL } from "@/app/lib/labels";
import { PHOTO_DAMAGE_STYLE, photoDamageFindings, photoDamageStatus } from "@/app/lib/photo-damage";
import { retakeMessage } from "@/app/lib/photo-check";
import { getDemoReport } from "@/app/lib/report-page";
import type { DamageItem, Evidence, ReviewResult } from "@/app/lib/types";
import { ActionButton } from "@/app/ui/buttons";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
import { DraftFarmlandForm } from "@/app/ui/draft-farmland-form";
import { EvidenceForm } from "@/app/ui/evidence-form";
import { EvidenceGrid, photoLabels } from "@/app/ui/evidence-grid";
import { EvidenceImage } from "@/app/ui/evidence-image";
import { Findings } from "@/app/ui/findings";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { Badge, Notice, Skeleton } from "@/app/ui/parts";
import { ReasonForm } from "@/app/ui/reason-form";
import { ReportManageActions } from "@/app/ui/report-manage-actions";
import { RetakePhotoForm } from "@/app/ui/retake-photo-form";
import { ReportSteps } from "@/app/ui/report-steps";
import { reviewHeadline, ReviewStepView } from "@/app/ui/review-result";
import { SubmitForm } from "@/app/ui/submit-form";

async function ReportContent({ params, searchParams }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const { report, initialObservation, latestReview, missingFields } = await getDemoReport(id);
  const { step, itemNo } = await searchParams;
  const draft = report.status === "DRAFT";
  const disaster = (await api.disasters()).find(({ id: did }) => did === report.disasterEventId);

  if (!draft) {
    const farmTitle =
      report.region && report.cropType
        ? `${report.region} ${report.cropType.includes("감귤") ? "감귤밭" : report.cropType}`
        : [report.region, report.cropType].filter(Boolean).join(" ") || "신고 상세";

    const timeline = await api.timeline(report.id);
    const latestArea =
      timeline.entries
        .toReversed()
        .find(({ observation }) => observation.estimatedDamageAreaM2 != null)
        ?.observation.estimatedDamageAreaM2 ?? report.initialDamageAreaM2;
    const pct =
      report.cultivationAreaM2 && latestArea
        ? Math.min(100, Math.round((latestArea / report.cultivationAreaM2) * 100))
        : null;

    return (
      <>
        <DesignHeader back="/reports" title="신고 상세" borderless farmerNavActive="reports" />
        <div className="farmer-home-surface farmer-plain with-fixed-actions">
          <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
            <div className="farmer-detail-grid space-y-4">
              {/* Left summary card (Figma 134:420 left & 88:697 top) */}
              <section className="farmer-page-card farmer-card-mobile-plain">
                <div>
                  {report.reportNumber && (
                    <p className="text-[13px] font-medium text-[var(--muted)]">
                      신고번호 {report.reportNumber}
                    </p>
                  )}
                  <h1 className="screen-title mt-0.5">{farmTitle}</h1>
                  <p className="support-text">
                    {[
                      report.cropType || "작물 미입력",
                      disaster ? `${disasterLabel(disaster.disasterType)} 피해` : STATUS_LABEL[report.status],
                    ].join(" · ")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="day-pill day-pill-amber">
                    <FigmaIcon name="icon-clock-amber" size={15} />
                    자료 검토 대기
                  </span>
                  <span className="day-pill day-pill-neutral">
                    <FigmaIcon name="icon-calendar-muted" size={15} />
                    {report.status === "SUBMITTED" ? "조사 배정 대기" : STATUS_LABEL[report.status]}
                  </span>
                </div>

                {/* 신고 관리 (수정·삭제) — Figma 88:697 / 192:863 / 250:1144 */}
                <ReportManageActions
                  reportId={report.id}
                  reportNumber={report.reportNumber}
                  title={[
                    report.region,
                    report.cropType || "작물",
                    disaster ? `(${disasterLabel(disaster.disasterType)})` : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  summary={`최초 신고 ${formatArea(report.initialDamageAreaM2)} · 기록 ${timeline.entries.length}건 포함`}
                  canManage={report.status === "SUBMITTED"}
                />

                {(report.damageItems?.length ?? 0) > 1 && (
                  <section className="space-y-2">
                    <h2 className="section-heading">피해 항목별 최초 기록</h2>
                    <DamageItemCards
                      items={report.damageItems ?? []}
                      evidences={initialObservation.evidences}
                      itemHref={(no) => `/reports/${report.id}/observations/${initialObservation.id}?itemNo=${no}`}
                    />
                  </section>
                )}
                {/* Figma 13 모바일에는 없고 PC(134:420)에만 있다 */}
                {pct != null && latestArea != null && (
                  <div className="damage-meter farmer-pc-only">
                    <div className="damage-meter-head">
                      <span className="damage-meter-label">
                        {report.initialDamageAreaM2 != null && report.initialDamageAreaM2 !== latestArea
                          ? `최초 ${formatArea(report.initialDamageAreaM2)} → 현재 ${formatArea(latestArea)}`
                          : `전체 ${formatArea(report.cultivationAreaM2)} 대비 추정 피해`}
                      </span>
                      <span className="damage-meter-value">{pct}%</span>
                    </div>
                    <div className="damage-meter-track">
                      <div className="damage-meter-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                )}

                <div className="farmer-pc-only flex flex-col gap-2.5 pt-1">
                  <Link href={`/schedule?reportId=${report.id}`} className="design-button primary">
                    관찰 일정 확인
                  </Link>
                </div>
              </section>

              {/* Right timeline card (Figma 134:420 right & 88:697 list) */}
              <section className="farmer-page-card farmer-card-mobile-plain">
                <ReportTimeline reportId={report.id} timeline={timeline} />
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
  const needsMore = evidences.length === 0 || !review || missing.length > 0 || needsRetake || unreviewed;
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
              <Link href={base} className="design-button">AI 사진 검토 결과 보기</Link>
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

  if (step === "confirm") {
    const needsFarmland = !report.location || !report.region || !report.cropType;
    const farmland = needsFarmland ? await getFarmlandDirectory(DEMO_FARMER_ID).catch(() => null) : null;
    const findings = photoDamageFindings(latestReview, evidences);
    const estimate = PHOTO_DAMAGE_STYLE[photoDamageStatus(findings)];
    const draftPct =
      report.cultivationAreaM2 && report.initialDamageAreaM2 != null
        ? Math.min(100, Math.round((report.initialDamageAreaM2 / report.cultivationAreaM2) * 100))
        : null;
    return (
      <DraftFrame back={base} title="신고 초안 검토" sidebar={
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
          <section className="ax-panel">
            <h2 className="section-heading">다음에 확인할 일</h2>
            <p className="support-text">신고를 제출한 뒤 관찰 일정에서 다시 살펴볼 날짜를 확인하세요.</p>
            <ul className="space-y-2 text-sm">
              <li><strong>3일 차 관찰</strong> · 같은 대상에서 기존 피해를 확인해요.</li>
              <li><strong>5일 차 관찰</strong> · 농지 전경과 새 증상을 확인해요.</li>
            </ul>
          </section>
        </>
      }>
        <ReportSteps
          step={3}
          labels={["기본정보 · 피해정보 (최대 10건)", "사진 첨부 · AI 검토", "내용 확인 · 접수"]}
        />
        <div>
          <h1 className="screen-title">자동 작성한 신고 초안을 확인하세요</h1>
          <p className="support-text">{items.length} / 10건 작성 · 내용을 확인하고 제출하면 공무원 화면에 표시돼요.</p>
        </div>

        <div className="report-summary">
          <dl>
            <div>
              <dt>신고인</dt>
              <dd>{DEMO_FARMER_LABEL}</dd>
            </div>
            <div>
              <dt>농지</dt>
              <dd>
                {[report.location, report.cropType].filter(Boolean).join(" · ") ||
                  "미확인"}
              </dd>
            </div>
            <div>
              <dt>피해 발생</dt>
              <dd>
                {disaster
                  ? `${formatShortDate(disaster.occurredAt)} · ${disasterLabel(disaster.disasterType)}`
                  : "미확인"}
              </dd>
            </div>
            <div>
              <dt>경작 면적</dt>
              <dd>{formatArea(report.cultivationAreaM2)}</dd>
            </div>
            <div>
              <dt>내가 추정한 피해</dt>
              <dd>
                {formatArea(report.initialDamageAreaM2)}
                {draftPct != null ? ` (약 ${draftPct}%)` : ""}
              </dd>
            </div>
            <div>
              <dt>첨부 사진</dt>
              <dd>{evidences.length}장</dd>
            </div>
            {report.supplementUnavailableReason && (
              <div>
                <dt>보완이 어려운 이유</dt>
                <dd>{report.supplementUnavailableReason}</dd>
              </div>
            )}
          </dl>
        </div>
        {items.length > 0 && (
          <section className="space-y-2">
            <h2 className="section-heading">피해 항목별 내용</h2>
            <DamageItemCards items={items} evidences={evidences} itemHref={() => `${base}/edit`} actionLabel="수정" />
          </section>
        )}

        {needsFarmland && !!farmland?.parcels.length && (
          <DraftFarmlandForm directory={farmland} action={applyDraftFarmland.bind(null, report.id)} />
        )}

        {unreviewedNotice}
        {retakeSection}

        <section className="space-y-2" aria-label="AI 사진 피해 추정">
          <h2 className="section-heading">AI 사진 피해 추정</h2>
          <p className="font-semibold" style={{ color: estimate.color }}>{estimate.label}</p>
          {findings.length > 0 ? (
            <Findings findings={findings} labels={photoLabels([{ evidences }])} />
          ) : (
            <p className="support-text">
              {needsRetake
                ? "다시 촬영을 권장하는 사진은 피해 추정에서 뺐어요."
                : review
                ? "사진에서 뚜렷한 피해 현상을 찾지 못했어요."
                : evidences.length > 0
                  ? "AI 사진 분석을 완료하지 못했어요. 사진과 신고 내용을 확인한 뒤 제출할 수 있어요."
                  : "첨부된 사진이 없어요."}
            </p>
          )}
        </section>

        {evidences.length > 0 && (
          <>
            <EvidenceGrid evidences={evidences} />
            {!review && (
              <ActionButton
                action={reviewReport.bind(null, report.id)}
                label="AI 사진 분석 다시 시도하기"
                pendingLabel="AI가 사진을 확인하는 중입니다"
                variant="secondary"
                aiPreset="photo-review"
              />
            )}
          </>
        )}

        {missingFields.length > 0 && (
          <Notice>
            제출 전 {missingFields.map((field) => FIELD_LABEL[field] ?? field).join(", ")} 항목을
            입력해 주세요.
          </Notice>
        )}

        <Link
          href={`${base}/edit#damage-items`}
          className="design-button full border border-dashed border-[var(--peach-border)] bg-[var(--peach-bg)] text-[14px] text-[var(--active)]"
        >
          + 피해 내용 더 추가하기 ({items.length} / 10건)
        </Link>

        <p className="demo-notice">제출된 신고는 담당자 확인 후 현장조사가 배정돼요.</p>

        <div className="screen-actions">
          {missingFields.length === 0 && (
            <SubmitForm
              action={submitReport.bind(null, report.id)}
              requireReason={evidences.length === 0}
              savedReason={report.supplementUnavailableReason}
              askOptionalReason={false}
            />
          )}
          <Link href={base} className="design-button ghost">
            사진 검토와 보강 안내
          </Link>
          <Link href={`${base}/edit`} className="design-button ghost">
            피해 정보 수정하기
          </Link>
        </div>
      </DraftFrame>
    );
  }

  const addLabel = missing.length === 1 ? `${missing[0].label} 추가` : "사진 추가";
  return (
    <>
      <DesignHeader back={`${base}?step=photos`} title="사진 사전검토" borderless farmerNavActive="reports" />
      <div className="farmer-home-surface draft-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main">
          <ReportSteps
            step={2}
            labels={["피해 정보 (최대 10건)", "사진 첨부 · AI 검토", "내용 확인 · 접수"]}
          />

          <div className="ax-two-col">
            {/* 좌측 카드: AI 사진 사전검토 결과 (Figma 03 · 192:622) */}
            <section className="ax-panel">
              <div>
                <h1 className="screen-title">{reviewHeadline(latestReview, { retake: needsRetake, unreviewed })}</h1>
                <p className="support-text">사진에서 보이는 내용과 추가로 확인할 점을 살펴보세요.</p>
              </div>

              {unreviewedNotice}

              <ReviewStepView
                analysis={latestReview}
                damageItems={report.damageItems}
                retakePhotos={retakeSection || undefined}
                addPhoto={
                  <Link href={`${base}?step=photos`} className="design-button full">
                    <FigmaIcon name="camera" size={20} />
                    {addLabel}
                  </Link>
                }
              />

              {(!latestReview || latestReview.status === "FAILED" || latestReview.source !== "LIVE") && (
                <ActionButton
                  action={reviewReport.bind(null, report.id)}
                  label="AI 사진 다시 확인하기"
                  pendingLabel="AI가 사진을 검토하는 중입니다"
                  variant="secondary"
                  aiPreset="photo-review"
                />
              )}

              <div className="ax-actions">
                <Link href={`${base}?step=confirm`} className="design-button primary">
                  신고 내용 확인하기
                </Link>
                <Link href={`${base}/edit`} className="design-button full">
                  피해 정보·사진 수정
                </Link>
              </div>
            </section>

            {/* 우측 카드: 필수 사진 보강 확인 & 첨부 기준 (Figma 03 · 192:622) */}
            <section className="ax-panel">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold tracking-tight text-[var(--foreground)]">
                  필수 사진 보강 확인
                </h2>
                <span className="rounded-full bg-[#edfaf6] px-2.5 py-1 text-[11.5px] font-bold text-[#075445]">
                  사진 {evidences.length}장 첨부됨
                </span>
              </div>

              {evidences.length > 0 ? (
                <EvidenceGrid evidences={evidences} />
              ) : (
                <div className="callout-amber">
                  <p>아직 첨부된 사진이 없어요. 왼쪽에서 피해 사진을 추가해 주세요.</p>
                </div>
              )}

              {evidences.length > 0 && !needsMore && (
                <div className="flex items-start gap-3 rounded-2xl border border-[#b7e4c7] bg-[#edfaf6] p-3.5">
                  <FigmaIcon name="2d-check-complete" size={30} />
                  <div className="min-w-0 flex-1">
                    <strong className="block text-[14px] font-bold text-[#075445]">
                      사유재산 피해신고 필수 증빙 사진 {evidences.length}장 충족
                    </strong>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-[#1f513f]">
                      근접(과실 상처·잎)과 밭 전경 컬러 사진이 모두 첨부돼 관할 담당자 현장조사 대조가
                      가능합니다.
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-[#f9fafb] px-4 py-3.5">
                <h3 className="text-[13.5px] font-bold text-[var(--foreground)]">
                  피해 사진 필수 첨부 기준 (행안부·농식품부)
                </h3>
                <ul className="mt-2 space-y-1 text-[12px] leading-relaxed text-[#4e5968]">
                  <li>• 근접 사진(1장 이상): 과실 상처·낙과·변색 및 주변 잎 상태 확인용</li>
                  <li>• 밭 전경 사진(1장 이상): 제주 돌담·하우스 아치 등 피해 범위 식별용</li>
                  <li>• 사진 미첨부 시 접수가 제한되며, 이후 변화는 3·5일 차에 추가 기록해요.</li>
                </ul>
              </div>

              <Link
                href={`${base}?step=photo-status`}
                className="mt-auto flex items-center justify-between gap-2 rounded-xl border border-[var(--line-strong)] bg-white px-4 py-3 text-[13.5px] font-semibold text-[var(--foreground)] transition hover:bg-[var(--fill)]"
              >
                <span>촬영 대상별 AI 확인 상태 자세히 보기</span>
                <span className="font-bold text-[var(--accent)]">상태 보기 →</span>
              </Link>
            </section>
          </div>
        </main>
      </div>
      <FarmerPcFooter />
    </>
  );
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
              <p className="support-text">총 {formatArea(item.totalAreaM2)} · 신고 {formatDamageQuantity(item.reportedQuantity)} · 사진 {count}장</p>
            </div>
            <Link href={itemHref(item.itemNo)} className="design-button" aria-label={`피해 ${item.itemNo} ${actionLabel}`}>{actionLabel}</Link>
          </li>
        );
      })}
    </ul>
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

function ReportTimeline({
  reportId,
  timeline,
}: {
  reportId: number;
  timeline: Awaited<ReturnType<typeof api.timeline>>;
}) {
  let followUpNumber = 0;
  const entries = timeline.entries.map((entry) => ({
    ...entry,
    title: entry.observation.observationType === "INITIAL" ? "최초 신고" : "추가 기록",
    seq: entry.observation.observationType === "INITIAL" ? 0 : ++followUpNumber,
  }));

  return (
    <>
      <h2 className="section-heading">날짜별 피해 기록</h2>
      <ol className="history-list" aria-label="피해 기록 타임라인">
        {entries.toReversed().map(({ observation, title }, idx) => {
          const isLatest = idx === 0;
          const thumbSrc = observation.evidences[0]?.url ?? "/figma/citrus-stone.png";

          return (
            <li key={observation.id} className={isLatest ? "history-card latest" : "history-card"}>
              <Link href={`/reports/${reportId}/observations/${observation.id}`} className="history-card-link">
                <div className="history-card-row">
                  <span
                    aria-hidden="true"
                    className={isLatest ? "timeline-dot latest" : "timeline-dot"}
                  />
                  <span className="report-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumbSrc} alt="" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2>
                        {formatShortDate(observation.observedAt)} · {title}
                      </h2>
                      {observation.afterDeadline && <Badge tone="amber">신고 기한 이후</Badge>}
                    </div>
                    <p className="truncate text-[13px] text-[var(--muted)]">
                      {observation.symptoms.length
                        ? observation.symptoms.join(" · ")
                        : observation.description || title}
                    </p>
                    <p
                      className={
                        isLatest
                          ? "text-[12px] font-semibold text-[var(--active)]"
                          : "text-[12px] text-[var(--muted)]"
                      }
                    >
                      농민 추정 {formatArea(observation.estimatedDamageAreaM2)} · 사진{" "}
                      {observation.evidences.length}장
                    </p>
                  </div>
                  <FigmaIcon name="icon-chevron-muted" size={18} />
                </div>
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="farmer-mobile-only fixed-actions">
        <Link href={`/schedule?reportId=${reportId}`} className="design-button primary">
          관찰 일정 확인
        </Link>
      </div>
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

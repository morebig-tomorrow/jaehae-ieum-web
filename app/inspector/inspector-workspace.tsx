"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { beginInspection, confirmSampleFruit, countSampleFruit, deliverInspection, uploadInspectionPhoto } from "../actions";
import { disasterLabel } from "../lib/labels";
import type { Disaster, InspectionChecklistResult, Observation, Report } from "../lib/types";
import { FigmaIcon } from "../ui/figma-icon";
import { inspectorDraft } from "./draft-storage";
import { LedgerScreen, PreviewScreen } from "./ledger-screens";
import {
  allPhotos, ANGLES, buildInspection, emptySurvey, emptyZone, isCitrusCrop, parcels, summarize, toNumber, zoneFallenRate, zoneLeafRate,
  type Angle, type Case, type Photo, type Step, type Survey, type Zone,
} from "./model";
import { PhotosScreen, RateScreen, ResultsScreen, ReviewScreen, SubmittedScreen, SupportScreen } from "./result-screens";
import { ItemsScreen, SampleScreen, SymptomsScreen, ZonesScreen } from "./survey-screens";
import { DraftsScreen, EvidenceScreen, FarmlandScreen, HomeScreen, MismatchScreen, VisitScreen } from "./visit-screens";

/** 시연용 표본 사진. public/demo-photos 에 두며 git에는 올리지 않는다 */
const DEMO_SAMPLE_PHOTOS: Record<Angle, string> = {
  front: "/demo-photos/sample-front.jpg",
  back: "/demo-photos/sample-back.jpg",
  ground: "/demo-photos/sample-ground.jpg",
};

const TITLES: Record<Step, string> = {
  home: "재해이음 · 현장조사",
  visit: "방문 농가 정보",
  evidence: "신고 자료",
  farmland: "현장 확인",
  mismatch: "현장 확인",
  symptoms: "현장 조사",
  zones: "표본 구역 선정",
  items: "조사 항목 확인",
  sample: "표본 실측 기록",
  rate: "피해율 계산",
  support: "지원 기준 안내",
  photos: "현장 사진 확인",
  drafts: "내 작업",
  review: "결과 확인",
  ledger: "조사대장 작성",
  preview: "조사대장 확인",
  submitted: "전달 완료",
  results: "조사 결과",
};

const BACK: Partial<Record<Step, Step>> = {
  visit: "home",
  evidence: "visit",
  farmland: "visit",
  mismatch: "farmland",
  symptoms: "farmland",
  zones: "symptoms",
  items: "zones",
  sample: "items",
  rate: "sample",
  support: "rate",
  photos: "support",
  review: "photos",
  ledger: "review",
  preview: "ledger",
  submitted: "home",
};

/** 임시저장 대상 단계와 "내 작업"에 보여줄 이름 */
const SAVED_STEP: Partial<Record<Step, string>> = {
  farmland: "농지 확인",
  mismatch: "농지 확인",
  symptoms: "증상 체크",
  zones: "표본 구역 선정",
  items: "조사 항목 확인",
  sample: "표본 실측",
  rate: "피해율 계산",
  support: "지원 기준 확인",
  photos: "현장 사진 확인",
  review: "결과 확인",
  ledger: "조사대장 작성",
  preview: "조사대장 확인",
};

type Draft = { version: 2; step: Step; survey: Survey };
type Target = { zone: number; slot: Angle | "leaf" } | "extra";

/** 사진 URL은 이 화면에서만 유효하므로 저장할 때 뺀다. */
function mapPhotos(survey: Survey, change: (photo: Photo) => Photo): Survey {
  return {
    ...survey,
    extras: survey.extras.map(change),
    zones: survey.zones.map((zone) => ({
      ...zone,
      photos: Object.fromEntries(Object.entries(zone.photos).map(([slot, photo]) => [slot, change(photo)])),
    })),
  };
}

export function InspectorWorkspace({ report, visits, observations, disaster, estimatedMinutes, finishedCount, today, idempotencyKey }: {
  report: Report | null;
  visits: Report[];
  observations: Observation[];
  disaster?: Disaster;
  estimatedMinutes?: number;
  finishedCount: number;
  today: string;
  idempotencyKey: string;
}) {
  const [step, setStep] = useState<Step>("home");
  const [survey, setSurvey] = useState(() => emptySurvey(report, today));
  const [savedStep, setSavedStep] = useState<Step | null>(null);
  const [zoneIndex, setZoneIndex] = useState(0);
  const [angle, setAngle] = useState<Angle>("front");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [delivered, setDelivered] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const target = useRef<Target>("extra");
  const restored = useRef(false);

  const parcelList = parcels(report);
  const usesFruitSampling = isCitrusCrop(report?.cropType ?? parcelList[0]?.name);
  const summary = report ? summarize(survey, parcelList, usesFruitSampling) : null;
  const visit: Case | null = report && {
    report,
    name: [report.region, report.cropType].filter(Boolean).join(" ") || "농가 정보 미확인",
    region: report.region ?? "권역 미확인",
    crop: report.cropType ?? "작물 미확인",
    location: report.location ?? "농지 위치 미확인",
    number: report.reportNumber ?? "신고번호 미확인",
    disaster: disaster ? disasterLabel(disaster.disasterType) : "재해 정보 미확인",
    parcels: parcelList,
  };

  // 임시저장한 조사는 화면을 다시 열 때 한 번만 되살린다. 읽지 못하면 덮어쓰지 않는다.
  useEffect(() => {
    if (!report || restored.current) return;
    inspectorDraft<Draft>(report.id)
      .then((draft) => {
        restored.current = true;
        if (draft?.version !== 2) return;
        const restoredSurvey = mapPhotos(draft.survey, (photo) => ({
          ...photo, url: photo.file ? URL.createObjectURL(photo.file) : "",
        }));
        let resumeStep = draft.step;
        if (!usesFruitSampling) {
          const { sample } = allPhotos(restoredSurvey, true);
          restoredSurvey.extras = [...restoredSurvey.extras, ...sample];
          restoredSurvey.zones = restoredSurvey.zones.map(() => emptyZone());
          const unfinishedRate = summarize(restoredSurvey, parcels(report), false).farmRate == null;
          if (["zones", "items", "sample", "support"].includes(resumeStep) ||
              (unfinishedRate && ["photos", "review", "ledger", "preview"].includes(resumeStep))) {
            resumeStep = "rate";
          }
        }
        setSurvey(restoredSurvey);
        setSavedStep(resumeStep);
      })
      .catch(() => setError("이 기기에서 임시저장 자료를 읽지 못했어요."));
  }, [report, usesFruitSampling]);

  // 조사 중 입력은 이 기기에 자동으로 저장한다.
  useEffect(() => {
    if (!report || delivered || !restored.current || !SAVED_STEP[step]) return;
    inspectorDraft<Draft>(report.id, { draft: { version: 2, step, survey: mapPhotos(survey, (photo) => ({ ...photo, url: "" })) } })
      .then(() => setSavedStep(step))
      .catch(() => setError("이 기기에 임시저장하지 못했어요."));
  }, [report, delivered, survey, step]);

  // 시연용 표본 사진이 이 기기에 있을 때만 "시연용 사진 넣기"를 보인다(저장소에는 올리지 않는다)
  const [demoSampleReady, setDemoSampleReady] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.all(Object.values(DEMO_SAMPLE_PHOTOS).map((src) => fetch(src, { method: "HEAD" })))
      .then((responses) => {
        if (alive) setDemoSampleReady(responses.every((r) => r.ok));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step, zoneIndex]);

  function go(next: Step) {
    setError("");
    setStep(next);
  }

  function update(patch: Partial<Survey>) {
    setSurvey((previous) => ({ ...previous, ...patch }));
  }

  function updateZone(index: number, change: (zone: Zone) => Partial<Zone>) {
    setSurvey((previous) => ({
      ...previous,
      zones: previous.zones.map((zone, i) => (i === index ? { ...zone, ...change(zone) } : zone)),
    }));
  }

  function capture(next: Target, camera: boolean) {
    const input = fileInput.current;
    if (!input) return;
    target.current = next;
    input.multiple = next === "extra" && !camera;
    if (camera) input.setAttribute("capture", "environment");
    else input.removeAttribute("capture");
    input.click();
  }

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (files.some((file) => !["image/jpeg", "image/png"].includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024)) {
      setError("JPEG 또는 PNG 사진을 한 장당 10MB 이하로 선택해 주세요.");
      return;
    }
    setError("");
    const photos: Photo[] = files.map((file) => ({ file, url: URL.createObjectURL(file), revision: crypto.randomUUID() }));
    const to = target.current;
    if (to === "extra") {
      setSurvey((previous) => ({ ...previous, extras: [...previous.extras, ...photos] }));
      return;
    }
    const replaced = survey.zones[to.zone].photos[to.slot];
    if (replaced) URL.revokeObjectURL(replaced.url);
    updateZone(to.zone, (zone) => ({
      photos: { ...zone.photos, [to.slot]: photos[0] },
      saved: false,
      // 과실 사진이 바뀌면 이전 사진으로 센 기록은 쓰지 않는다.
      ...(to.slot === "leaf" ? {} : { countId: undefined, countState: "none" as const, note: undefined }),
    }));
    if (to.slot !== "leaf") {
      const empty = ANGLES.find(({ key }) => key !== to.slot && !survey.zones[to.zone].photos[key]);
      if (empty) setAngle(empty.key);
    }
  }

  /** 시연용 표본 사진(public/demo-photos)을 지금 구역의 앞면·뒷면·바닥 칸에 넣는다 */
  async function fillDemoSamplePhotos(index: number) {
    try {
      const entries = await Promise.all(
        ANGLES.map(async ({ key }) => {
          const response = await fetch(DEMO_SAMPLE_PHOTOS[key]);
          if (!response.ok) throw new Error(DEMO_SAMPLE_PHOTOS[key]);
          const file = new File([await response.blob()], `demo-${key}.jpg`, { type: "image/jpeg" });
          return [key, { file, url: URL.createObjectURL(file), revision: crypto.randomUUID() }] as const;
        }),
      );
      setError("");
      updateZone(index, (zone) => {
        ANGLES.forEach(({ key }) => {
          const old = zone.photos[key];
          if (old) URL.revokeObjectURL(old.url);
        });
        return {
          photos: { ...zone.photos, ...Object.fromEntries(entries) },
          saved: false,
          countId: undefined,
          countState: "none" as const,
          note: undefined,
        };
      });
      setAngle("front");
    } catch {
      setError("시연용 사진을 불러오지 못했어요.");
    }
  }

  function removeExtra(photo: Photo) {
    URL.revokeObjectURL(photo.url);
    setSurvey((previous) => ({ ...previous, extras: previous.extras.filter(({ revision }) => revision !== photo.revision) }));
  }

  /** 아직 올리지 않은 사진을 올리고 증거 ID를 돌려준다. */
  async function upload(photo: Photo, subject: string, damageItemNo: string) {
    if (photo.evidenceId) return photo.evidenceId;
    const form = new FormData();
    if (photo.file) form.set("photo", photo.file);
    form.set("revision", photo.revision);
    form.set("subject", subject);
    form.set("damageItemNo", damageItemNo);
    const { evidenceId, error } = await uploadInspectionPhoto(report!.id, form);
    if (!evidenceId) throw new Error(error ?? "사진을 올리지 못했어요.");
    setSurvey((previous) => mapPhotos(previous, (item) => (item.revision === photo.revision ? { ...item, evidenceId } : item)));
    return evidenceId;
  }

  const sampleItemNo = String(parcelList[0]?.itemNo || "");

  async function withBusy(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function begin() {
    const result = await beginInspection(report!.id);
    if (result?.error) throw new Error(result.error);
  }

  function startSampling() {
    void withBusy(async () => {
      await begin();
      setStep("sample");
    });
  }

  function countFruit(index: number) {
    const { photos } = survey.zones[index];
    const { front, back, ground } = photos;
    if (!front || !back || !ground) return;
    void withBusy(async () => {
      await begin();
      const frontEvidenceId = await upload(front, "WHOLE_TREE", sampleItemNo);
      const backEvidenceId = await upload(back, "WHOLE_TREE", sampleItemNo);
      const groundEvidenceId = await upload(ground, "DAMAGE_ZONE", sampleItemNo);
      const { count, error } = await countSampleFruit(report!.id, {
        zoneNo: index + 1, treeNo: 1, damageItemNo: parcelList[0].itemNo || null, frontEvidenceId, backEvidenceId, groundEvidenceId,
      });
      if (!count) throw new Error(error ?? "AI 카운트를 요청하지 못했어요. 직접 입력해 주세요.");
      updateZone(index, (zone) => {
        // 기다리는 동안 사진을 바꿨으면 결과를 버린다.
        if (ANGLES.some(({ key }) => zone.photos[key]?.revision !== photos[key]?.revision)) return {};
        const { suggestion } = count;
        if (count.nextAction === "CONFIRM_MEASUREMENT" && suggestion?.fallen_count != null && suggestion.attached_count != null) {
          return {
            countId: count.id, countState: "ai", saved: false,
            fallen: String(suggestion.fallen_count), attached: String(suggestion.attached_count),
            note: "AI 제안값이에요. 확인하고 필요하면 고쳐 주세요.",
          };
        }
        if (count.nextAction === "RETAKE_PHOTOS") {
          const retake = (suggestion?.photos ?? []).flatMap((photo) => {
            const found = ANGLES.find(({ key }) => String(zone.photos[key]?.evidenceId) === photo.evidence_id);
            return found && photo.status === "RETAKE" ? [`${found.short}${photo.message ? `: ${photo.message}` : ""}`] : [];
          });
          return { countId: count.id, countState: "retake", note: `다시 촬영해 주세요. ${retake.join(" / ")}`.trim() };
        }
        return { countId: count.id, countState: "failed", note: "AI가 세지 못했어요. 낙과·착과 수를 직접 입력해 주세요." };
      });
    });
  }

  function saveZone() {
    const zones = survey.zones.map((zone, i) => (i === zoneIndex ? { ...zone, saved: true } : zone));
    update({ zones });
    setError("");
    const incomplete = (zone: Zone) => zoneFallenRate(zone) == null || zoneLeafRate(zone) == null;
    const next = zoneIndex < zones.length - 1 ? zoneIndex + 1 : zones.findIndex(incomplete);
    if (next >= 0) {
      setZoneIndex(next);
      setAngle("front");
    } else {
      setStep("rate");
    }
  }

  function deliver() {
    if (!summary || summary.farmRate == null) {
      setError("피해율 계산에 필요한 입력이 남아 있어요.");
      return;
    }
    void withBusy(async () => {
      await begin();
      const ids = new Map<string, number>();
      for (const zone of usesFruitSampling ? survey.zones : []) {
        for (const slot of [...ANGLES.map(({ key }) => key), "leaf" as const]) {
          const photo = zone.photos[slot];
          if (!photo) continue;
          const subject = slot === "leaf" ? "CLOSE_UP" : slot === "ground" ? "DAMAGE_ZONE" : "WHOLE_TREE";
          ids.set(photo.revision, await upload(photo, subject, sampleItemNo));
        }
        const fallen = toNumber(zone.fallen);
        const attached = toNumber(zone.attached);
        if (zone.countId != null && fallen != null && attached != null) {
          const result = await confirmSampleFruit(report!.id, zone.countId, fallen, attached);
          if (result?.error) throw new Error(result.error);
        }
      }
      for (const photo of survey.extras) ids.set(photo.revision, await upload(photo, "", ""));
      if (!ids.size) throw new Error("현장 사진을 한 장 이상 올려주세요.");

      const uploaded = mapPhotos(survey, (photo) => ({ ...photo, evidenceId: ids.get(photo.revision) }));
      const result = await deliverInspection(
        report!.id, buildInspection(uploaded, parcelList, survey.inspectorName.trim(), usesFruitSampling), [...ids.values()], idempotencyKey,
      );
      if (result?.error) throw new Error(result.error);
      await inspectorDraft(report!.id, { draft: null }).catch(() => undefined);
      setDelivered(true);
      setSavedStep(null);
      setStep("submitted");
    });
  }

  const back = !usesFruitSampling && step === "rate" ? "symptoms" : !usesFruitSampling && step === "photos" ? "rate" : BACK[step];
  const showNav = step === "home" || step === "drafts" || step === "results";
  const total = visits.length + finishedCount;
  const openDrafts = () => go("drafts");
  const landChecked = (landCheck: InspectionChecklistResult["value"], next: Step) => {
    update({ landCheck });
    go(next);
  };

  function screen() {
    if (step === "drafts") {
      return (
        <DraftsScreen visit={visit} savedStep={savedStep && !delivered ? SAVED_STEP[savedStep] ?? null : null}
          onResume={() => go(savedStep!)} onHome={() => go("home")} />
      );
    }
    if (step === "results") {
      return <ResultsScreen today={today} visit={visit} summary={summary} delivered={delivered} onOpen={() => go("submitted")} />;
    }
    if (step === "home" || !visit || !summary) {
      return (
        <HomeScreen today={today} region={visit?.region ?? "배정 지역"} total={total} finished={finishedCount + Number(delivered)}
          current={delivered ? null : visit} estimatedMinutes={estimatedMinutes}
          others={visits.filter(({ id }) => id !== report?.id)} onOpen={() => go("visit")} />
      );
    }
    switch (step) {
      case "visit":
        return <VisitScreen visit={visit} today={today} estimatedMinutes={estimatedMinutes}
          onEvidence={() => go("evidence")} onStart={() => go("farmland")} onHome={() => go("home")} />;
      case "evidence":
        return <EvidenceScreen visit={visit} observations={observations} onStart={() => go("farmland")} />;
      case "farmland":
        return <FarmlandScreen visit={visit} onMatch={() => landChecked("MATCH", "symptoms")}
          onMismatch={() => go("mismatch")} onSave={openDrafts} />;
      case "mismatch":
        return <MismatchScreen survey={survey} onChange={update} onBack={(value) => landChecked(value, "farmland")}
          onContinue={(value) => landChecked(value, "symptoms")} onSave={openDrafts} />;
      case "symptoms":
        return <SymptomsScreen visit={visit} survey={survey} onChange={update} usesFruitSampling={usesFruitSampling} onStart={() => go(usesFruitSampling ? "zones" : "rate")} onSave={openDrafts} />;
      case "zones":
        return <ZonesScreen visit={visit} survey={survey} onChange={update} onNext={() => go("items")} onSave={openDrafts} />;
      case "items":
        return <ItemsScreen pending={busy} error={error} onStart={startSampling} onSave={openDrafts} />;
      case "sample":
        return <SampleScreen survey={survey} index={zoneIndex} angle={angle} busy={busy} error={error}
          onZone={(index) => { setZoneIndex(index); setAngle("front"); setError(""); }} onAngle={setAngle}
          onChange={(change) => updateZone(zoneIndex, change)} onCapture={(slot, camera) => capture({ zone: zoneIndex, slot }, camera)}
          onCount={() => countFruit(zoneIndex)} onNext={saveZone} onSave={openDrafts}
          onDemoPhotos={demoSampleReady ? () => fillDemoSamplePhotos(zoneIndex) : undefined} />;
      case "rate":
        return <RateScreen visit={visit} survey={survey} summary={summary} onChange={update} onNext={() => go(usesFruitSampling ? "support" : "photos")} />;
      case "support":
        return <SupportScreen summary={summary} onNext={() => go("photos")} />;
      case "photos":
        return <PhotosScreen survey={survey} usesFruitSampling={usesFruitSampling} error={error} onCapture={(camera) => capture("extra", camera)}
          onRemove={removeExtra} onNext={() => go("review")} onSave={openDrafts} />;
      case "review":
        return <ReviewScreen visit={visit} survey={survey} summary={summary}
          onLedger={() => go("ledger")} onSample={() => go(usesFruitSampling ? "sample" : "rate")} />;
      case "ledger":
        return <LedgerScreen visit={visit} survey={survey} summary={summary} disaster={disaster ?? {}}
          onChange={(patch) => setSurvey((previous) => ({ ...previous, ledger: { ...previous.ledger, ...patch } }))}
          onInspector={(inspectorName) => update({ inspectorName })} onPreview={() => go("preview")} onReview={() => go("review")} />;
      case "preview":
        return <PreviewScreen visit={visit} survey={survey} summary={summary} disaster={disaster ?? {}}
          pending={busy} error={error} onEdit={() => go("ledger")} onDeliver={deliver} />;
      case "submitted":
        return <SubmittedScreen visit={visit} summary={summary} onResults={() => go("results")} onHome={() => go("home")} />;
    }
  }

  return (
    <div className="ins">
      <header className="ins-header">
        <div className="ins-column">
          {back ? (
            <>
              <button type="button" className="ins-back" aria-label="이전 화면" disabled={busy} onClick={() => go(back)}>
                <FigmaIcon name="icon-arrow-left" size={22} />
              </button>
              <h2>{step === "rate" && !usesFruitSampling ? "피해율 입력" : TITLES[step]}</h2>
            </>
          ) : (
            <Link href="/" className="brand-line">
              <span className="brand-symbol"><FigmaIcon name="brand" size={30} /></span>
              <span>{TITLES[step]}</span>
            </Link>
          )}
        </div>
      </header>

      <input ref={fileInput} type="file" accept="image/jpeg,image/png" onChange={addPhotos} aria-label="현장 사진 파일" hidden />
      {screen()}

      {showNav && (
        <nav aria-label="현장조사 화면 메뉴" className="ins-nav">
          <div className="ins-column">
            {([["home", "calendar", "방문 목록"], ["drafts", "checklist", "내 작업"], ["results", "file", "조사 결과"]] as const).map(
              ([key, icon, label]) => (
                <button key={key} type="button" aria-current={step === key ? "page" : undefined} onClick={() => go(key)}>
                  <FigmaIcon name={`icon-${icon}-${step === key ? "blue" : "muted"}`} size={24} />
                  {label}
                </button>
              ),
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

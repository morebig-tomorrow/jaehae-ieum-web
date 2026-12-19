"use client";

import Link from "next/link";
import { useState } from "react";
import { formatArea } from "../lib/format";
import { PHOTO_DAMAGE_STYLE, type PhotoDamageStatus } from "../lib/photo-damage";
import { FigmaIcon } from "../ui/figma-icon";

export type BenefitReportOption = {
  id: number;
  label: string;
  region: string;
  cropType: string;
  damageAreaM2: number | null;
  cultivationAreaM2: number | null;
  photoStatus: PhotoDamageStatus;
};

export function BenefitsView({ options }: { options: BenefitReportOption[] }) {
  const [selectedId, setSelectedId] = useState(options[0]?.id);
  const selected = options.find(({ id }) => id === selectedId);
  const estimate = PHOTO_DAMAGE_STYLE[selected?.photoStatus ?? "UNKNOWN"];

  return (
    <div className="ax-two-col">
      <section className="ax-panel">
        <div>
          <span className="day-pill day-pill-amber">현장 확인 전</span>
          <h1 className="screen-title mt-2">피해 규모와 지원 기준</h1>
        </div>
        {options.length > 0 && <div className="flex flex-wrap gap-2" aria-label="피해 신고 선택">
          {options.map((item) => (
            <button type="button" key={item.id} aria-pressed={selectedId === item.id}
              onClick={() => setSelectedId(item.id)} className={`design-button ${selectedId === item.id ? "primary" : ""}`}>
              {item.label} · {item.cropType}
            </button>
          ))}
        </div>}
        {selected && <p className="support-text">선택 · {selected.label} {selected.region} {selected.cropType}</p>}
        <div className="callout-neutral">
          <h2 className="section-heading">AI 사진 피해 규모</h2>
          <p className="font-bold" style={{ color: estimate.color }}>{estimate.label}</p>
          <p>사진에서 보이는 징후를 확인했으며 피해 면적과 비율은 미확인입니다.</p>
          <p className="support-text">신고인 추정 {formatArea(selected?.damageAreaM2)} · 경작면적 {formatArea(selected?.cultivationAreaM2)}</p>
        </div>
        <div className="callout-amber">
          <div className="callout-amber-title"><FigmaIcon name="2d-notice-warn" size={24} />현장조사에서 피해 규모를 확인해요</div>
          <p>공식 농가 단위 피해율은 현장에서 확인한 수확 불가 환산면적 등을 바탕으로 산정합니다. 지원 대상과 지급 여부는 관할 기관이 확인합니다.</p>
        </div>
      </section>
      <section className="ax-panel">
        <h2 className="section-heading">공식 농작물 복구지원 기준</h2>
        <p className="support-text">현장조사에서 산정한 피해율과 복구 조치가 필요한지 함께 확인합니다.</p>
        <dl className="space-y-3">
          <div className="callout-neutral">
            <dt className="font-bold">20% 이상 70% 미만 · 농약대</dt>
            <dd>농약 살포가 필요한 피해에 적용되는 기준입니다.</dd>
          </div>
          <div className="callout-neutral">
            <dt className="font-bold">70% 이상 · 대파대</dt>
            <dd>재정식이 필요한 피해에 적용되는 기준입니다.</dd>
          </div>
        </dl>
        <p className="support-text">농림축산식품부 예규 제8조의2 기준이며, 농업재해대책 심의위원회에서 달리 정할 수 있습니다.</p>
        <a className="design-button" href="https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000270696" target="_blank" rel="noreferrer">
          농업재해 피해조사 보고요령 원문
        </a>
        <div className="screen-actions">
          <Link href="/reports/new" className="design-button primary">새 피해 신고</Link>
          <Link href="/reports" className="design-button">내 신고 목록 보기</Link>
        </div>
      </section>
    </div>
  );
}

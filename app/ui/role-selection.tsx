"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoNotice, DesignHeader } from "./design-shell";
import { FigmaIcon } from "./figma-icon";

const roles = [
  {
    name: "농민",
    icon: "2d-citrus",
    summary: "피해 신고·관찰 기록",
    description: "사진으로 처음 신고하고 이후의 피해를 같은 신고에 더해요.",
    ctaLabel: "농민 화면 열기",
    ctaClass: "design-button primary role-cta",
    chevron: "icon-chevron-white",
    href: "/farmer",
  },
  {
    name: "공무원",
    icon: "2d-report",
    summary: "자료 검토·팀 배치",
    description: "신고와 추가 사진을 비교하고 현장조사와 조사대장 업무를 관리합니다.",
    ctaLabel: "공무원 화면 열기",
    ctaClass: "design-button blue-outline role-cta",
    chevron: "icon-chevron-blue",
    href: "/official",
  },
  {
    name: "현장조사원",
    icon: "2d-inspector",
    summary: "방문·체크리스트",
    description: "농지에서 증상을 확인하고 직접 측정한 면적과 사진을 남겨요.",
    ctaLabel: "현장조사원 화면 열기",
    ctaClass: "design-button role-cta",
    chevron: "icon-chevron-dark",
    href: "/inspector",
  },
] as const;

export function RoleSelection() {
  const [layout, setLayout] = useState<"auto" | "mobile" | "desktop">("auto");

  return (
    <div className={`role-selection layout-${layout}`}>
      <div className="role-header-bar">
        <DesignHeader wide borderless>
          <button
            type="button"
            className="design-button desktop-view"
            style={{ minHeight: 42, paddingInline: 20, fontSize: 14, borderRadius: 10 }}
            onClick={() => setLayout("mobile")}
          >
            모바일 시작 보기
          </button>
        </DesignHeader>
      </div>

      <section className="role-hero-band">
        <div className="landing-width role-intro">
          <div className="role-hero">
            <p className="role-eyebrow desktop-view">제주 농업재해 · 해커톤 시연</p>
            <p className="role-eyebrow mobile-view">제주 농업재해</p>
            <h1 className="desktop-view">
              첫 피해 신고부터
              <br />
              현장 확인까지 이어져요
            </h1>
            <h1 className="mobile-view">신고부터 현장조사까지</h1>
            <p className="desktop-view">
              신고, 추가 사진, 실제 측정값을
              <br />
              하나의 신고번호로 확인할 수 있어요.
            </p>
            <p className="mobile-view">내 역할을 골라 시작하세요.</p>
          </div>

          <aside className="sample-card desktop-view" aria-label="신고 기록 예시">
            <span className="sample-pill">
              <FigmaIcon name="icon-file-orange" size={16} />
              신고 기록 예시
            </span>
            <h2>남원읍 노지감귤</h2>
            <div className="sample-photos">
              <div className="sample-photo-box">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma/citrus-stone.png" alt="과실 상처 예시 사진" />
              </div>
              <div className="sample-photo-box">
                <div
                  role="img"
                  aria-label="밭 전경 예시 사진"
                  className="sample-photo-crop"
                  style={{ backgroundPositionX: "50%" }}
                />
              </div>
              <div className="sample-photo-box">
                <div
                  role="img"
                  aria-label="떨어진 감귤 예시 사진"
                  className="sample-photo-crop"
                  style={{ backgroundPositionX: "100%" }}
                />
              </div>
            </div>
            <p className="sample-footnote">최초 신고 &nbsp;·&nbsp; 추가 관찰 &nbsp;·&nbsp; 현장조사</p>
          </aside>
        </div>
      </section>

      <main className="landing-width role-section">
        <h2 className="role-heading desktop-view">내가 하는 업무를 선택하세요</h2>

        <div className="role-grid">
          {roles.map((role) => (
            <div key={role.name} className="role-card">
              {/* Desktop layout (Figma 94:88) */}
              <div className="role-card-head desktop-view">
                <FigmaIcon name={role.icon} size={40} />
                <strong className="role-card-title">{role.name}</strong>
              </div>
              <p className="role-card-sub desktop-view">{role.summary}</p>
              <p className="role-card-desc desktop-view">{role.description}</p>
              <Link href={role.href} className={`${role.ctaClass} desktop-view`}>
                <FigmaIcon name={role.chevron} size={18} />
                {role.ctaLabel}
              </Link>

              {/* Mobile layout (Figma 94:177) */}
              <Link href={role.href} className="mobile-view flex w-full items-center gap-3">
                <FigmaIcon name={role.icon} size={42} />
                <span className="role-mobile-copy">
                  <strong>{role.name}</strong>
                  <span>{role.summary}</span>
                </span>
                <FigmaIcon name="icon-chevron-muted" size={20} />
              </Link>
            </div>
          ))}
        </div>

        <DemoNotice />

        <button
          type="button"
          className="design-button mobile-view role-pc-switch"
          onClick={() => setLayout("desktop")}
        >
          PC 시작 화면 보기
        </button>
      </main>
    </div>
  );
}

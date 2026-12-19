"use client";

import Link from "next/link";
import { DemoNotice } from "./design-shell";
import { FigmaIcon } from "./figma-icon";

const roles = [
  {
    name: "농민",
    icon: "2d-citrus",
    summary: "피해 신고 · 내 신고 확인",
    description: "사진으로 처음 신고하고 내 신고 처리 상태를 바로 확인해요.",
    ctaLabel: "농민 화면 열기",
    ctaClass: "design-button primary role-cta",
    chevron: "icon-chevron-white",
    href: "/farmer",
    featured: true,
  },
  {
    name: "공무원",
    icon: "2d-report",
    summary: "자료 검토 · 팀 배치",
    description: "신고와 추가 사진을 비교하고 현장조사와 조사대장 업무를 관리합니다.",
    ctaLabel: "공무원 화면 열기",
    ctaClass: "design-button blue-outline role-cta",
    chevron: "icon-chevron-blue",
    href: "/official",
    featured: false,
  },
  {
    name: "현장조사원",
    icon: "2d-inspector",
    summary: "방문 · 체크리스트",
    description: "농지에서 증상을 확인하고 직접 측정한 면적과 사진을 남겨요.",
    ctaLabel: "현장조사원 화면 열기",
    ctaClass: "design-button role-cta",
    chevron: "icon-chevron-dark",
    href: "/inspector",
    featured: false,
  },
] as const;

export function RoleSelection() {
  return (
    <div className="role-selection">
      <section className="role-hero-band">
        <div className="landing-width role-intro">
          <div className="role-hero">
            <div className="mb-6 flex items-center gap-3">
              <span className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center">
                <FigmaIcon name="brand" size={44} />
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="text-[19px] font-bold leading-tight tracking-[-0.02em] text-[#191F28]">
                  재해이음
                </span>
                <span className="text-[12px] font-semibold leading-tight text-[#FF6600]">
                  제주 농업재해 AX
                </span>
              </div>
            </div>
            <h1 className="desktop-view">
              첫 피해 신고부터
              <br />
              현장 확인까지 이어져요
            </h1>
            <h1 className="mobile-view">
              피해 신고부터
              <br />
              현장조사까지 한 번에
            </h1>
            <p className="desktop-view">
              신고, 사진 검토, 현장조사 결과를
              <br />
              하나의 신고번호로 확인할 수 있어요.
            </p>
            <p className="mobile-view">사용할 역할을 골라 바로 시작해 보세요.</p>
          </div>

          <aside className="sample-card desktop-view" aria-label="실제 신고 흐름">
            <span className="sample-pill">
              <FigmaIcon name="icon-file-orange" size={16} />
              실제 신고 흐름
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
            <div key={role.name} className={`role-card${role.featured ? " role-card-featured" : ""}`}>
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

              {/* Mobile native app intro card */}
              <Link href={role.href} className="mobile-view flex w-full items-center gap-3.5">
                <FigmaIcon name={role.icon} size={44} />
                <span className="role-mobile-copy">
                  <strong>{role.name}</strong>
                  <span>{role.summary}</span>
                </span>
                <FigmaIcon
                  name={role.featured ? "icon-chevron-dark" : "icon-chevron-muted"}
                  size={20}
                />
              </Link>
            </div>
          ))}
        </div>

        <div className="desktop-view">
          <DemoNotice />
        </div>
        <div className="mobile-view">
          <DemoNotice text="선택한 역할의 재해이음 화면으로 바로 이동해요." />
        </div>
      </main>
    </div>
  );
}

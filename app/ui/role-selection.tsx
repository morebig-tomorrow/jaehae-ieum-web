"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoNotice, DesignHeader } from "./design-shell";
import { FigmaIcon } from "./figma-icon";

const roles = [
  { name: "농민", icon: "farmer", summary: "사진과 증상을 남겨 피해 신고", description: "휴대폰으로 피해를 신고하고\n달라진 상태를 남겨요.", href: "/farmer" },
  { name: "공무원", icon: "office", summary: "신고 검토와 조사팀 배정", description: "PC에서 신고를 검토하고\n조사팀을 배정해요." },
  { name: "현장조사원", icon: "inspector", summary: "방문 목록과 현장 체크리스트", description: "농지에서 확인한 상태와\n측정값을 기록해요." },
] as const;
const samples = ["과실 상처", "밭 전경", "떨어진 감귤"];

export function RoleSelection() {
  const [layout, setLayout] = useState<"auto" | "mobile" | "desktop">("auto");
  const [unavailable, setUnavailable] = useState("");
  return (
    <div className={`role-selection layout-${layout}`}>
      <DesignHeader wide>
        <button type="button" className="design-button desktop-view" onClick={() => setLayout("mobile")}>휴대폰 화면</button>
      </DesignHeader>
      <main className="landing-width role-main">
        <div className="role-intro">
          <div className="role-hero">
            <div className="mobile-view"><FigmaIcon name="brand" /></div>
            <p className="role-eyebrow desktop-view">제주 농업재해 신고와 현장조사</p>
            <h1>피해 신고부터<br />현장조사까지<span className="desktop-view"> 한곳에서</span></h1>
            <p className="desktop-view">농민이 남긴 피해 기록을 공무원과 조사원이<br />같은 신고번호로 확인할 수 있어요.</p>
            <p className="mobile-view">내 역할을 선택해 시작하세요.</p>
          </div>
          <aside className="sample-card desktop-view">
            <h2>신고에 연결된 사진</h2>
            <p>남원읍 노지감귤 · 12월 11일</p>
            <div className="sample-photos">
              {samples.map((caption, index) => (
                <figure key={caption}>
                  <div role="img" aria-label={caption} className="sample-photo" style={{ backgroundPositionX: `${index * 50}%` }} />
                  <figcaption>{caption}</figcaption>
                </figure>
              ))}
            </div>
            <p>같은 신고에서 과실·밭·낙과를 함께 봐요.</p>
          </aside>
        </div>
        <h2 className="role-heading desktop-view">내 역할로 시작하기</h2>
        <div className="role-grid">
          {roles.map((role) => {
            const contents = (
              <>
                <span className={`role-icon ${role.icon === "office" ? "office-role" : role.icon}`}><FigmaIcon name={role.icon} darkName={`${role.icon}-dark`} /></span>
                <span className="role-copy">
                  <strong>{role.name}</strong>
                  <span className="desktop-view desktop-description">{role.description}</span>
                  <span className="mobile-view">{role.summary}</span>
                </span>
                <span className="mobile-view"><FigmaIcon name="chevron" darkName="chevron-dark" size={20} /></span>
                <span className="design-button desktop-view role-open">{role.name} 화면 열기</span>
              </>
            );
            return "href" in role ? (
              <Link key={role.name} href={role.href} className="role-card">{contents}</Link>
            ) : (
              <button key={role.name} type="button" className="role-card" onClick={() => setUnavailable(`${role.name} 화면을 연결할 준비가 되면 이용할 수 있어요.`)}>{contents}</button>
            );
          })}
        </div>
        {unavailable && <p className="support-text" role="status">{unavailable}</p>}
        <button type="button" className="design-button mobile-view role-pc" onClick={() => setLayout("desktop")}>PC 시작 화면</button>
        <DemoNotice />
      </main>
    </div>
  );
}

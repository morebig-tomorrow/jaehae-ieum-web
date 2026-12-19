import Link from "next/link";
import type { ReactNode } from "react";
import { FigmaIcon } from "./figma-icon";
import { ThemeToggle } from "./theme-toggle";

export function DesignHeader({ back, title, wide, children, outcome }: { back?: string; title?: string; wide?: boolean; children?: ReactNode; outcome?: boolean }) {
  return (
    <header className={outcome ? "design-header outcome-header" : "design-header"}>
      <div className={wide ? "landing-width" : "farmer-width"}>
        {outcome ? (
          <div className="brand-line"><FigmaIcon name="brand" />{title}</div>
        ) : back ? (
          <div className="brand-line">
            <Link className="back-link" href={back} aria-label="뒤로 가기"><FigmaIcon name="back" darkName="back-dark" /></Link>
            <span>{title}</span>
          </div>
        ) : (
          <>
            <Link href="/" className="brand-line"><FigmaIcon name="brand" />재해이음</Link>
            <div className="header-actions">{children}<ThemeToggle /></div>
          </>
        )}
      </div>
    </header>
  );
}

export function FarmerNav({ active }: { active: "home" | "reports" }) {
  return (
    <nav aria-label="농민 화면 메뉴" className="farmer-nav">
      <div className="farmer-width">
        <Link href="/farmer" aria-current={active === "home" ? "page" : undefined}>
          <FigmaIcon name={active === "home" ? "home-active" : "home"} darkName={active === "home" ? "home-active-dark" : "home-dark"} size={22} />홈
        </Link>
        <Link href="/reports" aria-current={active === "reports" ? "page" : undefined}>
          <FigmaIcon name={active === "reports" ? "report-active" : "report-tab"} darkName={active === "reports" ? "report-active-dark" : "report-tab-dark"} size={22} />신고 내역
        </Link>
        <Link href="/"><FigmaIcon name={active === "home" ? "role-tab-home" : "role-tab"} darkName={active === "home" ? "role-tab-home-dark" : "role-tab-dark"} size={22} />역할 선택</Link>
      </div>
    </nav>
  );
}

export function DemoNotice() {
  return <p className="demo-notice">시연용 서비스 · 실제 행정기관에 신고되지 않아요.</p>;
}

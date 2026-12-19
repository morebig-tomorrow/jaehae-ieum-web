import type { ReactNode } from "react";
import { FigmaIcon } from "../ui/figma-icon";

/** 화면 본문과 하단 버튼 영역 */
export function Screen({ step, children, actions, row }: {
  step?: 1 | 2 | 3;
  children: ReactNode;
  actions?: ReactNode;
  /** 하단 버튼을 가로로 놓는다. */
  row?: boolean;
}) {
  return (
    <>
      <main className="ins-column ins-body">
        {step && <Steps step={step} />}
        {children}
      </main>
      {actions && (
        <div className={`ins-actions${row ? " row" : ""}`}>
          <div className="ins-column">{actions}</div>
        </div>
      )}
    </>
  );
}

const STEPS = ["확인", "조사", "검토"];

export function Steps({ step }: { step: 1 | 2 | 3 }) {
  return (
    <ol className="ins-steps" aria-label="진행 단계">
      {STEPS.map((name, index) => (
        <li key={name} aria-current={index + 1 === step ? "step" : undefined}
          data-state={index + 1 < step ? "done" : index + 1 === step ? "active" : "pending"}>
          {index + 1} {name}
        </li>
      ))}
    </ol>
  );
}

export function Button({ tone = "primary", small, disabled, onClick, children }: {
  tone?: "primary" | "soft" | "line" | "ghost";
  small?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className={`ins-button ${tone}${small ? " small" : ""}`} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

export function Pill({ tone, done, children }: { tone?: "ok" | "issue" | "plain"; done?: boolean; children: ReactNode }) {
  return (
    <span className={`ins-pill${tone ? ` ${tone}` : ""}`}>
      {done && <FigmaIcon name="ins-done" size={12} />}
      {children}
    </span>
  );
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="ins-facts">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="ins-card warn text-[13px]">{children}</p> : null;
}

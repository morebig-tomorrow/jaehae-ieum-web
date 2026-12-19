export function KrdsStepper({ activeStep }: { activeStep: 1 | 2 | 3 | 4 }) {
  const steps = ["신고 접수", "보완 검토", "조사팀 배치", "조사대장 확정"];
  return (
    <div className="krds-stepper" aria-label="행정 처리 단계">
      {steps.map((label, idx) => {
        const n = idx + 1;
        const done = n < activeStep;
        const active = n === activeStep;
        return (
          <div key={label} className="inline-flex items-center gap-3">
            <span className={`krds-step ${done ? "done" : active ? "active" : ""}`}>
              <span className="krds-step-dot">
                {done ? (
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M3.2 8.2L6.4 11.4L12.8 4.8"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  n
                )}
              </span>
              {label}
            </span>
            {idx < steps.length - 1 && (
              <span className={done ? "krds-step-line done" : "krds-step-line"} />
            )}
          </div>
        );
      })}
    </div>
  );
}

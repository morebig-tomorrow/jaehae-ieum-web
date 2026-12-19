const FARMER_STEPS = ["피해 정보", "사진", "내용 확인"] as const;

export function ReportSteps({
  step,
  labels = FARMER_STEPS,
  tone = "orange",
  dualPc = false,
}: {
  step: 1 | 2 | 3;
  labels?: readonly [string, string, string];
  tone?: "orange" | "blue";
  dualPc?: boolean;
}) {
  const classes = [
    "report-steps",
    tone === "blue" ? "blue" : "",
    dualPc ? "dual-pc" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <ol className={classes} aria-label="진행 단계">
      {labels.map((name, index) => {
        const current = index + 1 === step;
        const done = index + 1 < step;
        return (
          <li
            key={name}
            aria-current={current ? "step" : undefined}
            data-state={done ? "done" : current ? "active" : "pending"}
          >
            <span>
              {done ? "✓" : index + 1} {name}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

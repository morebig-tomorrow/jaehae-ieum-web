const steps = ["입력", "확인", "접수"] as const;

export function ReportSteps({ step }: { step: 1 | 2 | 3 }) {
  return (
    <ol className="report-steps" aria-label="신고 진행 단계">
      {steps.map((name, index) => (
        <li key={name} aria-current={index + 1 === step ? "step" : undefined}>
          <span aria-hidden="true">{index + 1 < step ? "✓" : index + 1}</span>
          {name}
        </li>
      ))}
    </ol>
  );
}

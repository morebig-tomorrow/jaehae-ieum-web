import type { Finding } from "./types";

/** 사진 근거가 있는 AI 검토 결과만 전달받아 신고서에 들어갈 설명을 만든다. */
export function reportDamageDraft(findings: Finding[]): string {
  const lines = findings.flatMap((finding) => {
    const description = finding.description?.trim();
    if (!description) return [];
    const item = finding.damage_item_no != null ? `피해 ${finding.damage_item_no} · ` : "";
    const certainty = finding.certainty === "SUSPECTED" ? "사진에서 의심되는 내용" : "사진에서 관찰된 내용";
    return [`${item}${certainty} · ${description}`];
  });
  const content: string[] = [];
  let length = 0;
  // 피해 설명 저장 한도 안에서 문장 단위를 유지한다.
  for (const line of new Set(lines)) {
    if (length + line.length + 2 > 2000) break;
    content.push(line);
    length += line.length + (content.length > 1 ? 2 : 0);
  }
  return content.join("\n\n");
}

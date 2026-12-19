<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 디자인 시스템 기준 (`DESIGN.md`)

모든 UI 작업(컬러·타이포·간격·라운드·아이콘·레이아웃·컴포넌트 규격)은 [DESIGN.md](DESIGN.md)를 최우선 기준으로 따른다.

- 듀얼 톤 원칙: 농민용(`#FF6600` · 토스×당근) / 공무원·현장조사용(`#256EF4` · KRDS)
- 금지 사항: 장식용 그라데이션 금지, 본문 `12px`(보조 배지 `11px`) 미만 금지, 체크 기호(`✓`)는 폰트 글리프(`U+2713`) 대신 SVG/아이콘 컴포넌트 사용
- 화면 변경 시 `DESIGN.md`에 정의된 토큰(`--bg-*`, `--brand-*`, `--gov-*`, `--radius-*`)과 화면 명세를 먼저 확인한다.

## Figma 동기화

사용자 화면을 바꿀 때 웹 변경과 함께 해당 Figma 화면과 상태를 갱신한다. 이 저장소의 디자인 원본은 [모얼빅투모로우](https://www.figma.com/design/1w3eNkK5qmvRN1g5fk8rSM/)다. 완료 보고에는 수정한 Figma 화면 링크를 포함한다.

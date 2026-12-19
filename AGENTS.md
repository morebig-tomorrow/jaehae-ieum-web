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

- 듀얼 톤 원칙: 신고자용(`#FF6600` · 토스×당근) / 공무원·현장조사용(`#256EF4` · KRDS)
- 금지 사항: 장식용 그라데이션 금지, 본문 `12px`(보조 배지 `11px`) 미만 금지, 체크 기호(`✓`)는 폰트 글리프(`U+2713`) 대신 SVG/아이콘 컴포넌트 사용
- 화면 변경 시 `DESIGN.md`에 정의된 토큰(`--bg-*`, `--brand-*`, `--gov-*`, `--radius-*`)과 화면 명세를 먼저 확인한다.

## UI/UX 완성도 원칙 (토스 · 당근 수준)

기능 구현에만 그치지 않고, **토스(Toss)·당근(Karrot) 같은 국내 최상위 프로덕트 수준의 깔끔한 UI/UX**를 항상 기준으로 판단하고 설계한다.

- **명확한 시각적 위계와 스캔성**: `[필수]`·경고·오류는 의미 컬러(`#D93025` 등)로 즉시 눈에 띄게 구분하고, 제목·보조 설명·메타 정보의 크기·굵기·명도 대비를 분명히 나눠 한눈에 읽히게 한다.
- **한 화면 한 목표 · 낮은 인지 부하**: 단계당 하나의 핵심 행동과 1개의 명확한 주 CTA에 집중한다. 불필요한 장식·중복 버튼·과도한 안내 문구를 덜어내고, 고령 신고자도 바로 이해할 수 있는 짧고 친절한 한국어(`~해요`)로 쓴다.
- **정교한 여백·정렬·마감**: 4·8px 리듬의 여백, 둥근 컨테이너 내부 클리핑(`overflow-hidden`), 충분한 터치 영역(최소 `44px`), 자연스러운 상하 시선 흐름(불필요한 빈 여백이나 하단 쏠림 방지)을 매 화면에서 점검한다.
- **친절한 상태 피드백**: 로딩·불러오기·AI 분석·선택/완료 시 사용자가 현재 진행 상황을 직관적으로 알 수 있도록 토스식 단계별 상태 문구와 부드러운 피드백을 제공한다.

## AI 디자인 패턴 금지 (Anti-AI-Slop Rules)

AI가 관성적으로 생성하는 전형적인 템플릿·과장 UI 패턴을 **절대 사용하지 않는다**. 화면을 만들거나 수정할 때 아래 항목을 반드시 점검한다.

1. **중첩 박스 · 보더 남발 금지**: 카드 안에 아이콘 박스, 그 옆에 테두리 배지처럼 컨테이너와 `1px` 보더를 겹치지 않는다. 구역 구분은 여백과 단일 중립 표면(`#F7F8F9`)으로 해결한다.
2. **파스텔 틴트 안내 박스 남발 금지**: 주의·팁 문구마다 노랑(`#fff8e6`)·연주황·연보라 둥근 콜아웃 박스를 습관적으로 씌우지 않는다. 체크리스트와 축을 맞춘 인라인 항목(`✓`/`×` 대칭)이나 절제된 타이포그래피로 자연스럽게 녹인다.
3. **브랜드 색 과다 면적·버튼 오인 금지**: 브랜드 색(`#FF6600`)은 주 CTA와 꼭 필요한 소형 상태 배지(`22px · 6px 라운드` 틴트 톤)에만 쓴다. 클릭할 수 없는 배지(`D-9` 등)에 주 CTA와 같은 단색 주황 사각형을 쓰지 않는다.
4. **의미 없는 점멸·확대·장식 그라데이션 금지**: 실시간 처리 중이 아닌 상태에 `animate-ping` 점멸 점, 카드 `hover:scale-*`, 텍스트·배지 그라데이션, 컬러 좌측 바(`border-l-4`)를 넣지 않는다.
5. **소형 버튼에 다색 일러스트 축소 금지**: 헤더·칩·보조 버튼의 소형 아이콘(`14~18px`)에는 2D 컬러 일러스트를 축소해 넣지 않고, `currentColor`를 상속하는 단색 라인 SVG를 사용한다.
6. **과장된 AI 문구·추상 라벨 금지**: 실제 기능이 안내·가이드라면 `AI 촬영`처럼 부풀리지 않고 `촬영 가이드`처럼 일어나는 일을 정직하고 쉬운 한국어로 쓴다.

## Figma 동기화

사용자 화면을 바꿀 때 웹 변경과 함께 해당 Figma 화면과 상태를 갱신한다. 이 저장소의 디자인 원본은 [모얼빅투모로우](https://www.figma.com/design/1w3eNkK5qmvRN1g5fk8rSM/)다. 완료 보고에는 수정한 Figma 화면 링크를 포함한다.

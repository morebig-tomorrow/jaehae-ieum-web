# 재해이음 웹

농민이 피해를 신고하고, AI 사진 검토를 확인하고, 같은 농지의 추가 피해를 기록하는 시연 화면입니다.

## 로컬 실행

Node.js 24와 npm을 사용합니다. 백엔드는 농민 목록 API를 구현한 `feat/farmer-report-list` 브랜치 또는 해당 변경이 포함된 버전으로 실행합니다. Spring Boot와 PostgreSQL 실행 방법은 [백엔드 TECH.md](https://github.com/morebig-tomorrow/jaehae-ieum/blob/main/TECH.md)를 참고하세요.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

기본 웹 주소는 `http://localhost:3000`입니다. Spring Boot 기본 주소는 `http://localhost:8080`입니다. 포트가 다르면 `JAEHAE_API_URL`을 변경하세요. 사진 경로 rewrite에도 이 값이 쓰이므로, 운영 빌드에서는 빌드 전에 설정합니다.

## 시연

1. 새 신고에서 내 농지 불러오기를 열어 가상 농지를 고릅니다. 채워진 주소·권역·작물·경작 면적을 확인하고, 피해 정보와 사진을 기록합니다.
2. 신고 내용 확인 화면에서 입력값과 AI 검토를 확인합니다. 사진을 보강하거나 촬영이 어려운 사유를 기록할 수 있습니다.
3. 시연 신고를 제출하고 접수 결과에서 신고 번호를 확인합니다.
4. 상단 시연 날짜를 진행해 재관찰 일정을 확인합니다.
5. 추가 피해 기록에 증상, 사진, 추정 면적을 저장합니다.
6. 추가 기록 결과에서 저장 내용을 확인하고, 날짜별 타임라인에서 최초 기록과 추가 기록, 사진 비교 결과를 확인합니다.

이 화면은 가상 농민 `demo-farmer`의 시연 데이터로 동작합니다. 로그인과 접근 제어가 필요한 환경에 배포하기 전에 별도 인증을 구성해야 합니다.

## 농지 정보 연계

새 신고는 서버의 `app/lib/farmland.ts`에서 현재 가상 농민의 농지 목록을 읽습니다. 화면은 `FarmlandDirectory` 형식만 받으며, 농지를 고른 뒤에도 필드를 수정하거나 직접 입력할 수 있습니다. 피해 면적은 별도로 입력합니다.

공공 마이데이터 연계 시에는 이 조회 모듈에서 서버가 확인한 사용자와 본인정보 제공 요청을 바탕으로 농지 목록을 가져옵니다. 허용된 필드만 같은 형식으로 변환하고 면적을 제곱미터로 맞추면 화면과 신고 API를 그대로 사용할 수 있습니다.

## 구현과 검증

- Next.js App Router의 Server Component와 Suspense로 신고 데이터를 조회합니다. [데이터 조회 문서](https://nextjs.org/docs/app/getting-started/fetching-data)
- Server Action과 React `useActionState`로 폼을 처리합니다. [폼 문서](https://nextjs.org/docs/app/guides/forms)
- 백엔드 JSON 호출은 `app/lib/api.ts`에서 처리하고, 사진은 Next.js rewrite로 연결합니다.

```bash
npm run lint
npm run build
```

## 화면 구성

역할 선택은 `/`, 농민 홈은 `/farmer`, 신고 목록은 `/reports`, 관찰 일정은 `/schedule`, 공무원 PC 상황판은 `/official`, 현장조사 모바일은 `/inspector`에서 엽니다. 피그마 전체 페이지(`시연 시작`, `농민 모바일·PC`, `공무원 PC`, `현장조사 모바일`)와 2D 멀티컬러 아이콘, 라이트·다크 테마를 반영했습니다. 농민 홈과 관찰 일정의 시연 날짜에서 재관찰에 사용할 날짜를 진행하거나 초기화할 수 있습니다.

- 모바일과 PC 웹 모두에서 사용할 수 있도록 `app/manifest.ts`와 반응형 레이아웃(농민 모바일 2단계 신고 위저드 / 농민 PC 1080px 2열 대시보드)을 제공합니다.
- 새 신고와 추가 피해 기록은 고령 농민의 입력 부담을 줄이기 위해 **내 밭 1탭 선택 → 피해 면적 비율·평/㎡ 환산 → 오늘/어제 날짜 선택 → 인라인 사진 촬영·앨범 선택 → 말로 입력하기(브라우저 Web Speech API, 증상 자동 체크 제안)** 흐름을 지원합니다.

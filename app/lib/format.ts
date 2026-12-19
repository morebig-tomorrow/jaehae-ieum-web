/** 백엔드 시각은 한국 시간(+09:00)으로 온다. 화면도 한국 시간으로 보여준다. */

const dateTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const dateOnly = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "short",
});

export function formatDateTime(value: string | null | undefined) {
  return value ? dateTime.format(new Date(value)) : "미확인";
}

/** "2026-12-09" 같은 날짜만 있는 값 */
export function formatDate(value: string | null | undefined) {
  return value ? dateOnly.format(new Date(`${value}T00:00:00+09:00`)) : "미확인";
}

/** 면적. 값이 없으면 0이 아니라 미확인으로 보여준다. */
export function formatArea(value: number | null | undefined) {
  return value == null ? "미확인" : `${value.toLocaleString("ko-KR")}㎡`;
}

/** datetime-local 입력값("2026-12-07T08:00")을 한국 시간 ISO 문자열로 바꾼다. */
export function toKstIso(local: string) {
  return local ? `${local}:00+09:00` : undefined;
}

/** 백엔드 시각을 datetime-local 기본값으로 바꾼다. 백엔드가 +09:00로 주므로 앞 16자리가 한국 시간이다. */
export function toLocalInput(iso: string) {
  return iso.slice(0, 16);
}

const shortDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
});

export function formatShortDate(value: string | null | undefined) {
  return value ? shortDate.format(new Date(value)) : "날짜 미확인";
}

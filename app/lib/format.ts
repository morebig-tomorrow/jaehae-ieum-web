import type { DamageQuantity } from "./types";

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

export const M2_PER_PYEONG = 3.305785;

/** 제곱미터를 평(반올림 정수)으로 바꾼다. 값이 없으면 null을 돌려준다. */
export function toPyeong(m2: number | null | undefined) {
  if (m2 == null || !Number.isFinite(m2) || m2 <= 0) return null;
  return Math.round(m2 / M2_PER_PYEONG);
}

export function formatDamageQuantity(quantity: DamageQuantity | null | undefined) {
  return quantity?.value != null && quantity.unit
    ? `${quantity.value.toLocaleString("ko-KR")}${quantity.unit}`
    : "미확인";
}

/** 면적. 값이 없으면 0이 아니라 미확인으로 보여준다. */
export function formatArea(value: number | null | undefined) {
  return value == null ? "미확인" : `${value.toLocaleString("ko-KR")}㎡`;
}

/** datetime-local 값("2026-12-07T09:00")의 날짜만 며칠 옮긴다. */
export function shiftLocalDate(local: string, daysDelta: number) {
  const [datePart, timePart = "09:00"] = local.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return local;
  const shifted = new Date(Date.UTC(y, m - 1, d + daysDelta));
  const yyyy = shifted.getUTCFullYear();
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(shifted.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${timePart.slice(0, 5)}`;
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

const monthDayTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "12월 11일 09:10" */
export function formatMonthDayTime(value: string | null | undefined) {
  return value ? monthDayTime.format(new Date(value)).replace(/\.\s?/g, "") : "미확인";
}

const kstDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });

/** 신고 확정일을 1일 차로 센 관찰 일차. 날짜가 없으면 null. */
export function dayNumberFrom(start: string | null | undefined, value: string | null | undefined) {
  if (!start || !value) return null;
  const a = Date.parse(kstDay.format(new Date(start)));
  const b = Date.parse(kstDay.format(new Date(value)));
  return Math.round((b - a) / 86_400_000) + 1;
}

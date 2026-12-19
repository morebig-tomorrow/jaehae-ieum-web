// 재난지원금 지급 계좌용 은행 목록.
// 로고는 각 금융기관의 상표이며 은행을 알아보게 하려는 식별 목적으로만 쓴다.
// 출처
// - 대부분: github.com/mkroo/korean-bank-detector (assets/logos/symbol, 커밋 3dd1546)
// - 제주은행: 제주은행 홈페이지 공유 이미지(jejubank.co.kr/hmpg/images/comm/jeju_bank_thumbnail.png)에서 심볼만 잘라 냄
// - 우체국: Wikimedia Commons "Emblem of Korea Post.svg"
// - 신협: Wikimedia Commons "신협 로고.svg" 에서 심볼 부분만 남김
// - IBK기업은행: 원본 SVG가 커서(579KB) PNG로 바꿈

export type Bank = {
  id: string;
  name: string;
  /** public 기준 로고 경로 */
  logo: string;
  /** 처음 화면에 바로 보이는 은행. 제주 농가가 많이 쓰는 곳을 앞에 둔다. */
  primary?: boolean;
  /** 예전 이름이나 다르게 부르는 이름. 저장된 프로필을 찾을 때 쓴다. */
  aliases?: string[];
};

export const BANKS: Bank[] = [
  { id: "nh", name: "NH농협은행", logo: "/banks/nonghyup.svg", primary: true, aliases: ["농협중앙회", "농협은행"] },
  { id: "nh-local", name: "지역농·축협", logo: "/banks/nonghyup.svg", primary: true, aliases: ["지역농협", "단위농협", "축협"] },
  { id: "jeju", name: "제주은행", logo: "/banks/jeju.png", primary: true },
  { id: "suhyup", name: "수협은행", logo: "/banks/suhyup.svg", primary: true, aliases: ["수협"] },
  { id: "post", name: "우체국", logo: "/banks/post.svg", primary: true },
  { id: "kb", name: "KB국민은행", logo: "/banks/kookmin.svg", primary: true, aliases: ["국민은행"] },
  { id: "shinhan", name: "신한은행", logo: "/banks/shinhan.svg", primary: true },
  { id: "kakao", name: "카카오뱅크", logo: "/banks/kakaobank.svg", primary: true },
  { id: "kfcc", name: "새마을금고", logo: "/banks/kfcc.svg", primary: true },
  { id: "woori", name: "우리은행", logo: "/banks/woori.svg" },
  { id: "hana", name: "하나은행", logo: "/banks/hana.svg" },
  { id: "ibk", name: "IBK기업은행", logo: "/banks/ibk.png", aliases: ["기업은행"] },
  { id: "cu", name: "신협", logo: "/banks/cu.svg" },
  { id: "toss", name: "토스뱅크", logo: "/banks/toss.svg" },
  { id: "kbank", name: "케이뱅크", logo: "/banks/kbank.svg" },
  { id: "sc", name: "SC제일은행", logo: "/banks/sc-jeil.svg" },
  { id: "im", name: "iM뱅크", logo: "/banks/daegu.svg", aliases: ["대구은행"] },
  { id: "busan", name: "부산은행", logo: "/banks/busan.svg" },
];

export const PRIMARY_BANKS = BANKS.filter((bank) => bank.primary);
export const MORE_BANKS = BANKS.filter((bank) => !bank.primary);

export function findBank(name: string): Bank | undefined {
  const key = name.trim();
  return BANKS.find((bank) => bank.name === key || bank.aliases?.includes(key));
}

export const ACCOUNT_DIGITS_MIN = 10;
export const ACCOUNT_DIGITS_MAX = 14;

export function accountDigits(value: string) {
  return value.replace(/\D/g, "");
}

export function isAccountLengthValid(value: string) {
  const length = accountDigits(value).length;
  return length >= ACCOUNT_DIGITS_MIN && length <= ACCOUNT_DIGITS_MAX;
}

/**
 * 은행별 대표 계좌번호 자리 나눔. 입력 중 하이픈 위치가 흔들리지 않도록 은행마다 한 형식만 둔다.
 * 목록에 없는 은행이나 길이는 GENERIC_GROUPS 를 쓴다. 시연용 편의 기능이며 은행 공식 규격 검증은 아니다.
 */
const ACCOUNT_GROUPS: Record<string, Record<number, number[]>> = {
  nh: { 13: [3, 4, 4, 2] },
  "nh-local": { 13: [3, 4, 4, 2] },
  kb: { 14: [6, 2, 6] },
  shinhan: { 12: [3, 3, 6] },
  woori: { 13: [4, 3, 6] },
  hana: { 14: [3, 6, 5] },
  ibk: { 14: [3, 6, 2, 3] },
  kakao: { 13: [4, 2, 7] },
  toss: { 12: [4, 4, 4] },
  kbank: { 12: [3, 3, 6] },
  sc: { 11: [3, 2, 6] },
  post: { 14: [6, 2, 6] },
};

const GENERIC_GROUPS: Record<number, number[]> = {
  10: [3, 3, 4],
  11: [3, 2, 6],
  12: [3, 3, 6],
  13: [3, 4, 4, 2],
  14: [6, 2, 6],
};

function groupsFor(bankId: string | undefined, length: number) {
  const byBank = bankId ? ACCOUNT_GROUPS[bankId] : undefined;
  if (byBank) {
    // 형식이 알려진 은행은 입력 중에도 가장 흔한 형식을 앞에서부터 적용해 하이픈 위치가 흔들리지 않게 한다.
    // 입력 중에는 그 은행의 가장 긴 형식을 쓴다. (숫자 키는 오름차순으로 나열되므로 마지막 값)
    const longest = Math.max(...Object.keys(byBank).map(Number));
    return byBank[length] ?? byBank[longest];
  }
  return GENERIC_GROUPS[length] ?? GENERIC_GROUPS[13];
}

/** 숫자만 받아 은행 형식대로 하이픈을 넣는다. 최대 자리수를 넘는 숫자는 버린다. */
export function formatAccount(bankId: string | undefined, value: string) {
  const digits = accountDigits(value).slice(0, ACCOUNT_DIGITS_MAX);
  const groups = groupsFor(bankId, digits.length);
  const parts: string[] = [];
  let index = 0;
  for (const size of groups) {
    if (index >= digits.length) break;
    parts.push(digits.slice(index, index + size));
    index += size;
  }
  if (index < digits.length) parts.push(digits.slice(index));
  return parts.join("-");
}

/** 앞 3자리와 끝 2자리만 남기고 가린다. 하이픈이 있으면 그 위치를 그대로 두고, 없으면 4자리씩 띄운다. */
export function maskAccount(value: string) {
  const digits = accountDigits(value);
  const total = digits.length;
  if (!value.includes("-") && total > 5) {
    const hidden = "*".repeat(total - 5).replace(/(.{4})(?=.)/g, "$1 ");
    return `${digits.slice(0, 3)} ${hidden} ${digits.slice(-2)}`;
  }
  let seen = 0;
  return value.replace(/\d/g, (digit) => {
    seen += 1;
    return seen <= 3 || seen > total - 2 ? digit : "*";
  });
}

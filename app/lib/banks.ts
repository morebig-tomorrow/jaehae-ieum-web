// 재난지원금 지급 계좌용 은행 목록.
// 로고는 각 금융기관의 상표이며 은행을 알아보게 하려는 식별 목적으로만 쓴다.
// 출처: github.com/mkroo/korean-bank-detector (assets/logos/symbol, 커밋 3dd1546)
// 로고 파일이 없는 기관은 이름 첫 글자로 만든 표시(monogram)를 쓴다.

export type Bank = {
  id: string;
  name: string;
  /** public 기준 경로. 없으면 monogram 을 그린다. */
  logo?: string;
  monogram?: { text: string; color: string };
  /** 처음 화면에 바로 보이는 은행. 제주 농가가 많이 쓰는 곳을 앞에 둔다. */
  primary?: boolean;
  /** 예전 이름이나 다르게 부르는 이름. 저장된 프로필을 찾을 때 쓴다. */
  aliases?: string[];
};

export const BANKS: Bank[] = [
  { id: "nh", name: "NH농협은행", logo: "/banks/nonghyup.svg", primary: true, aliases: ["농협중앙회", "농협은행"] },
  { id: "nh-local", name: "지역농·축협", logo: "/banks/nonghyup.svg", primary: true, aliases: ["지역농협", "단위농협", "축협"] },
  { id: "jeju", name: "제주은행", monogram: { text: "제주", color: "#1a5bb5" }, primary: true },
  { id: "suhyup", name: "수협은행", logo: "/banks/suhyup.svg", primary: true, aliases: ["수협"] },
  { id: "post", name: "우체국", monogram: { text: "우", color: "#e4002b" }, primary: true },
  { id: "kb", name: "KB국민은행", logo: "/banks/kookmin.svg", primary: true, aliases: ["국민은행"] },
  { id: "shinhan", name: "신한은행", logo: "/banks/shinhan.svg", primary: true },
  { id: "kakao", name: "카카오뱅크", logo: "/banks/kakaobank.svg", primary: true },
  { id: "kfcc", name: "새마을금고", logo: "/banks/kfcc.svg", primary: true },
  { id: "woori", name: "우리은행", logo: "/banks/woori.svg" },
  { id: "hana", name: "하나은행", logo: "/banks/hana.svg" },
  { id: "ibk", name: "IBK기업은행", logo: "/banks/ibk.png", aliases: ["기업은행"] },
  { id: "cu", name: "신협", monogram: { text: "신협", color: "#0067ac" } },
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

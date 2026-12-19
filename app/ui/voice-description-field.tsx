"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type SpeechRecognitionResultItem = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: SpeechRecognitionResultItem;
};

type SpeechRecognitionEventLike = {
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionErrorEventLike = {
  error: string;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const SYMPTOM_KEYWORDS: { symptom: string; patterns: RegExp[] }[] = [
  { symptom: "과피 상처", patterns: [/상처/, /껍질/, /과피/, /찍힘/, /패임/, /터짐/, /파손/] },
  { symptom: "과실 파손", patterns: [/깨졌/, /깨진/, /깨짐/, /쪼개/, /갈라/, /으깨/] },
  { symptom: "낙과", patterns: [/낙과/, /떨어/, /후두둑/, /바닥/] },
  { symptom: "변색", patterns: [/변색/, /누렇/, /갈색/, /까맣/, /얼룩/, /색이/] },
  { symptom: "부패 의심", patterns: [/부패/, /썩/, /무르/, /물러/, /곰팡이/] },
  { symptom: "가지 꺾임", patterns: [/가지/, /꺾/, /부러/] },
  { symptom: "잎 손상", patterns: [/잎/, /이파리/, /찢어/] },
  { symptom: "쓰러짐(도복)", patterns: [/쓰러/, /도복/, /넘어/, /기울/] },
  { symptom: "비닐·지주 파손", patterns: [/비닐/, /하우스/, /지주/, /방풍망/, /시설/, /찢어/] },
  { symptom: "침수 흔적", patterns: [/침수/, /잠겼/, /잠겨/, /물에/] },
  { symptom: "물 고임", patterns: [/고임/, /고여/, /배수/, /넘쳐/] },
  { symptom: "뿌리 썩음 의심", patterns: [/뿌리/, /썩/, /습해/] },
  { symptom: "토사 유입", patterns: [/토사/, /흙/, /유실/, /밀려/] },
  { symptom: "잎 변색·시듦", patterns: [/시들/, /시듦/, /누렇/, /잎/] },
  { symptom: "잎 마름·갈변", patterns: [/마름/, /말랐/, /갈변/, /타들/] },
  { symptom: "과실 언 피해", patterns: [/얼어/, /얼었/, /언/, /동해/, /한파/, /냉해/] },
  { symptom: "개화·착과 불량", patterns: [/개화/, /착과/, /열매가 안/, /꽃/] },
  { symptom: "고사 의심", patterns: [/고사/, /죽어/, /죽었/, /말라죽/] },
];

export function extractSymptomsFromSpeech(transcript: string, allowedSymptoms?: readonly string[]) {
  const matched = SYMPTOM_KEYWORDS.filter(({ patterns }) =>
    patterns.some((re) => re.test(transcript)),
  ).map(({ symptom }) => symptom);
  if (!allowedSymptoms?.length) return matched;
  const allowedSet = new Set(allowedSymptoms);
  return matched.filter((item) => allowedSet.has(item));
}

const emptySubscribe = () => () => {};
function hasSpeechRecognition() {
  return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * 말하기(Web Speech API)로 피해 설명을 채우는 입력칸.
 * 음성에 담긴 증상 표현이 있으면 콜백으로 알려 농민이 확인·수정할 수 있게 돕는다.
 */
export function VoiceDescriptionField({
  label = "피해 설명",
  hint,
  placeholder = "예: 우박으로 감귤 껍질에 상처가 생기고 일부 떨어졌어요",
  rows = 3,
  defaultValue = "",
  value,
  onValueChange,
  includeName = true,
  allowedSymptoms,
  onAutoSymptoms,
}: {
  label?: string;
  hint?: string;
  placeholder?: string;
  rows?: number;
  defaultValue?: string;
  value?: string;
  onValueChange?: (next: string) => void;
  includeName?: boolean;
  allowedSymptoms?: readonly string[];
  onAutoSymptoms?: (symptoms: string[]) => void;
}) {
  const supported = useSyncExternalStore(emptySubscribe, hasSpeechRecognition, () => false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [internalText, setInternalText] = useState(defaultValue);
  const text = value ?? internalText;
  const setTextValue = (updater: string | ((prev: string) => string)) => {
    const next = typeof updater === "function" ? updater(text) : updater;
    if (value === undefined) setInternalText(next);
    onValueChange?.(next);
  };
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  function toggleVoice() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      setInterim("");
      return;
    }

    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) {
      setStatus("이 브라우저에서는 말하기 입력을 지원하지 않아요. 키보드 마이크를 사용해 주세요.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = "ko-KR";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const piece = result[0]?.transcript?.trim() ?? "";
        if (!piece) continue;
        if (result.isFinal) finalChunk += (finalChunk ? " " : "") + piece;
        else interimChunk += (interimChunk ? " " : "") + piece;
      }
      setInterim(interimChunk);
      if (finalChunk) {
        setTextValue((prev) => (prev.trim() ? `${prev.trim()} ${finalChunk}` : finalChunk));
        setInterim("");
        const matched = extractSymptomsFromSpeech(finalChunk, allowedSymptoms);
        if (matched.length > 0 && onAutoSymptoms) {
          onAutoSymptoms(matched);
          setStatus(`말씀하신 내용에서 "${matched.join(", ")}" 증상을 자동으로 표시했어요. 맞는지 확인해 주세요.`);
        } else {
          setStatus("말씀하신 내용을 입력했어요. 틀린 글자가 있으면 고쳐 주세요.");
        }
      }
    };

    recognition.onerror = (event) => {
      setListening(false);
      setInterim("");
      if (event.error === "not-allowed") {
        setStatus("마이크 권한이 꺼져 있어요. 브라우저 설정에서 마이크를 허용해 주세요.");
      } else if (event.error !== "aborted") {
        setStatus("목소리를 잘 듣지 못했어요. 다시 눌러 천천히 말씀해 주세요.");
      }
    };

    recognition.onend = () => {
      setListening(false);
      setInterim("");
    };

    recognitionRef.current = recognition;
    setStatus("듣고 있어요. 피해 상태를 편하게 말씀해 주세요.");
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setStatus("음성 입력을 시작하지 못했어요. 다시 시도해 주세요.");
    }
  }

  return (
    <div className="space-y-2.5">
      <label htmlFor="description-input" className="block">
        <span className="block text-[17px] font-bold text-[var(--foreground)]">{label}</span>
        {hint && <span className="mt-0.5 block text-[13px] text-[var(--subtle)]">{hint}</span>}
      </label>

      {/* 회색 입력 상자 안 오른쪽 아래에 마이크 버튼을 둔다 */}
      <div
        className={`relative rounded-2xl bg-[var(--fill)] transition focus-within:bg-white focus-within:shadow-[0_0_0_2px_var(--accent)] ${
          listening ? "bg-white shadow-[0_0_0_2px_var(--accent)]" : ""
        }`}
      >
        <textarea
          id="description-input"
          name={includeName ? "description" : undefined}
          rows={rows}
          value={text}
          onChange={(event) => setTextValue(event.target.value)}
          placeholder={placeholder}
          className={`block w-full resize-none bg-transparent px-4 pt-3.5 text-[16px] leading-relaxed text-[var(--foreground)] outline-none placeholder:text-[var(--subtle)] ${
            supported ? "pb-14" : "pb-3.5"
          }`}
        />
        {supported && (
          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
            {listening && (
              <span className="text-[13px] font-bold text-[var(--accent)]" aria-hidden="true">
                듣는 중
              </span>
            )}
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={listening}
              aria-label={listening ? "말로 입력 멈추기" : "말로 입력하기"}
              className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition ${
                listening
                  ? "bg-[var(--accent)] text-white"
                  : "bg-white text-[var(--foreground-2)] shadow-[0_1px_3px_rgba(0,0,0,0.12)] hover:text-[var(--accent)]"
              }`}
            >
              {listening && (
                <span className="absolute inset-0 animate-ping rounded-full bg-[var(--accent)] opacity-30" aria-hidden="true" />
              )}
              {listening ? (
                <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
                  <rect x="5" y="5" width="10" height="10" rx="2" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0014 0M12 18v3" />
                </svg>
              )}
            </button>
          </div>
        )}
      </div>

      {interim && (
        <p className="rounded-xl bg-[var(--fill)] px-3 py-2 text-[14px] text-[var(--muted)]" aria-live="polite">
          {interim}
        </p>
      )}
      {status && (
        <p className="text-[13px] leading-relaxed text-[var(--active)]" role="status" aria-live="polite">
          {status}
        </p>
      )}
    </div>
  );
}

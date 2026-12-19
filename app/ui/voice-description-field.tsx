"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { inputClass } from "./parts";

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
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="description-input" className="text-base font-bold text-[var(--foreground)]">
          {label}
          {hint && <span className="ml-2 text-xs font-normal text-[var(--muted)]">{hint}</span>}
        </label>
        {supported && (
          <button
            type="button"
            onClick={toggleVoice}
            aria-pressed={listening}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold cursor-pointer ${
              listening
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)]"
                : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)]"
            }`}
          >
            <span aria-hidden="true">{listening ? "■" : "🎙"}</span>
            {listening ? "듣는 중… 누르면 멈춤" : "말로 입력하기"}
          </button>
        )}
      </div>

      <textarea
        id="description-input"
        name={includeName ? "description" : undefined}
        rows={rows}
        value={text}
        onChange={(event) => setTextValue(event.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />

      {interim && (
        <p className="rounded-xl bg-[var(--fill)] px-3 py-2 text-sm text-[var(--muted)]" aria-live="polite">
          인식 중: {interim}
        </p>
      )}
      {status && (
        <p className="text-xs leading-relaxed text-[var(--active)]" role="status" aria-live="polite">
          {status}
        </p>
      )}
    </div>
  );
}

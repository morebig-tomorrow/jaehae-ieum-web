"use client";

import { type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from "react";

import { MAP_REGIONS, MAP_SIZE, type MapRegion } from "./jeju-regions";

export type MapCase = {
  id: string;
  region: string;
  label: string;
  /** 신고 주소에 들어 있는 리 이름(예: 위미리). 없으면 읍면 안 아무 곳에 찍는다. */
  village?: string | null;
  /** 농민이 추정한 피해 면적. 공식 판정값이 아니다. */
  damageAreaM2?: number | null;
  cultivationAreaM2?: number | null;
};

export type DamageLevel = "severe" | "caution" | "minor" | "none";

export const DAMAGE_STYLE: Record<DamageLevel, { fill: string; stroke: string; dot: string; label: string }> = {
  severe: { fill: "#FBD3CC", stroke: "#D7261E", dot: "#D7261E", label: "심각" },
  caution: { fill: "#FDE2C8", stroke: "#E8650F", dot: "#F2771A", label: "주의" },
  minor: { fill: "#FFF2BF", stroke: "#D9A400", dot: "#E3AC00", label: "경미" },
  none: { fill: "#F2F4F6", stroke: "#9DB0C4", dot: "#8A949E", label: "미확인" },
};

/** 점 색: 신고별 피해 비율(농민 추정 피해 면적 / 경작 면적). 50% 이상 심각, 35~49% 주의, 35% 미만 경미. */
export function caseDamageLevel(c: Pick<MapCase, "damageAreaM2" | "cultivationAreaM2">): DamageLevel {
  if (!c.damageAreaM2 || !c.cultivationAreaM2) return "none";
  const ratio = c.damageAreaM2 / c.cultivationAreaM2;
  if (ratio >= 0.5) return "severe";
  if (ratio >= 0.35) return "caution";
  return "minor";
}

/** 읍면 색: 읍면 안 신고의 농민 추정 피해 면적 합계. 2ha 이상 심각, 1~2ha 주의, 1ha 미만 경미. */
export function regionDamageLevel(totalDamageM2: number): DamageLevel {
  if (totalDamageM2 >= 20_000) return "severe";
  if (totalDamageM2 >= 10_000) return "caution";
  if (totalDamageM2 > 0) return "minor";
  return "none";
}

/**
 * 리 단위 대략적 위치. 읍면 경계 상자(bbox) 안의 비율 좌표이며 북쪽이 위다.
 * 실제 지번 좌표가 아니라 주소의 리 이름으로 고른 표시 위치다.
 */
const VILLAGE_ANCHORS: Record<string, Record<string, [number, number]>> = {
  남원읍: {
    하례리: [0.1, 0.62],
    신례리: [0.22, 0.48],
    위미리: [0.33, 0.78],
    수망리: [0.5, 0.28],
    남원리: [0.55, 0.82],
    한남리: [0.68, 0.5],
    태흥리: [0.8, 0.8],
  },
  표선면: {
    가시리: [0.42, 0.28],
    토산리: [0.32, 0.8],
    하천리: [0.5, 0.82],
    세화리: [0.78, 0.74],
  },
  성산읍: {
    고성리: [0.72, 0.22],
    수산리: [0.45, 0.3],
    난산리: [0.25, 0.5],
    온평리: [0.78, 0.6],
    신풍리: [0.18, 0.72],
    신산리: [0.35, 0.86],
  },
};

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function polygon(d: string): [number, number][] {
  const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const points: [number, number][] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) points.push([nums[i], nums[i + 1]]);
  return points;
}

function inside([x, y]: [number, number], poly: [number, number][]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** 문자열에서 만든 시드로 0~1 난수를 낸다. 같은 신고는 항상 같은 자리에 찍힌다. */
function seeded(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}

/** 경계선에 닿지 않을 만큼 읍면 안쪽인지 본다. */
function wellInside([x, y]: [number, number], poly: [number, number][]) {
  return [
    [0, 0],
    [3.5, 0],
    [-3.5, 0],
    [0, 3.5],
    [0, -3.5],
  ].every(([dx, dy]) => inside([x + dx, y + dy], poly));
}

/** 리 위치 주변에 흩어 찍는다. 다른 점과 겹치지 않게 하고, 읍면 밖으로 나가지 않게 한다. */
function placeDots(region: MapRegion, cases: MapCase[]): Map<string, [number, number]> {
  const poly = polygon(region.d);
  const [x0, y0, x1, y1] = region.bbox;
  const interior: [number, number][] = [];
  for (let y = y0; y <= y1; y += 4) {
    for (let x = x0; x <= x1; x += 4) if (wellInside([x, y], poly)) interior.push([x, y]);
  }
  const nearestInterior = (p: [number, number]) =>
    interior.reduce(
      (best, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(best[0] - p[0], best[1] - p[1]) ? q : best),
      interior[0] ?? p,
    );
  const anchors = VILLAGE_ANCHORS[region.name] ?? {};
  const placed = new Map<string, [number, number]>();
  const taken: [number, number][] = [];

  for (const c of cases.toSorted((a, b) => a.id.localeCompare(b.id))) {
    const rand = seeded(c.id);
    const frac = (c.village && anchors[c.village]) || [0.3 + rand() * 0.4, 0.3 + rand() * 0.4];
    const anchor = nearestInterior([x0 + (x1 - x0) * frac[0], y0 + (y1 - y0) * frac[1]]);
    let at: [number, number] | null = null;
    for (let tries = 0; tries < 80 && !at; tries++) {
      const spread = 5 + tries * 0.35 + rand() * 9;
      const angle = rand() * Math.PI * 2;
      const p: [number, number] = [anchor[0] + Math.cos(angle) * spread, anchor[1] + Math.sin(angle) * spread * 0.8];
      const minGap = tries < 50 ? 7 : 5;
      if (wellInside(p, poly) && taken.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) >= minGap)) at = p;
    }
    at ??= anchor;
    taken.push(at);
    placed.set(c.id, at);
  }
  return placed;
}

type View = { k: number; x: number; y: number };

function clamp(view: View): View {
  const k = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.k));
  const minX = MAP_SIZE.width - MAP_SIZE.width * k;
  const minY = MAP_SIZE.height - MAP_SIZE.height * k;
  return { k, x: Math.min(0, Math.max(minX, view.x)), y: Math.min(0, Math.max(minY, view.y)) };
}

/**
 * 관리자 피해 지도 (Figma 152:634). 읍면을 누르면 그 지역 신고를, 점을 누르면 그 신고를 고른다.
 * 휠, 버튼, 드래그로 확대·축소와 이동을 한다. 점은 주소의 리 위치 주변에 찍은 대략적 위치다.
 * 색은 농민 추정값 기준이다: 점은 신고별 피해 비율, 읍면은 추정 피해 면적 합계.
 */
export function JejuDamageMap({
  cases,
  selectedRegion,
  selectedCaseId,
  onSelectRegion,
  onSelectCase,
}: {
  cases: MapCase[];
  selectedRegion: string | null;
  selectedCaseId: string | null;
  onSelectRegion: (region: string) => void;
  onSelectCase: (id: string) => void;
}) {
  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null);

  const regions = useMemo(
    () =>
      MAP_REGIONS.map((region) => {
        const inRegion = cases.filter((c) => c.region === region.name);
        const positions = placeDots(region, inRegion);
        const totalDamage = inRegion.reduce((sum, c) => sum + (c.damageAreaM2 ?? 0), 0);
        return {
          region,
          level: regionDamageLevel(totalDamage),
          totalDamage,
          dots: inRegion.map((c) => ({ ...c, at: positions.get(c.id)!, level: caseDamageLevel(c) })),
        };
      }),
    [cases],
  );

  /** 화면 좌표를 지도 좌표(660x436)로 바꾼다. */
  const toMap = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { mx: MAP_SIZE.width / 2, my: MAP_SIZE.height / 2, scale: 1 };
    const scale = MAP_SIZE.width / rect.width;
    return { mx: (clientX - rect.left) * scale, my: (clientY - rect.top) * scale, scale };
  };

  const zoomAt = (factor: number, mx = MAP_SIZE.width / 2, my = MAP_SIZE.height / 2) =>
    setView((v) => {
      const k = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.k * factor));
      const ratio = k / v.k;
      return clamp({ k, x: mx - (mx - v.x) * ratio, y: my - (my - v.y) * ratio });
    });

  const focusRegion = (region: MapRegion) => {
    const [x0, y0, x1, y1] = region.bbox;
    const k = Math.min(MAX_SCALE, Math.min(MAP_SIZE.width / (x1 - x0), MAP_SIZE.height / (y1 - y0)) * 0.7);
    setView(
      clamp({
        k,
        x: MAP_SIZE.width / 2 - ((x0 + x1) / 2) * k,
        y: MAP_SIZE.height / 2 - ((y0 + y1) / 2) * k,
      }),
    );
  };

  // 페이지가 같이 스크롤되지 않도록 휠은 passive가 아닌 리스너로 받는다.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { mx, my } = toMap(event.clientX, event.clientY);
      zoomAt(event.deltaY < 0 ? 1.2 : 1 / 1.2, mx, my);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  });

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    drag.current = { px: event.clientX, py: event.clientY, x: view.x, y: view.y, moved: false };
  };
  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const { scale } = toMap(event.clientX, event.clientY);
    const dx = (event.clientX - d.px) * scale;
    const dy = (event.clientY - d.py) * scale;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) event.currentTarget.setPointerCapture(event.pointerId);
    d.moved = true;
    setView((v) => clamp({ ...v, x: d.x + dx, y: d.y + dy }));
  };
  const onPointerUp = () => {
    // 드래그가 끝난 직후의 click은 선택으로 보지 않는다.
    setTimeout(() => (drag.current = null), 0);
  };
  const dragged = () => drag.current?.moved === true;

  const dotRadius = Math.max(2.2, 4.6 / Math.sqrt(view.k));

  return (
    <div className="jeju-map">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`}
        className={view.k > 1 ? "jeju-map-canvas grab" : "jeju-map-canvas"}
        role="group"
        aria-label="제주특별자치도 농가 피해 분포 지도. 읍면이나 신고 점을 눌러 선택하고, 휠이나 버튼으로 확대합니다."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <image href="/figma/jeju-base-map.svg" width={MAP_SIZE.width} height={MAP_SIZE.height} />

          {regions.map(({ region, level, dots }) => {
            const style = DAMAGE_STYLE[level];
            const selected = selectedRegion === region.name;
            return (
              <g key={region.name}>
                <path
                  d={region.d}
                  fill={style.fill}
                  fillOpacity={0.88}
                  stroke={selected ? "#256EF4" : style.stroke}
                  strokeWidth={(selected ? 3 : 1.6) / view.k}
                  className="jeju-map-region"
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  aria-label={`${region.name} ${dots.length}건, 피해 ${style.label}`}
                  onClick={() => {
                    if (dragged()) return;
                    onSelectRegion(region.name);
                    focusRegion(region);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectRegion(region.name);
                      focusRegion(region);
                    }
                  }}
                />
                {dots.map((dot) => {
                  const active = dot.id === selectedCaseId;
                  return (
                    <g key={dot.id}>
                      {active && (
                        <circle
                          cx={dot.at[0]}
                          cy={dot.at[1]}
                          r={dotRadius * 2.2}
                          fill="none"
                          stroke="#256EF4"
                          strokeWidth={2 / view.k}
                        />
                      )}
                      <circle
                        cx={dot.at[0]}
                        cy={dot.at[1]}
                        r={dotRadius}
                        fill={active ? "#256EF4" : DAMAGE_STYLE[dot.level].dot}
                        stroke="#fff"
                        strokeWidth={1.2 / view.k}
                        className="jeju-map-dot"
                        role="button"
                        tabIndex={-1}
                        aria-label={dot.label}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (dragged()) return;
                          onSelectRegion(region.name);
                          onSelectCase(dot.id);
                        }}
                      >
                        <title>{dot.label}</title>
                      </circle>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {regions.map(({ region, dots, level }) => {
            const [x0, y0, x1] = region.bbox;
            const text = `${region.name} ${dots.length}건 · ${DAMAGE_STYLE[level].label}`;
            const width = text.length * 9 + 14;
            return (
              <g
                key={`${region.name}-label`}
                transform={`translate(${(x0 + x1) / 2} ${y0 - 6 / view.k}) scale(${1 / view.k})`}
                pointerEvents="none"
              >
                <rect x={-width / 2} y={-20} width={width} height={20} rx={10} fill={DAMAGE_STYLE[level].stroke} />
                <text x={0} y={-6} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
                  {text}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      <div className="jeju-map-zoom" role="group" aria-label="지도 확대·축소">
        <button type="button" onClick={() => zoomAt(1.4)} disabled={view.k >= MAX_SCALE} aria-label="확대">
          +
        </button>
        <button type="button" onClick={() => zoomAt(1 / 1.4)} disabled={view.k <= MIN_SCALE} aria-label="축소">
          -
        </button>
        <button type="button" onClick={() => setView({ k: 1, x: 0, y: 0 })} aria-label="전체 보기">
          전체
        </button>
      </div>
      <p className="jeju-map-hint">
        읍면이나 점을 누르면 신고를 고릅니다. 휠이나 버튼으로 확대하고 끌어서 이동해요. 점은 신고 주소의 리 위치 주변에 찍은 대략적 위치이며 실제 지번 좌표가 아닙니다.
      </p>
    </div>
  );
}

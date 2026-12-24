"use client";

import { useId, useMemo, useState } from "react";

type Point = { x: number; y: number };

function buildSmoothPath(points: Point[]): string {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

    let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 0; i < points.length - 1; i += 1) {
        const p0 = points[i === 0 ? i : i - 1];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;

        d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
}

function buildAreaPath(points: Point[], baselineY: number): string {
    if (points.length === 0) return "";
    const linePath = buildSmoothPath(points);
    const last = points[points.length - 1];
    const first = points[0];
    return `${linePath} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`;
}

export function SegmentedBarRow({
    label,
    value,
    total,
    activeColor,
    displayValue,
}: {
    label: string;
    value: number;
    total: number;
    activeColor: string;
    displayValue?: string;
}) {
    const segments = 24;
    const ratio = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;
    const filledCount = value > 0 ? Math.max(1, Math.round(ratio * segments)) : 0;

    return (
        <div className="flex items-center gap-2.5">
            <span className="w-24 shrink-0 truncate text-[11px] font-medium text-[#262626] dark:text-white/80">
                {label}
            </span>
            <div className="flex flex-1 items-center gap-[3px]" aria-hidden>
                {Array.from({ length: segments }).map((_, i) => (
                    <span
                        key={i}
                        className="h-3.5 flex-1 rounded-[1px] transition-colors"
                        style={{
                            backgroundColor: i < filledCount ? activeColor : "var(--an-tick-off)",
                        }}
                    />
                ))}
            </div>
            <span className="min-w-[2.25rem] shrink-0 text-right text-[11px] font-semibold tabular-nums text-[#1a1a1a] dark:text-white">
                {displayValue ?? value}
            </span>
        </div>
    );
}

export function ConcentricRingCard({
    percent,
    label,
    sublabel,
    outerColor,
    innerColor,
    innerPercent,
}: {
    percent: number;
    label: string;
    sublabel: string;
    outerColor: string;
    innerColor: string;
    innerPercent: number;
}) {
    const rOuter = 34;
    const rInner = 25;
    const cOuter = 2 * Math.PI * rOuter;
    const cInner = 2 * Math.PI * rInner;
    const clampedOuter = Math.min(100, Math.max(0, percent));
    const clampedInner = Math.min(100, Math.max(0, innerPercent));

    return (
        <div className="flex flex-col items-center justify-center rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="relative flex h-24 w-24 items-center justify-center">
                <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                    <circle cx="42" cy="42" r={rOuter} fill="none" stroke="var(--an-ring-outer)" strokeWidth="6" />
                    <circle
                        cx="42"
                        cy="42"
                        r={rOuter}
                        fill="none"
                        stroke={outerColor}
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={cOuter}
                        strokeDashoffset={cOuter - (clampedOuter / 100) * cOuter}
                    />
                    <circle cx="42" cy="42" r={rInner} fill="none" stroke="var(--an-ring-inner)" strokeWidth="5" />
                    <circle
                        cx="42"
                        cy="42"
                        r={rInner}
                        fill="none"
                        stroke={innerColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={cInner}
                        strokeDashoffset={cInner - (clampedInner / 100) * cInner}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-sm font-bold leading-none text-[#1a1a1a] dark:text-white tabular-nums">
                        {clampedOuter}%
                    </span>
                    <span className="mt-0.5 text-[9px] font-medium text-[#616161] dark:text-white/65 leading-tight">
                        {label}
                    </span>
                </div>
            </div>
            <p className="mt-1 text-[10px] font-medium text-[#616161] dark:text-white/60 truncate max-w-full">
                {sublabel}
            </p>
        </div>
    );
}

export type DualWavePoint = {
    key: string;
    label: string;
    primary: number;
    secondary: number;
};

export function DualWaveChartCard({
    title,
    subtitle,
    primaryLabel,
    secondaryLabel,
    primaryColor = "#10b981",
    secondaryColor = "#f43f5e",
    points,
    formatValue,
}: {
    title: string;
    subtitle: string;
    primaryLabel: string;
    secondaryLabel: string;
    primaryColor?: string;
    secondaryColor?: string;
    points: DualWavePoint[];
    formatValue?: (val: number) => string;
}) {
    const uid = useId().replace(/:/g, "");
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);

    const maxVal = Math.max(1, ...points.flatMap((p) => [p.primary, p.secondary]));
    const activePoint = points.find((p) => p.key === hoveredKey) ?? points[points.length - 1];

    const chartW = 520;
    const chartH = 165;
    const padL = 12;
    const padR = 12;
    const padT = 14;
    const padB = 10;
    const plotW = chartW - padL - padR;
    const plotH = chartH - padT - padB;
    const baselineY = padT + plotH;

    const { pPoints, sPoints, pLine, sLine, pArea, sArea } = useMemo(() => {
        const count = points.length;
        const stepX = count > 1 ? plotW / (count - 1) : 0;
        const mapY = (val: number) => baselineY - (val / maxVal) * plotH;

        const aPts: Point[] = points.map((m, idx) => ({
            x: count > 1 ? padL + idx * stepX : padL + plotW / 2,
            y: mapY(m.primary),
        }));
        const bPts: Point[] = points.map((m, idx) => ({
            x: count > 1 ? padL + idx * stepX : padL + plotW / 2,
            y: mapY(m.secondary),
        }));

        return {
            pPoints: aPts,
            sPoints: bPts,
            pLine: buildSmoothPath(aPts),
            sLine: buildSmoothPath(bPts),
            pArea: buildAreaPath(aPts, baselineY),
            sArea: buildAreaPath(bPts, baselineY),
        };
    }, [baselineY, maxVal, plotH, plotW, points]);

    const fmt = formatValue ?? ((n: number) => String(n));
    const yTicks = [fmt(maxVal), fmt(Math.ceil(maxVal / 2)), fmt(0)];

    return (
        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">{title}</p>
                    <p className="text-[11px] text-[#616161] dark:text-white/60">{subtitle}</p>
                </div>
                {activePoint ? (
                    <div className="inline-flex items-center gap-2.5 rounded-[6px] border border-gray-200 bg-white px-2.5 py-1 text-[11px] dark:border-white/15 dark:bg-[#04163b]/80">
                        <span className="font-semibold text-[#1a1a1a] dark:text-white">{activePoint.label}:</span>
                        <span className="font-semibold" style={{ color: primaryColor }}>
                            {primaryLabel} {fmt(activePoint.primary)}
                        </span>
                        <span className="text-gray-300 dark:text-white/25">|</span>
                        <span className="font-semibold" style={{ color: secondaryColor }}>
                            {secondaryLabel} {fmt(activePoint.secondary)}
                        </span>
                    </div>
                ) : null}
            </div>

            <div className="flex items-stretch gap-2">
                <div className="flex flex-col justify-between py-2 text-right text-[10px] font-medium text-[#616161] dark:text-white/55 tabular-nums min-w-[2rem] shrink-0">
                    {yTicks.map((t, idx) => (
                        <span key={`${t}-${idx}`}>{t}</span>
                    ))}
                </div>

                <div className="flex-1 min-w-0">
                    <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-40 w-full overflow-visible">
                        <defs>
                            <linearGradient id={`pArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.55" />
                                <stop offset="100%" stopColor={primaryColor} stopOpacity="0.03" />
                            </linearGradient>
                            <linearGradient id={`sArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.5" />
                                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.03" />
                            </linearGradient>
                        </defs>

                        {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                            const y = padT + frac * plotH;
                            return (
                                <line
                                    key={idx}
                                    x1={padL}
                                    x2={chartW - padR}
                                    y1={y}
                                    y2={y}
                                    stroke="var(--an-grid)"
                                    strokeWidth="1"
                                />
                            );
                        })}
                        {pPoints.map((pt, idx) => (
                            <line
                                key={idx}
                                x1={pt.x}
                                x2={pt.x}
                                y1={padT}
                                y2={baselineY}
                                stroke="var(--an-grid-v)"
                                strokeWidth="1"
                            />
                        ))}

                        {pArea ? <path d={pArea} fill={`url(#pArea-${uid})`} /> : null}
                        {sArea ? <path d={sArea} fill={`url(#sArea-${uid})`} /> : null}
                        {pLine ? (
                            <path d={pLine} fill="none" stroke={primaryColor} strokeWidth="2.5" strokeLinecap="round" />
                        ) : null}
                        {sLine ? (
                            <path d={sLine} fill="none" stroke={secondaryColor} strokeWidth="2.5" strokeLinecap="round" />
                        ) : null}

                        {points.map((m, idx) => {
                            const aPt = pPoints[idx];
                            const bPt = sPoints[idx];
                            const isActive = activePoint?.key === m.key;
                            return (
                                <g
                                    key={m.key}
                                    className="cursor-pointer"
                                    onMouseEnter={() => setHoveredKey(m.key)}
                                    onClick={() => setHoveredKey(m.key)}
                                >
                                    <rect x={aPt.x - 24} y={padT} width="48" height={plotH} fill="transparent" />
                                    <circle
                                        cx={aPt.x}
                                        cy={aPt.y}
                                        r={isActive ? 4.5 : 3}
                                        fill={primaryColor}
                                        stroke="var(--an-point-stroke)"
                                        strokeWidth="1.5"
                                    />
                                    <circle
                                        cx={bPt.x}
                                        cy={bPt.y}
                                        r={isActive ? 4.5 : 3}
                                        fill={secondaryColor}
                                        stroke="var(--an-point-stroke)"
                                        strokeWidth="1.5"
                                    />
                                </g>
                            );
                        })}
                    </svg>

                    <div
                        className="mt-1 grid text-center text-[11px] font-medium text-[#616161] dark:text-white/65"
                        style={{ gridTemplateColumns: `repeat(${Math.max(1, points.length)}, minmax(0, 1fr))` }}
                    >
                        {points.map((m) => (
                            <button
                                key={m.key}
                                type="button"
                                onClick={() => setHoveredKey(m.key)}
                                className={`cursor-pointer transition-colors ${
                                    activePoint?.key === m.key
                                        ? "font-semibold text-[#0078D4] dark:text-[#38bdf8]"
                                        : "hover:text-[#1a1a1a] dark:hover:text-white"
                                }`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

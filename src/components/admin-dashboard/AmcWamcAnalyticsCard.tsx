"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { ArrowUpRight, BarChart3, Users } from "lucide-react";
import type { AdminDashboardAmcAnalytics } from "@/lib/adminDashboard";

type Props = {
    analytics: AdminDashboardAmcAnalytics;
    embedded?: boolean;
};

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

function SegmentedBarRow({
    label,
    value,
    total,
    activeColor,
}: {
    label: string;
    value: number;
    total: number;
    activeColor: string;
}) {
    const segments = 24;
    const ratio = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;
    const filledCount = value > 0 ? Math.max(1, Math.round(ratio * segments)) : 0;

    return (
        <div className="flex items-center gap-2.5">
            <span className="w-24 shrink-0 truncate text-[11px] font-medium text-[#262626] dark:text-white/80">{label}</span>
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
            <span className="w-8 shrink-0 text-right text-[11px] font-semibold tabular-nums text-[#1a1a1a] dark:text-white">
                {value}
            </span>
        </div>
    );
}

function ConcentricRingCard({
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
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="relative flex h-24 w-24 items-center justify-center">
                <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                    {/* Outer Track */}
                    <circle
                        cx="42"
                        cy="42"
                        r={rOuter}
                        fill="none"
                        stroke="var(--an-ring-outer)"
                        strokeWidth="6"
                    />
                    {/* Outer Progress */}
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
                    {/* Inner Track */}
                    <circle
                        cx="42"
                        cy="42"
                        r={rInner}
                        fill="none"
                        stroke="var(--an-ring-inner)"
                        strokeWidth="5"
                    />
                    {/* Inner Progress */}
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
                    <span className="text-sm font-bold leading-none text-[#1a1a1a] dark:text-white tabular-nums">{clampedOuter}%</span>
                    <span className="mt-0.5 text-[9px] font-medium text-[#616161] dark:text-white/65 leading-tight">{label}</span>
                </div>
            </div>
            <p className="mt-1 text-[10px] font-medium text-[#616161] dark:text-white/60 truncate max-w-full">{sublabel}</p>
        </div>
    );
}

export default function AmcWamcAnalyticsCard({ analytics, embedded = false }: Props) {
    const uid = useId().replace(/:/g, "");
    const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

    const maxMonthlyValue = Math.max(
        1,
        ...analytics.monthlyTrend.flatMap((m) => [m.amcCount, m.wamcCount]),
    );

    const totalRecords = analytics.amcRecordsTotal + analytics.wamcRecordsTotal;
    const totalAssets = analytics.amcAssetsTotal + analytics.wamcAssetsTotal;

    const amcShare = totalRecords > 0 ? Math.round((analytics.amcRecordsTotal / totalRecords) * 100) : 0;
    const wamcShare = totalRecords > 0 ? 100 - amcShare : 0;
    const activeAmcPct =
        analytics.amcAssetsTotal > 0
            ? Math.round((analytics.amcAssetsActive / analytics.amcAssetsTotal) * 100)
            : 0;
    const amcAssetPct =
        totalAssets > 0 ? Math.round((analytics.amcAssetsTotal / totalAssets) * 100) : 0;

    const activePoint =
        analytics.monthlyTrend.find((m) => m.monthKey === hoveredMonth) ??
        analytics.monthlyTrend[analytics.monthlyTrend.length - 1];

    // SVG dimensions for smooth area chart
    const chartW = 520;
    const chartH = 165;
    const padL = 12;
    const padR = 12;
    const padT = 14;
    const padB = 10;
    const plotW = chartW - padL - padR;
    const plotH = chartH - padT - padB;
    const baselineY = padT + plotH;

    const { amcPoints, wamcPoints, amcLine, wamcLine, amcArea, wamcArea } = useMemo(() => {
        const count = analytics.monthlyTrend.length;
        const stepX = count > 1 ? plotW / (count - 1) : 0;
        const mapY = (val: number) => baselineY - (val / maxMonthlyValue) * plotH;

        const aPts: Point[] = analytics.monthlyTrend.map((m, idx) => ({
            x: count > 1 ? padL + idx * stepX : padL + plotW / 2,
            y: mapY(m.amcCount),
        }));
        const wPts: Point[] = analytics.monthlyTrend.map((m, idx) => ({
            x: count > 1 ? padL + idx * stepX : padL + plotW / 2,
            y: mapY(m.wamcCount),
        }));

        return {
            amcPoints: aPts,
            wamcPoints: wPts,
            amcLine: buildSmoothPath(aPts),
            wamcLine: buildSmoothPath(wPts),
            amcArea: buildAreaPath(aPts, baselineY),
            wamcArea: buildAreaPath(wPts, baselineY),
        };
    }, [analytics.monthlyTrend, baselineY, maxMonthlyValue, plotH, plotW]);

    const yTicks = [maxMonthlyValue, Math.ceil(maxMonthlyValue / 2), 0];

    const innerContent = (
        <>
            {!embedded ? (
                <>
                    <div className="pointer-events-none absolute inset-0 hidden dark:block bg-[radial-gradient(circle_at_85%_10%,rgba(0,120,212,0.28),transparent_55%)]" />
                    <div className="pointer-events-none absolute inset-0 hidden dark:block bg-[radial-gradient(circle_at_10%_90%,rgba(16,232,156,0.10),transparent_50%)]" />

                    {/* Header */}
                    <div className="relative z-10 flex flex-col gap-3 border-b border-gray-200/80 dark:border-white/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#0078D4]/10 border border-[#0078D4]/20 text-[#0078D4] dark:bg-[#0078D4]/25 dark:border-[#38bdf8]/30 dark:text-[#38bdf8]">
                                <BarChart3 className="h-4 w-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] dark:text-[#38bdf8]">
                                    Service &amp; Asset Analytics
                                </span>
                                <h2 className="text-base sm:text-lg font-light text-[#1a1a1a] dark:text-white tracking-tight">
                                    AMC &amp; WAMC Performance
                                </h2>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-3 text-xs font-medium text-[#262626] dark:text-white/85">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-full bg-[#10e89c]" />
                                    AMC ({analytics.amcRecordsTotal})
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-full bg-[#f43f5e]" />
                                    WAMC ({analytics.wamcRecordsTotal})
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <Link
                                    href="/admin-dashboard/amc-report"
                                    className="inline-flex items-center gap-1 rounded-[8px] border border-gray-200/80 bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#262626] hover:bg-gray-200/70 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 transition-colors"
                                >
                                    AMC Report
                                    <ArrowUpRight className="h-3 w-3" aria-hidden />
                                </Link>
                                <Link
                                    href="/admin-dashboard/without-amc-work"
                                    className="inline-flex items-center gap-1 rounded-[8px] border border-gray-200/80 bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#262626] hover:bg-gray-200/70 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 transition-colors"
                                >
                                    WAMC
                                    <ArrowUpRight className="h-3 w-3" aria-hidden />
                                </Link>
                            </div>
                        </div>
                    </div>
                </>
            ) : null}

            {/* Body Grid */}
            <div className="relative z-10 grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
                {/* Left Column: Smooth Wave Area Chart + Monthly Tracked Bars */}
                <div className="space-y-4 lg:col-span-7">
                    {/* 1. Smooth Dual-Series Wave Area Chart */}
                    <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 dark:border-white/10 dark:bg-white/[0.03]">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">6-Month Service Wave</p>
                                <p className="text-[11px] text-[#616161] dark:text-white/60">
                                    AMC vs Without AMC (WAMC) monthly service activity
                                </p>
                            </div>
                            {activePoint ? (
                                <div className="inline-flex items-center gap-2.5 rounded-[8px] border border-gray-200/80 bg-white px-2.5 py-1 text-[11px] dark:border-white/15 dark:bg-[#04163b]/80">
                                    <span className="font-semibold text-[#1a1a1a] dark:text-white">{activePoint.label}:</span>
                                    <span className="font-semibold text-[#059669] dark:text-[#10e89c]">AMC {activePoint.amcCount}</span>
                                    <span className="text-gray-300 dark:text-white/25">|</span>
                                    <span className="font-semibold text-[#f43f5e]">WAMC {activePoint.wamcCount}</span>
                                </div>
                            ) : null}
                        </div>

                        <div className="flex items-stretch gap-2">
                            {/* Y-axis ticks */}
                            <div className="flex flex-col justify-between py-2 text-right text-[10px] font-medium text-[#616161] dark:text-white/55 tabular-nums w-6 shrink-0">
                                {yTicks.map((t, idx) => (
                                    <span key={`${t}-${idx}`}>{t}</span>
                                ))}
                            </div>

                            <div className="flex-1 min-w-0">
                                <svg
                                    viewBox={`0 0 ${chartW} ${chartH}`}
                                    className="h-40 w-full overflow-visible"
                                    role="img"
                                    aria-label="AMC and WAMC 6 month wave chart"
                                >
                                    <defs>
                                        <linearGradient id={`amcArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#10e89c" stopOpacity="0.65" />
                                            <stop offset="100%" stopColor="#10e89c" stopOpacity="0.03" />
                                        </linearGradient>
                                        <linearGradient id={`wamcArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.6" />
                                            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.03" />
                                        </linearGradient>
                                    </defs>

                                    {/* Gridlines */}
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
                                    {amcPoints.map((pt, idx) => (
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

                                    {/* Smooth Gradient Areas */}
                                    {amcArea ? <path d={amcArea} fill={`url(#amcArea-${uid})`} /> : null}
                                    {wamcArea ? <path d={wamcArea} fill={`url(#wamcArea-${uid})`} /> : null}

                                    {/* Smooth Lines */}
                                    {amcLine ? (
                                        <path
                                            d={amcLine}
                                            fill="none"
                                            stroke="#10e89c"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                        />
                                    ) : null}
                                    {wamcLine ? (
                                        <path
                                            d={wamcLine}
                                            fill="none"
                                            stroke="#f43f5e"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                        />
                                    ) : null}

                                    {/* Interactive Points */}
                                    {analytics.monthlyTrend.map((m, idx) => {
                                        const aPt = amcPoints[idx];
                                        const wPt = wamcPoints[idx];
                                        const isActive = activePoint?.monthKey === m.monthKey;
                                        return (
                                            <g
                                                key={m.monthKey}
                                                className="cursor-pointer"
                                                onMouseEnter={() => setHoveredMonth(m.monthKey)}
                                                onClick={() => setHoveredMonth(m.monthKey)}
                                            >
                                                <rect
                                                    x={aPt.x - 24}
                                                    y={padT}
                                                    width="48"
                                                    height={plotH}
                                                    fill="transparent"
                                                />
                                                <circle
                                                    cx={aPt.x}
                                                    cy={aPt.y}
                                                    r={isActive ? 4.5 : 3}
                                                    fill="#10e89c"
                                                    stroke="var(--an-point-stroke)"
                                                    strokeWidth="1.5"
                                                />
                                                <circle
                                                    cx={wPt.x}
                                                    cy={wPt.y}
                                                    r={isActive ? 4.5 : 3}
                                                    fill="#f43f5e"
                                                    stroke="var(--an-point-stroke)"
                                                    strokeWidth="1.5"
                                                />
                                            </g>
                                        );
                                    })}
                                </svg>

                                {/* X-axis labels */}
                                <div className="mt-1 grid grid-cols-6 text-center text-[11px] font-medium text-[#616161] dark:text-white/65">
                                    {analytics.monthlyTrend.map((m) => (
                                        <button
                                            key={m.monthKey}
                                            type="button"
                                            onClick={() => setHoveredMonth(m.monthKey)}
                                            className={`cursor-pointer transition-colors ${
                                                activePoint?.monthKey === m.monthKey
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

                    {/* 2. Monthly Column Bars with Full-Height Tracks */}
                    <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 dark:border-white/10 dark:bg-white/[0.03]">
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Monthly Volume Comparison</p>
                            <span className="text-[11px] text-[#616161] dark:text-white/60 tabular-nums">{totalRecords} total logs</span>
                        </div>

                        <div className="grid grid-cols-6 gap-2 sm:gap-3">
                            {analytics.monthlyTrend.map((point) => {
                                const amcPct = Math.max(
                                    point.amcCount > 0 ? 8 : 3,
                                    Math.round((point.amcCount / maxMonthlyValue) * 100),
                                );
                                const wamcPct = Math.max(
                                    point.wamcCount > 0 ? 8 : 3,
                                    Math.round((point.wamcCount / maxMonthlyValue) * 100),
                                );
                                return (
                                    <button
                                        key={point.monthKey}
                                        type="button"
                                        onMouseEnter={() => setHoveredMonth(point.monthKey)}
                                        onClick={() => setHoveredMonth(point.monthKey)}
                                        className="flex flex-col items-center gap-1.5 cursor-pointer group"
                                    >
                                        <div className="flex h-24 w-full items-end justify-center gap-1.5">
                                            <div className="flex h-full w-3 sm:w-3.5 items-end rounded-t-[3px] bg-gray-200/75 dark:bg-white/[0.07] overflow-hidden">
                                                <div
                                                    className="w-full rounded-t-[3px] bg-[#10e89c] transition-all duration-500 group-hover:brightness-110"
                                                    style={{ height: `${amcPct}%` }}
                                                />
                                            </div>
                                            <div className="flex h-full w-3 sm:w-3.5 items-end rounded-t-[3px] bg-gray-200/75 dark:bg-white/[0.07] overflow-hidden">
                                                <div
                                                    className="w-full rounded-t-[3px] bg-[#f43f5e] transition-all duration-500 group-hover:brightness-110"
                                                    style={{ height: `${wamcPct}%` }}
                                                />
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-medium text-[#616161] dark:text-white/65">{point.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right Column: Segmented Tick Bars + 2x2 Concentric Donut Gauges */}
                <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                    {/* 3. Segmented Vertical-Tick Gauges */}
                    <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                        <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Volume &amp; Asset Distribution</p>
                            <span className="text-[10px] uppercase tracking-wider text-[#0078D4] dark:text-[#38bdf8]">Live</span>
                        </div>
                        <SegmentedBarRow
                            label="AMC Logs"
                            value={analytics.amcRecordsTotal}
                            total={Math.max(1, totalRecords)}
                            activeColor="#10e89c"
                        />
                        <SegmentedBarRow
                            label="WAMC Logs"
                            value={analytics.wamcRecordsTotal}
                            total={Math.max(1, totalRecords)}
                            activeColor="#f43f5e"
                        />
                        <SegmentedBarRow
                            label="AMC Assets"
                            value={analytics.amcAssetsTotal}
                            total={Math.max(1, totalAssets)}
                            activeColor="#38bdf8"
                        />
                        <SegmentedBarRow
                            label="WAMC Assets"
                            value={analytics.wamcAssetsTotal}
                            total={Math.max(1, totalAssets)}
                            activeColor="#f59e0b"
                        />
                    </div>

                    {/* 4. 2x2 Concentric Dual-Ring Donut Gauges */}
                    <div className="grid grid-cols-2 gap-2.5">
                        <ConcentricRingCard
                            percent={amcShare}
                            innerPercent={activeAmcPct}
                            label="AMC Share"
                            sublabel={`${analytics.amcRecordsTotal} service logs`}
                            outerColor="#10e89c"
                            innerColor="#f43f5e"
                        />
                        <ConcentricRingCard
                            percent={wamcShare}
                            innerPercent={100 - amcAssetPct}
                            label="WAMC Share"
                            sublabel={`${analytics.wamcRecordsTotal} service logs`}
                            outerColor="#10e89c"
                            innerColor="#f43f5e"
                        />
                        <ConcentricRingCard
                            percent={activeAmcPct}
                            innerPercent={amcAssetPct}
                            label="Active AMC"
                            sublabel={`${analytics.amcAssetsActive}/${analytics.amcAssetsTotal} assets`}
                            outerColor="#10e89c"
                            innerColor="#f43f5e"
                        />
                        <ConcentricRingCard
                            percent={amcAssetPct}
                            innerPercent={Math.min(100, analytics.amcCompaniesTotal * 10)}
                            label="AMC Mix"
                            sublabel={`${analytics.amcCompaniesTotal} client companies`}
                            outerColor="#10e89c"
                            innerColor="#f43f5e"
                        />
                    </div>
                </div>

                {/* Engineer-wise AMC & WAMC Analytics */}
                <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 lg:col-span-12 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[#0078D4]/10 border border-[#0078D4]/20 text-[#0078D4] dark:bg-[#0078D4]/25 dark:border-[#38bdf8]/30 dark:text-[#38bdf8]">
                                <Users className="h-3.5 w-3.5" aria-hidden />
                            </span>
                            <div>
                                <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Engineer-Wise AMC &amp; WAMC Analytics</p>
                                <p className="text-[11px] text-[#616161] dark:text-white/60">
                                    Service log breakdown per field engineer
                                </p>
                            </div>
                        </div>
                        <span className="text-[11px] font-medium text-[#616161] dark:text-white/65 tabular-nums">
                            {analytics.engineerBreakdown.length} active engineers
                        </span>
                    </div>

                    {analytics.engineerBreakdown.length === 0 ? (
                        <p className="py-5 text-center text-xs text-[#616161] dark:text-white/60">
                            No engineer service logs recorded yet.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                            {analytics.engineerBreakdown.map((eng) => {
                                const maxEngTotal = Math.max(
                                    1,
                                    ...analytics.engineerBreakdown.map((item) => item.totalCount),
                                );
                                const amcW = Math.round((eng.amcCount / maxEngTotal) * 100);
                                const wamcW = Math.round((eng.wamcCount / maxEngTotal) * 100);
                                const initials = eng.name
                                    .split(/\s+/)
                                    .filter(Boolean)
                                    .slice(0, 2)
                                    .map((p) => p[0]?.toUpperCase() ?? "")
                                    .join("") || "EN";

                                return (
                                    <div
                                        key={eng.employeeId}
                                        className="rounded-[10px] border border-gray-200/80 bg-white px-3 py-2.5 space-y-2 dark:border-white/10 dark:bg-[#04163b]/60"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0078D4]/10 border border-[#0078D4]/20 text-[10px] font-bold text-[#0078D4] dark:bg-[#0078D4]/25 dark:border-[#38bdf8]/30 dark:text-[#38bdf8]">
                                                    {eng.profilePhotoUrl ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            src={eng.profilePhotoUrl}
                                                            alt={eng.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        initials
                                                    )}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="truncate text-xs font-semibold text-[#1a1a1a] dark:text-white">
                                                        {eng.name}
                                                    </p>
                                                    <p className="text-[10px] text-[#616161] dark:text-white/55 font-mono truncate">
                                                        {eng.employeeId}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold tabular-nums">
                                                <span className="rounded-full bg-[#10e89c]/15 border border-[#10e89c]/40 px-2 py-0.5 text-[#059669] dark:border-[#10e89c]/30 dark:text-[#10e89c]">
                                                    AMC {eng.amcCount}
                                                </span>
                                                <span className="rounded-full bg-[#f43f5e]/15 border border-[#f43f5e]/30 px-2 py-0.5 text-[#f43f5e]">
                                                    WAMC {eng.wamcCount}
                                                </span>
                                                <span className="text-[#262626] dark:text-white/85 pl-0.5">{eng.totalCount}</span>
                                            </div>
                                        </div>

                                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-gray-200/80 dark:bg-white/[0.08]">
                                            {amcW > 0 ? (
                                                <div
                                                    className="h-full bg-[#10e89c] transition-all duration-500"
                                                    style={{ width: `${amcW}%` }}
                                                    title={`AMC: ${eng.amcCount}`}
                                                />
                                            ) : null}
                                            {wamcW > 0 ? (
                                                <div
                                                    className="h-full bg-[#f43f5e] transition-all duration-500"
                                                    style={{ width: `${wamcW}%` }}
                                                    title={`WAMC: ${eng.wamcCount}`}
                                                />
                                            ) : null}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );

    if (embedded) return innerContent;

    return (
        <section className="relative overflow-hidden rounded-[14px] border border-gray-200/80 bg-white text-[#1a1a1a] shadow-xs dark:border-white/10 dark:bg-[#04163b] dark:text-white dark:shadow-sm">
            {innerContent}
        </section>
    );
}

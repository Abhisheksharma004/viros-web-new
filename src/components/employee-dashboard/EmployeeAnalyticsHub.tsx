"use client";

import Link from "next/link";
import { useState } from "react";
import {
    ArrowUpRight,
    BarChart3,
    Calendar,
    CalendarCheck2,
    CalendarOff,
    CheckSquare,
    Loader2,
    RotateCcw,
    Wallet,
    Wrench,
} from "lucide-react";
import type { EmployeePersonalAnalytics } from "@/lib/employeeDashboard";
import {
    ConcentricRingCard,
    DualWaveChartCard,
    SegmentedBarRow,
} from "@/components/admin-dashboard/DarkAnalyticsPrimitives";

type TabId = "attendance" | "work" | "tasks" | "expenses" | "leave";

const TABS: Array<{ id: TabId; label: string; icon: typeof CalendarCheck2; href: string; cta: string }> = [
    { id: "attendance", label: "Attendance", icon: CalendarCheck2, href: "/employee-dashboard/attendance", cta: "Attendance" },
    { id: "work", label: "Work & AMC", icon: Wrench, href: "/employee-dashboard/amc-work", cta: "AMC Work" },
    { id: "tasks", label: "My Tasks", icon: CheckSquare, href: "/employee-dashboard/tasks", cta: "My Tasks" },
    { id: "expenses", label: "Expenses", icon: Wallet, href: "/employee-dashboard/add-expense", cta: "Expenses" },
    { id: "leave", label: "Leave", icon: CalendarOff, href: "/employee-dashboard/leave", cta: "Leave Balance" },
];

type PresetKey = "all" | "today" | "7d" | "30d" | "6m" | "1y" | "custom";

function toIsoLocal(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getPresetRange(preset: Exclude<PresetKey, "custom">): { from: string; to: string } {
    if (preset === "all") return { from: "", to: "" };
    const now = new Date();
    const to = toIsoLocal(now);
    if (preset === "today") return { from: to, to };
    if (preset === "7d") {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
        return { from: toIsoLocal(d), to };
    }
    if (preset === "30d") {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
        return { from: toIsoLocal(d), to };
    }
    if (preset === "6m") {
        const d = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        return { from: toIsoLocal(d), to };
    }
    const d = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    return { from: toIsoLocal(d), to };
}

function formatCompactInr(n: number): string {
    if (n >= 100_000) return `₹${(n / 100_000).toFixed(1)}L`;
    if (n >= 1_000) return `₹${(n / 1_000).toFixed(1)}K`;
    return `₹${n}`;
}

function pct(part: number, whole: number): number {
    if (whole <= 0) return 0;
    return Math.round((part / whole) * 100);
}

export default function EmployeeAnalyticsHub({
    analytics,
    appliedDateRange,
    loading = false,
    onDateFilterChange,
}: {
    analytics: EmployeePersonalAnalytics;
    appliedDateRange?: { from: string | null; to: string | null };
    loading?: boolean;
    onDateFilterChange?: (from: string, to: string) => void;
}) {
    const [activeTab, setActiveTab] = useState<TabId>("attendance");
    const [activePreset, setActivePreset] = useState<PresetKey>("all");
    const [fromInput, setFromInput] = useState<string>(appliedDateRange?.from ?? "");
    const [toInput, setToInput] = useState<string>(appliedDateRange?.to ?? "");
    const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0];

    const handlePresetClick = (preset: Exclude<PresetKey, "custom">) => {
        const range = getPresetRange(preset);
        setActivePreset(preset);
        setFromInput(range.from);
        setToInput(range.to);
        onDateFilterChange?.(range.from, range.to);
    };

    const handleApplyCustom = (e: React.FormEvent) => {
        e.preventDefault();
        setActivePreset(fromInput || toInput ? "custom" : "all");
        onDateFilterChange?.(fromInput, toInput);
    };

    const handleReset = () => {
        setActivePreset("all");
        setFromInput("");
        setToInput("");
        onDateFilterChange?.("", "");
    };

    const att = analytics.attendance;
    const wrk = analytics.workAndAmc;
    const tsk = analytics.tasks;
    const exp = analytics.expenses;
    const lv = analytics.leave;

    const attTotal = Math.max(1, att.presentDays + att.lateDays + att.leaveDays + att.absentDays);
    const totalServiceLogs = Math.max(1, wrk.amcTotal + wrk.wamcTotal);
    const totalExpCount = Math.max(1, exp.approvedCount + exp.pendingCount + exp.rejectedCount);
    const totalLeaveReqs = Math.max(1, lv.approvedRequests + lv.pendingRequests + lv.rejectedRequests);

    return (
        <section className="relative overflow-hidden rounded-[10px] border border-gray-200/80 bg-white text-[#1a1a1a] shadow-xs dark:border-white/10 dark:bg-[#04163b] dark:text-white dark:shadow-sm">
            <div className="pointer-events-none absolute inset-0 hidden dark:block bg-[radial-gradient(circle_at_85%_10%,rgba(0,120,212,0.28),transparent_55%)]" />
            <div className="pointer-events-none absolute inset-0 hidden dark:block bg-[radial-gradient(circle_at_10%_90%,rgba(16,232,156,0.10),transparent_50%)]" />

            {/* Header + Date Filter + Tabs */}
            <div className="relative z-10 border-b border-gray-200/80 dark:border-white/10 px-3 pt-3 pb-2.5 sm:px-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 border border-[#0078D4]/20 text-[#0078D4] dark:bg-[#0078D4]/25 dark:border-[#38bdf8]/30 dark:text-[#38bdf8]">
                            <BarChart3 className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                            <span className="block truncate text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] dark:text-[#38bdf8]">
                                My Performance Analytics
                            </span>
                            <h2 className="truncate text-sm sm:text-base font-semibold text-[#1a1a1a] dark:text-white tracking-tight">
                                {currentTab.label} Insights
                            </h2>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                        {loading ? (
                            <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#0078D4]/25 bg-[#0078D4]/10 px-2 py-1 text-[11px] font-medium text-[#0078D4] dark:border-[#38bdf8]/30 dark:bg-[#0078D4]/20 dark:text-[#38bdf8]">
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                                <span className="hidden sm:inline">Updating…</span>
                            </span>
                        ) : null}
                        <Link
                            href={currentTab.href}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-gray-200/80 bg-[#F5F5F7] px-2.5 py-1.5 text-[11px] font-medium text-[#262626] hover:bg-gray-200/70 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 transition-colors"
                        >
                            <span>{currentTab.cta}</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden />
                        </Link>
                    </div>
                </div>

                {/* Date Filter Toolbar — Mobile-app compact grid */}
                <form
                    onSubmit={handleApplyCustom}
                    className="flex flex-col gap-2 rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-2.5 dark:border-white/10 dark:bg-white/[0.04] lg:flex-row lg:items-center lg:justify-between"
                >
                    <div className="grid grid-cols-6 gap-1 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
                        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[#616161] dark:text-white/65 mr-0.5">
                            <Calendar className="h-3.5 w-3.5 text-[#0078D4] dark:text-[#38bdf8]" aria-hidden />
                            Period:
                        </span>
                        {(
                            [
                                { id: "all", label: "All" },
                                { id: "today", label: "Today" },
                                { id: "7d", label: "7D" },
                                { id: "30d", label: "30D" },
                                { id: "6m", label: "6M" },
                                { id: "1y", label: "1Y" },
                            ] as const
                        ).map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                disabled={loading}
                                onClick={() => handlePresetClick(p.id)}
                                className={`rounded-[5px] px-1.5 sm:px-2.5 py-1.5 sm:py-1 text-center text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                    activePreset === p.id
                                        ? "bg-[#10e89c] !text-slate-950 font-semibold"
                                        : "border border-gray-200/80 bg-white text-[#262626] hover:bg-gray-100 dark:border-transparent dark:bg-white/[0.07] dark:text-white/80 dark:hover:bg-white/15 dark:hover:text-white"
                                }`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
                        <label className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-1 text-[10px] sm:text-[11px] text-[#616161] dark:text-white/70">
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-[#0078D4] dark:text-[#38bdf8] sm:hidden" aria-hidden />
                                From
                            </span>
                            <input
                                type="date"
                                value={fromInput}
                                onChange={(e) => {
                                    setFromInput(e.target.value);
                                    setActivePreset("custom");
                                }}
                                className="h-8 sm:h-7 w-full sm:w-auto rounded-[5px] border border-gray-200 bg-white px-2 text-[11px] text-[#1a1a1a] outline-none focus:border-[#0078D4] dark:border-white/15 dark:bg-[#0b1324] dark:!text-white dark:focus:border-[#38bdf8] dark:[color-scheme:dark] dark:[&::-webkit-datetime-edit]:text-white dark:[&::-webkit-calendar-picker-indicator]:invert"
                            />
                        </label>
                        <label className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-1 text-[10px] sm:text-[11px] text-[#616161] dark:text-white/70">
                            <span>To</span>
                            <input
                                type="date"
                                value={toInput}
                                onChange={(e) => {
                                    setToInput(e.target.value);
                                    setActivePreset("custom");
                                }}
                                className="h-8 sm:h-7 w-full sm:w-auto rounded-[5px] border border-gray-200 bg-white px-2 text-[11px] text-[#1a1a1a] outline-none focus:border-[#0078D4] dark:border-white/15 dark:bg-[#0b1324] dark:!text-white dark:focus:border-[#38bdf8] dark:[color-scheme:dark] dark:[&::-webkit-datetime-edit]:text-white dark:[&::-webkit-calendar-picker-indicator]:invert"
                            />
                        </label>
                        <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                            <button
                                type="submit"
                                disabled={loading || (!fromInput && !toInput)}
                                className="flex-1 sm:flex-initial h-8 sm:h-7 rounded-[5px] bg-[#0078D4] hover:bg-[#106ebe] px-3 text-[11px] font-semibold text-white transition-colors disabled:opacity-40 cursor-pointer"
                            >
                                Apply
                            </button>
                            {fromInput || toInput ? (
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={handleReset}
                                    className="inline-flex h-8 sm:h-7 items-center justify-center gap-1 rounded-[5px] border border-gray-200/80 bg-white hover:bg-gray-100 px-2.5 text-[11px] text-[#262626] dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/85 transition-colors cursor-pointer"
                                    title="Reset date filter"
                                >
                                    <RotateCcw className="h-3 w-3" aria-hidden />
                                    <span>Reset</span>
                                </button>
                            ) : null}
                        </div>
                    </div>
                </form>

                {/* Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = tab.id === activeTab;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[11px] sm:text-xs font-medium transition-all cursor-pointer ${
                                    active
                                        ? "bg-[#0078D4] text-white shadow-xs"
                                        : "bg-[#F5F5F7] text-[#262626] hover:bg-gray-200/70 dark:bg-white/[0.06] dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Tab 1: My Attendance */}
            {activeTab === "attendance" ? (
                <div className="relative z-10 grid grid-cols-1 gap-3.5 p-3.5 sm:p-4 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                        <DualWaveChartCard
                            title="7-Day Punctuality Wave"
                            subtitle="Your On-Time vs Late check-ins"
                            primaryLabel="On Time"
                            secondaryLabel="Late"
                            points={att.trend7Days.map((d) => ({
                                key: d.dateKey,
                                label: d.label,
                                primary: d.onTime,
                                secondary: d.late,
                            }))}
                        />
                    </div>

                    <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
                        <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 space-y-2 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Attendance Breakdown</p>
                            <SegmentedBarRow label="Present" value={att.presentDays} total={attTotal} activeColor="#10e89c" />
                            <SegmentedBarRow label="Late" value={att.lateDays} total={attTotal} activeColor="#f59e0b" />
                            <SegmentedBarRow label="Leave" value={att.leaveDays} total={attTotal} activeColor="#38bdf8" />
                            <SegmentedBarRow label="Absent" value={att.absentDays} total={attTotal} activeColor="#f43f5e" />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <ConcentricRingCard
                                percent={att.attendanceRate}
                                innerPercent={pct(att.presentDays, attTotal)}
                                label="Attendance"
                                sublabel={`${att.presentDays + att.lateDays} days present`}
                                outerColor="#10e89c"
                                innerColor="#38bdf8"
                            />
                            <ConcentricRingCard
                                percent={Math.min(100, Math.round((att.avgWorkingHours / 9) * 100))}
                                innerPercent={pct(att.lateDays, Math.max(1, att.presentDays + att.lateDays))}
                                label="Avg Hours"
                                sublabel={`${att.avgWorkingHours}h / day avg`}
                                outerColor="#38bdf8"
                                innerColor="#f43f5e"
                            />
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 2: My Work & AMC/WAMC */}
            {activeTab === "work" ? (
                <div className="relative z-10 grid grid-cols-1 gap-3.5 p-3.5 sm:p-4 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                        <DualWaveChartCard
                            title="My AMC vs WAMC Service Wave"
                            subtitle="Monthly service visits & field logs"
                            primaryLabel="AMC"
                            secondaryLabel="WAMC"
                            points={wrk.monthlyTrend.map((m) => ({
                                key: m.monthKey,
                                label: m.label,
                                primary: m.amcCount,
                                secondary: m.wamcCount,
                            }))}
                        />
                    </div>

                    <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
                        <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 space-y-2 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Work Volume</p>
                            <SegmentedBarRow label="AMC Logs" value={wrk.amcTotal} total={totalServiceLogs} activeColor="#10e89c" />
                            <SegmentedBarRow label="WAMC Logs" value={wrk.wamcTotal} total={totalServiceLogs} activeColor="#f43f5e" />
                            <SegmentedBarRow
                                label="My Work"
                                value={wrk.myWorkTotal}
                                total={Math.max(1, wrk.myWorkTotal)}
                                activeColor="#38bdf8"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <ConcentricRingCard
                                percent={pct(wrk.amcTotal, totalServiceLogs)}
                                innerPercent={pct(wrk.wamcTotal, totalServiceLogs)}
                                label="AMC Share"
                                sublabel={`${wrk.amcTotal} AMC · ${wrk.wamcTotal} WAMC`}
                                outerColor="#10e89c"
                                innerColor="#f43f5e"
                            />
                            <ConcentricRingCard
                                percent={pct(wrk.myWorkCompleted, Math.max(1, wrk.myWorkTotal))}
                                innerPercent={wrk.myWorkTotal > 0 ? 100 : 0}
                                label="My Work"
                                sublabel={`${wrk.myWorkCompleted}/${wrk.myWorkTotal} done`}
                                outerColor="#38bdf8"
                                innerColor="#10e89c"
                            />
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 3: My Tasks */}
            {activeTab === "tasks" ? (
                <div className="relative z-10 grid grid-cols-1 gap-3.5 p-3.5 sm:p-4 lg:grid-cols-12">
                    <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 lg:col-span-7 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">My Task Status Pipeline</p>
                            <span className="text-[11px] text-[#0078D4] dark:text-[#38bdf8] font-medium tabular-nums">
                                {tsk.total} assigned
                            </span>
                        </div>
                        <SegmentedBarRow label="Completed" value={tsk.completed} total={Math.max(1, tsk.total)} activeColor="#10e89c" />
                        <SegmentedBarRow label="In Progress" value={tsk.inProgress} total={Math.max(1, tsk.total)} activeColor="#38bdf8" />
                        <SegmentedBarRow label="Pending" value={tsk.pending} total={Math.max(1, tsk.total)} activeColor="#f59e0b" />
                        <SegmentedBarRow label="Overdue" value={tsk.overdue} total={Math.max(1, tsk.total)} activeColor="#f43f5e" />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 lg:col-span-5 content-center">
                        <ConcentricRingCard
                            percent={pct(tsk.completed, Math.max(1, tsk.total))}
                            innerPercent={pct(tsk.inProgress, Math.max(1, tsk.total))}
                            label="Completed"
                            sublabel={`${tsk.completed}/${tsk.total} tasks`}
                            outerColor="#10e89c"
                            innerColor="#38bdf8"
                        />
                        <ConcentricRingCard
                            percent={pct(tsk.highPriority, Math.max(1, tsk.total))}
                            innerPercent={pct(tsk.overdue, Math.max(1, tsk.total))}
                            label="High Prio"
                            sublabel={`${tsk.highPriority} high · ${tsk.overdue} late`}
                            outerColor="#f43f5e"
                            innerColor="#f59e0b"
                        />
                    </div>
                </div>
            ) : null}

            {/* Tab 4: My Expenses */}
            {activeTab === "expenses" ? (
                <div className="relative z-10 grid grid-cols-1 gap-3.5 p-3.5 sm:p-4 lg:grid-cols-12">
                    <div className="space-y-3.5 lg:col-span-7">
                        <DualWaveChartCard
                            title="My Expense Trend"
                            subtitle="Monthly claimed vs approved amounts"
                            primaryLabel="Claimed"
                            secondaryLabel="Approved"
                            primaryColor="#38bdf8"
                            secondaryColor="#10e89c"
                            formatValue={formatCompactInr}
                            points={exp.monthlyTrend.map((m) => ({
                                key: m.monthKey,
                                label: m.label,
                                primary: m.claimed,
                                secondary: m.approved,
                            }))}
                        />
                        {exp.topCategories.length > 0 ? (
                            <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 space-y-2 dark:border-white/10 dark:bg-white/[0.03]">
                                <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Top Categories</p>
                                {exp.topCategories.map((c) => (
                                    <SegmentedBarRow
                                        key={c.category}
                                        label={c.category}
                                        value={c.amount}
                                        total={Math.max(1, exp.claimedTotal)}
                                        activeColor="#38bdf8"
                                        displayValue={formatCompactInr(c.amount)}
                                    />
                                ))}
                            </div>
                        ) : null}
                    </div>

                    <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
                        <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 space-y-2 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Claim Status</p>
                            <SegmentedBarRow
                                label="Approved"
                                value={exp.approvedTotal}
                                total={Math.max(1, exp.claimedTotal)}
                                activeColor="#10e89c"
                                displayValue={formatCompactInr(exp.approvedTotal)}
                            />
                            <SegmentedBarRow
                                label="Pending"
                                value={exp.pendingTotal}
                                total={Math.max(1, exp.claimedTotal)}
                                activeColor="#f59e0b"
                                displayValue={formatCompactInr(exp.pendingTotal)}
                            />
                            <SegmentedBarRow
                                label="Rejected"
                                value={exp.rejectedTotal}
                                total={Math.max(1, exp.claimedTotal)}
                                activeColor="#f43f5e"
                                displayValue={formatCompactInr(exp.rejectedTotal)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <ConcentricRingCard
                                percent={pct(exp.approvedCount, totalExpCount)}
                                innerPercent={pct(exp.approvedTotal, Math.max(1, exp.claimedTotal))}
                                label="Approved"
                                sublabel={formatCompactInr(exp.approvedTotal)}
                                outerColor="#10e89c"
                                innerColor="#38bdf8"
                            />
                            <ConcentricRingCard
                                percent={pct(exp.pendingCount, totalExpCount)}
                                innerPercent={pct(exp.rejectedCount, totalExpCount)}
                                label="Pending"
                                sublabel={formatCompactInr(exp.pendingTotal)}
                                outerColor="#f59e0b"
                                innerColor="#f43f5e"
                            />
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 5: My Leave */}
            {activeTab === "leave" ? (
                <div className="relative z-10 grid grid-cols-1 gap-3.5 p-3.5 sm:p-4 lg:grid-cols-12">
                    <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 lg:col-span-7 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Policy-Wise Leave Balance</p>
                            <span className="text-[11px] text-[#059669] dark:text-[#10e89c] font-semibold tabular-nums">
                                {lv.totalRemaining} days remaining
                            </span>
                        </div>
                        {lv.byPolicy.length === 0 ? (
                            <p className="py-6 text-center text-xs text-[#616161] dark:text-white/60">No leave policies configured.</p>
                        ) : (
                            lv.byPolicy.map((pol) => (
                                <SegmentedBarRow
                                    key={pol.code}
                                    label={`${pol.code} (${pol.name})`}
                                    value={pol.used}
                                    total={Math.max(1, pol.allocated)}
                                    activeColor="#38bdf8"
                                    displayValue={`${pol.used}/${pol.allocated}d`}
                                />
                            ))
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 lg:col-span-5 content-center">
                        <ConcentricRingCard
                            percent={pct(lv.totalRemaining, Math.max(1, lv.totalAllocated))}
                            innerPercent={pct(lv.totalUsed, Math.max(1, lv.totalAllocated))}
                            label="Remaining"
                            sublabel={`${lv.totalRemaining}/${lv.totalAllocated} days`}
                            outerColor="#10e89c"
                            innerColor="#38bdf8"
                        />
                        <ConcentricRingCard
                            percent={pct(lv.approvedRequests, totalLeaveReqs)}
                            innerPercent={pct(lv.pendingRequests, totalLeaveReqs)}
                            label="Approved"
                            sublabel={`${lv.approvedRequests} approved · ${lv.pendingRequests} pend.`}
                            outerColor="#38bdf8"
                            innerColor="#f59e0b"
                        />
                    </div>
                </div>
            ) : null}
        </section>
    );
}

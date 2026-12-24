"use client";

import Link from "next/link";
import { useState } from "react";
import {
    ArrowUpRight,
    BarChart3,
    Briefcase,
    Calendar,
    CalendarCheck2,
    CalendarOff,
    CheckSquare,
    Cpu,
    Loader2,
    RotateCcw,
    Wallet,
} from "lucide-react";
import type { AdminDashboardOverview } from "@/lib/adminDashboard";
import AmcWamcAnalyticsCard from "@/components/admin-dashboard/AmcWamcAnalyticsCard";
import {
    ConcentricRingCard,
    DualWaveChartCard,
    SegmentedBarRow,
} from "@/components/admin-dashboard/DarkAnalyticsPrimitives";

type TabId = "amc" | "attendance" | "expense" | "tasks" | "leave" | "pipeline";

const TABS: Array<{ id: TabId; label: string; icon: typeof Cpu; href: string; cta: string }> = [
    { id: "amc", label: "AMC & WAMC", icon: Cpu, href: "/admin-dashboard/amc-report", cta: "AMC Report" },
    { id: "attendance", label: "Attendance", icon: CalendarCheck2, href: "/admin-dashboard/attendance", cta: "Attendance" },
    { id: "expense", label: "Expense & Payroll", icon: Wallet, href: "/admin-dashboard/expense-management", cta: "Expenses" },
    { id: "tasks", label: "Tasks & Work", icon: CheckSquare, href: "/admin-dashboard/tasks", cta: "Tasks" },
    { id: "leave", label: "Leave", icon: CalendarOff, href: "/admin-dashboard/leave-request", cta: "Leave Queue" },
    { id: "pipeline", label: "Sales & Pipeline", icon: Briefcase, href: "/admin-dashboard/leads", cta: "Leads & Orders" },
];

function formatCompactInr(n: number): string {
    if (n >= 100_000) return `₹${(n / 100_000).toFixed(1)}L`;
    if (n >= 1_000) return `₹${(n / 1_000).toFixed(1)}K`;
    return `₹${n}`;
}

function pct(part: number, whole: number): number {
    if (whole <= 0) return 0;
    return Math.round((part / whole) * 100);
}

function toIsoLocal(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type PresetKey = "all" | "today" | "7d" | "30d" | "6m" | "1y" | "custom";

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

export default function AdminAnalyticsHub({
    data,
    loading = false,
    onDateFilterChange,
}: {
    data: AdminDashboardOverview;
    loading?: boolean;
    onDateFilterChange?: (from: string, to: string) => void;
}) {
    const [activeTab, setActiveTab] = useState<TabId>("amc");
    const [activePreset, setActivePreset] = useState<PresetKey>("all");
    const [fromInput, setFromInput] = useState<string>(data.appliedDateRange?.from ?? "");
    const [toInput, setToInput] = useState<string>(data.appliedDateRange?.to ?? "");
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

    const att = data.attendanceAnalytics;
    const exp = data.expensePayrollAnalytics;
    const tsk = data.taskWorkAnalytics;
    const lv = data.leaveAnalytics;
    const pip = data.pipelineAnalytics;

    const totalStaffBase = Math.max(1, data.stats.activeEmployeeCount);
    const totalExpCount = Math.max(1, exp.approvedCount + exp.pendingCount + exp.rejectedCount);

    return (
        <section className="relative overflow-hidden rounded-[14px] border border-gray-200/80 bg-white text-[#1a1a1a] shadow-xs dark:border-white/10 dark:bg-[#04163b] dark:text-white dark:shadow-sm">
            <div className="pointer-events-none absolute inset-0 hidden dark:block bg-[radial-gradient(circle_at_85%_10%,rgba(0,120,212,0.28),transparent_55%)]" />
            <div className="pointer-events-none absolute inset-0 hidden dark:block bg-[radial-gradient(circle_at_10%_90%,rgba(16,232,156,0.10),transparent_50%)]" />

            {/* Top Header + Category Tabs */}
            <div className="relative z-10 border-b border-gray-200/80 dark:border-white/10 px-4 pt-3.5 pb-3 sm:px-5 space-y-3">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#0078D4]/10 border border-[#0078D4]/20 text-[#0078D4] dark:bg-[#0078D4]/25 dark:border-[#38bdf8]/30 dark:text-[#38bdf8]">
                            <BarChart3 className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                            <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] dark:text-[#38bdf8]">
                                Executive Analytics Hub
                            </span>
                            <h2 className="text-base sm:text-lg font-light text-[#1a1a1a] dark:text-white tracking-tight">
                                {currentTab.label} Analytics
                            </h2>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {loading ? (
                            <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#0078D4]/25 bg-[#0078D4]/10 px-2.5 py-1 text-[11px] font-medium text-[#0078D4] dark:border-[#38bdf8]/30 dark:bg-[#0078D4]/20 dark:text-[#38bdf8]">
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                                Updating…
                            </span>
                        ) : null}
                        {activeTab === "amc" ? (
                            <Link
                                href="/admin-dashboard/without-amc-work"
                                className="inline-flex items-center gap-1 rounded-[8px] border border-gray-200/80 bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#262626] hover:bg-gray-200/70 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 transition-colors"
                            >
                                WAMC
                                <ArrowUpRight className="h-3 w-3" aria-hidden />
                            </Link>
                        ) : null}
                        <Link
                            href={currentTab.href}
                            className="inline-flex items-center gap-1 rounded-[8px] border border-gray-200/80 bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#262626] hover:bg-gray-200/70 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 transition-colors"
                        >
                            {currentTab.cta}
                            <ArrowUpRight className="h-3 w-3" aria-hidden />
                        </Link>
                    </div>
                </div>

                {/* Date Filter Toolbar */}
                <form
                    onSubmit={handleApplyCustom}
                    className="flex flex-col gap-2 rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04] lg:flex-row lg:items-center lg:justify-between"
                >
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#616161] dark:text-white/65 mr-1">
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
                                className={`rounded-[6px] px-2 sm:px-2.5 py-1.5 sm:py-1 text-center text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                    activePreset === p.id
                                        ? "bg-[#10e89c] !text-slate-950 font-semibold"
                                        : "border border-gray-200/80 bg-white text-[#262626] hover:bg-gray-100 dark:border-transparent dark:bg-white/[0.07] dark:text-white/75 dark:hover:bg-white/15 dark:hover:text-white"
                                }`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[11px] text-[#616161] dark:text-white/70">
                            <span>From</span>
                            <input
                                type="date"
                                value={fromInput}
                                onChange={(e) => {
                                    setFromInput(e.target.value);
                                    setActivePreset("custom");
                                }}
                                className="h-8 sm:h-7 rounded-[6px] border border-gray-200 bg-white px-2 text-[11px] text-[#1a1a1a] outline-none focus:border-[#0078D4] dark:border-white/15 dark:bg-[#0b1324] dark:!text-white dark:focus:border-[#38bdf8] dark:[color-scheme:dark] dark:[&::-webkit-datetime-edit]:text-white dark:[&::-webkit-calendar-picker-indicator]:invert"
                            />
                        </label>
                        <label className="flex items-center gap-1.5 text-[11px] text-[#616161] dark:text-white/70">
                            <span>To</span>
                            <input
                                type="date"
                                value={toInput}
                                onChange={(e) => {
                                    setToInput(e.target.value);
                                    setActivePreset("custom");
                                }}
                                className="h-8 sm:h-7 rounded-[6px] border border-gray-200 bg-white px-2 text-[11px] text-[#1a1a1a] outline-none focus:border-[#0078D4] dark:border-white/15 dark:bg-[#0b1324] dark:!text-white dark:focus:border-[#38bdf8] dark:[color-scheme:dark] dark:[&::-webkit-datetime-edit]:text-white dark:[&::-webkit-calendar-picker-indicator]:invert"
                            />
                        </label>
                        <button
                            type="submit"
                            disabled={loading || (!fromInput && !toInput)}
                            className="h-7 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-3 text-[11px] font-semibold text-white transition-colors disabled:opacity-40 cursor-pointer"
                        >
                            Apply
                        </button>
                        {fromInput || toInput ? (
                            <button
                                type="button"
                                disabled={loading}
                                onClick={handleReset}
                                className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-gray-200/80 bg-white hover:bg-gray-100 px-2 text-[11px] text-[#262626] dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/85 transition-colors cursor-pointer"
                                title="Reset date filter"
                            >
                                <RotateCcw className="h-3 w-3" aria-hidden />
                                Reset
                            </button>
                        ) : null}
                    </div>
                </form>

                {/* Scrollable Tab Strip */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = tab.id === activeTab;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                                    active
                                        ? "bg-[#0078D4] text-white shadow-xs"
                                        : "bg-[#F5F5F7] text-[#262626] hover:bg-gray-200/70 dark:bg-white/[0.06] dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" aria-hidden />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Tab 1: AMC & WAMC */}
            {activeTab === "amc" ? <AmcWamcAnalyticsCard analytics={data.amcAnalytics} embedded /> : null}

            {/* Tab 2: Attendance */}
            {activeTab === "attendance" ? (
                <div className="relative z-10 grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <DualWaveChartCard
                            title="7-Day Attendance & Punctuality Wave"
                            subtitle="Daily On-Time check-ins vs Late arrivals"
                            primaryLabel="On Time"
                            secondaryLabel="Late"
                            points={att.trend7Days.map((d) => ({
                                key: d.dateKey,
                                label: d.label,
                                primary: d.onTime,
                                secondary: d.late,
                            }))}
                        />

                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Today&apos;s Department Presence</p>
                                <span className="text-[11px] text-[#616161] dark:text-white/60">Avg {att.avgWorkingHours}h / day</span>
                            </div>
                            {att.departmentRates.length === 0 ? (
                                <p className="text-xs text-[#616161] dark:text-white/60 py-3 text-center">No department data.</p>
                            ) : (
                                att.departmentRates.map((dept) => (
                                    <SegmentedBarRow
                                        key={dept.name}
                                        label={dept.name}
                                        value={dept.presentCount}
                                        total={Math.max(1, dept.totalStaff)}
                                        activeColor="#10e89c"
                                        displayValue={`${dept.presentCount}/${dept.totalStaff}`}
                                    />
                                ))
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white mb-1">Today&apos;s Headcount Split</p>
                            <SegmentedBarRow label="On Time" value={att.todayPresent} total={totalStaffBase} activeColor="#10e89c" />
                            <SegmentedBarRow label="Late" value={att.todayLate} total={totalStaffBase} activeColor="#f59e0b" />
                            <SegmentedBarRow label="On Leave" value={att.todayLeave} total={totalStaffBase} activeColor="#38bdf8" />
                            <SegmentedBarRow label="Not Marked" value={att.todayAbsent} total={totalStaffBase} activeColor="#f43f5e" />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <ConcentricRingCard
                                percent={pct(att.todayPresent + att.todayLate, totalStaffBase)}
                                innerPercent={pct(att.todayPresent, totalStaffBase)}
                                label="Present"
                                sublabel={`${att.todayPresent + att.todayLate}/${data.stats.activeEmployeeCount} staff`}
                                outerColor="#10e89c"
                                innerColor="#38bdf8"
                            />
                            <ConcentricRingCard
                                percent={pct(att.todayLate, Math.max(1, att.todayPresent + att.todayLate))}
                                innerPercent={pct(att.todayLeave, totalStaffBase)}
                                label="Late Rate"
                                sublabel={`${att.todayLate} late today`}
                                outerColor="#f43f5e"
                                innerColor="#f59e0b"
                            />
                            <ConcentricRingCard
                                percent={pct(att.todayLeave, totalStaffBase)}
                                innerPercent={pct(att.todayAbsent, totalStaffBase)}
                                label="On Leave"
                                sublabel={`${att.todayLeave} approved`}
                                outerColor="#38bdf8"
                                innerColor="#f43f5e"
                            />
                            <ConcentricRingCard
                                percent={Math.min(100, Math.round((att.avgWorkingHours / 9) * 100))}
                                innerPercent={pct(att.todayPresent, totalStaffBase)}
                                label="Work Hrs"
                                sublabel={`${att.avgWorkingHours}h avg/day`}
                                outerColor="#10e89c"
                                innerColor="#f43f5e"
                            />
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 3: Expense & Payroll */}
            {activeTab === "expense" ? (
                <div className="relative z-10 grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <DualWaveChartCard
                            title="6-Month Expense Wave"
                            subtitle="Claimed vs Approved expense amounts"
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

                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Top Expense Categories</p>
                                <span className="text-[11px] text-[#059669] dark:text-[#10e89c] font-semibold">
                                    Payroll Paid: {formatCompactInr(exp.payrollPaidTotal)} ({exp.payrollCount})
                                </span>
                            </div>
                            {exp.topCategories.length === 0 ? (
                                <p className="text-xs text-[#616161] dark:text-white/60 py-3 text-center">No expense claims yet.</p>
                            ) : (
                                exp.topCategories.map((cat) => (
                                    <SegmentedBarRow
                                        key={cat.category}
                                        label={cat.category}
                                        value={cat.amount}
                                        total={Math.max(1, exp.claimedTotal)}
                                        activeColor="#38bdf8"
                                        displayValue={formatCompactInr(cat.amount)}
                                    />
                                ))
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white mb-1">Claim Status Summary</p>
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
                                innerPercent={pct(exp.pendingTotal, Math.max(1, exp.claimedTotal))}
                                label="Pending"
                                sublabel={formatCompactInr(exp.pendingTotal)}
                                outerColor="#f59e0b"
                                innerColor="#f43f5e"
                            />
                            <ConcentricRingCard
                                percent={pct(exp.rejectedCount, totalExpCount)}
                                innerPercent={pct(exp.rejectedTotal, Math.max(1, exp.claimedTotal))}
                                label="Rejected"
                                sublabel={formatCompactInr(exp.rejectedTotal)}
                                outerColor="#f43f5e"
                                innerColor="#10e89c"
                            />
                            <ConcentricRingCard
                                percent={exp.payrollCount > 0 ? 100 : 0}
                                innerPercent={pct(exp.approvedCount, totalExpCount)}
                                label="Payroll"
                                sublabel={`${exp.payrollCount} slips paid`}
                                outerColor="#38bdf8"
                                innerColor="#10e89c"
                            />
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 4: Tasks & Work */}
            {activeTab === "tasks" ? (
                <div className="relative z-10 grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
                    <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 lg:col-span-7 space-y-3 dark:border-white/10 dark:bg-white/[0.03]">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Employee Task &amp; Work Productivity</p>
                                <p className="text-[11px] text-[#616161] dark:text-white/60">
                                    Completed tasks vs open assignments &amp; daily work logs
                                </p>
                            </div>
                            <span className="text-[11px] font-medium text-[#0078D4] dark:text-[#38bdf8] tabular-nums">
                                {tsk.workEntriesTotal} work logs
                            </span>
                        </div>

                        {tsk.employeeProductivity.length === 0 ? (
                            <p className="py-10 text-center text-xs text-[#616161] dark:text-white/60">No task assignments yet.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {tsk.employeeProductivity.map((emp) => {
                                    const maxP = Math.max(
                                        1,
                                        ...tsk.employeeProductivity.map((x) => x.tasksCompleted + x.tasksOpen + x.workEntries),
                                    );
                                    const doneW = Math.round((emp.tasksCompleted / maxP) * 100);
                                    const workW = Math.round((emp.workEntries / maxP) * 100);
                                    return (
                                        <div
                                            key={emp.employeeId}
                                            className="rounded-[10px] border border-gray-200/80 bg-white px-3 py-2 space-y-1.5 dark:border-white/10 dark:bg-[#04163b]/60"
                                        >
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0078D4]/10 border border-[#0078D4]/20 text-[10px] font-bold text-[#0078D4] dark:bg-[#0078D4]/25 dark:border-[#38bdf8]/30 dark:text-[#38bdf8]">
                                                        {emp.profilePhotoUrl ? (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img
                                                                src={emp.profilePhotoUrl}
                                                                alt={emp.name}
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            (emp.name || emp.employeeId || "E")
                                                                .split(/\s+/)
                                                                .filter(Boolean)
                                                                .slice(0, 2)
                                                                .map((p) => p[0]?.toUpperCase() ?? "")
                                                                .join("") || "E"
                                                        )}
                                                    </span>
                                                    <span className="font-semibold text-[#1a1a1a] dark:text-white truncate">{emp.name}</span>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums">
                                                    <span className="text-[#059669] dark:text-[#10e89c]">Done {emp.tasksCompleted}</span>
                                                    <span className="text-[#f43f5e]">Open {emp.tasksOpen}</span>
                                                    <span className="text-[#0078D4] dark:text-[#38bdf8]">Logs {emp.workEntries}</span>
                                                </div>
                                            </div>
                                            <div className="flex h-2 w-full overflow-hidden rounded-full bg-gray-200/80 dark:bg-white/[0.08]">
                                                {doneW > 0 ? (
                                                    <div className="h-full bg-[#10e89c]" style={{ width: `${doneW}%` }} />
                                                ) : null}
                                                {workW > 0 ? (
                                                    <div className="h-full bg-[#38bdf8]" style={{ width: `${workW}%` }} />
                                                ) : null}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white mb-1">Task Pipeline Status</p>
                            <SegmentedBarRow label="Completed" value={tsk.completedTasks} total={Math.max(1, tsk.totalTasks)} activeColor="#10e89c" />
                            <SegmentedBarRow label="In Progress" value={tsk.inProgressTasks} total={Math.max(1, tsk.totalTasks)} activeColor="#38bdf8" />
                            <SegmentedBarRow label="Pending" value={tsk.pendingTasks} total={Math.max(1, tsk.totalTasks)} activeColor="#f59e0b" />
                            <SegmentedBarRow label="Overdue" value={tsk.overdueTasks} total={Math.max(1, tsk.totalTasks)} activeColor="#f43f5e" />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <ConcentricRingCard
                                percent={pct(tsk.completedTasks, Math.max(1, tsk.totalTasks))}
                                innerPercent={pct(tsk.workEntriesCompleted, Math.max(1, tsk.workEntriesTotal))}
                                label="Task Done"
                                sublabel={`${tsk.completedTasks}/${tsk.totalTasks} tasks`}
                                outerColor="#10e89c"
                                innerColor="#38bdf8"
                            />
                            <ConcentricRingCard
                                percent={pct(tsk.highPriority, Math.max(1, tsk.totalTasks))}
                                innerPercent={pct(tsk.overdueTasks, Math.max(1, tsk.totalTasks))}
                                label="High Prio"
                                sublabel={`${tsk.highPriority} high · ${tsk.overdueTasks} late`}
                                outerColor="#f43f5e"
                                innerColor="#f59e0b"
                            />
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 5: Leave */}
            {activeTab === "leave" ? (
                <div className="relative z-10 grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <DualWaveChartCard
                            title="6-Month Leave Requests Wave"
                            subtitle="Approved vs Pending leave requests"
                            primaryLabel="Approved"
                            secondaryLabel="Pending"
                            points={lv.monthlyTrend.map((m) => ({
                                key: m.monthKey,
                                label: m.label,
                                primary: m.approved,
                                secondary: m.pending,
                            }))}
                        />

                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Policy-Wise Leave Utilization</p>
                            {lv.byPolicy.length === 0 ? (
                                <p className="text-xs text-[#616161] dark:text-white/60 py-3 text-center">No leave requests yet.</p>
                            ) : (
                                lv.byPolicy.map((pol) => (
                                    <SegmentedBarRow
                                        key={pol.code}
                                        label={`${pol.code} (${pol.name})`}
                                        value={pol.requests}
                                        total={Math.max(1, lv.totalRequests)}
                                        activeColor="#38bdf8"
                                        displayValue={`${pol.days}d`}
                                    />
                                ))
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white mb-1">Leave Decision Split</p>
                            <SegmentedBarRow label="Approved" value={lv.approvedCount} total={Math.max(1, lv.totalRequests)} activeColor="#10e89c" />
                            <SegmentedBarRow label="Pending" value={lv.pendingCount} total={Math.max(1, lv.totalRequests)} activeColor="#f59e0b" />
                            <SegmentedBarRow label="Rejected" value={lv.rejectedCount} total={Math.max(1, lv.totalRequests)} activeColor="#f43f5e" />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <ConcentricRingCard
                                percent={pct(lv.approvedCount, Math.max(1, lv.totalRequests))}
                                innerPercent={pct(lv.pendingCount, Math.max(1, lv.totalRequests))}
                                label="Approved"
                                sublabel={`${lv.approvedCount} requests`}
                                outerColor="#10e89c"
                                innerColor="#38bdf8"
                            />
                            <ConcentricRingCard
                                percent={pct(lv.pendingCount, Math.max(1, lv.totalRequests))}
                                innerPercent={pct(lv.rejectedCount, Math.max(1, lv.totalRequests))}
                                label="Pending"
                                sublabel={`${lv.pendingCount} awaiting`}
                                outerColor="#f59e0b"
                                innerColor="#f43f5e"
                            />
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 6: Sales & Pipeline */}
            {activeTab === "pipeline" ? (
                <div className="relative z-10 grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <DualWaveChartCard
                            title="6-Month Leads & Orders Wave"
                            subtitle="Inbound website leads vs confirmed product orders"
                            primaryLabel="Leads"
                            secondaryLabel="Orders"
                            primaryColor="#38bdf8"
                            secondaryColor="#10e89c"
                            points={pip.monthlyTrend.map((m) => ({
                                key: m.monthKey,
                                label: m.label,
                                primary: m.leads,
                                secondary: m.orders,
                            }))}
                        />

                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 sm:p-4 space-y-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white">Pipeline Totals</p>
                                <span className="text-[11px] font-semibold text-[#059669] dark:text-[#10e89c]">
                                    Orders Revenue: {formatCompactInr(pip.ordersRevenue)}
                                </span>
                            </div>
                            <SegmentedBarRow label="Leads" value={pip.leadsTotal} total={Math.max(1, pip.leadsTotal + pip.ordersTotal)} activeColor="#38bdf8" />
                            <SegmentedBarRow label="Proposals" value={pip.proposalsTotal} total={Math.max(1, pip.leadsTotal + pip.proposalsTotal)} activeColor="#f59e0b" />
                            <SegmentedBarRow label="Orders" value={pip.ordersTotal} total={Math.max(1, pip.leadsTotal + pip.ordersTotal)} activeColor="#10e89c" />
                            <SegmentedBarRow label="Job Apps" value={pip.jobApplicationsTotal} total={Math.max(1, pip.jobApplicationsTotal + 10)} activeColor="#f43f5e" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 lg:col-span-5 content-start">
                        <ConcentricRingCard
                            percent={pct(pip.leadsNew, Math.max(1, pip.leadsTotal))}
                            innerPercent={pct(pip.ordersTotal, Math.max(1, pip.leadsTotal))}
                            label="New Leads"
                            sublabel={`${pip.leadsNew}/${pip.leadsTotal} leads`}
                            outerColor="#38bdf8"
                            innerColor="#10e89c"
                        />
                        <ConcentricRingCard
                            percent={pct(pip.proposalsApproved, Math.max(1, pip.proposalsTotal))}
                            innerPercent={pip.proposalsTotal > 0 ? 100 : 0}
                            label="Proposals"
                            sublabel={formatCompactInr(pip.proposalsValue)}
                            outerColor="#10e89c"
                            innerColor="#f59e0b"
                        />
                        <ConcentricRingCard
                            percent={pct(pip.ordersCompleted, Math.max(1, pip.ordersTotal))}
                            innerPercent={pip.ordersTotal > 0 ? 100 : 0}
                            label="Orders"
                            sublabel={formatCompactInr(pip.ordersRevenue)}
                            outerColor="#10e89c"
                            innerColor="#38bdf8"
                        />
                        <ConcentricRingCard
                            percent={pip.jobOpeningsActive > 0 ? 100 : 0}
                            innerPercent={Math.min(100, pip.jobApplicationsTotal * 5)}
                            label="Hiring"
                            sublabel={`${pip.jobOpeningsActive} jobs · ${pip.jobApplicationsTotal} apps`}
                            outerColor="#f43f5e"
                            innerColor="#10e89c"
                        />
                    </div>
                </div>
            ) : null}
        </section>
    );
}

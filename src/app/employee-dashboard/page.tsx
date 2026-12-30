"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ArrowRight,
    Bell,
    Briefcase,
    CalendarCheck,
    CalendarDays,
    CheckCircle2,
    Circle,
    ClipboardList,
    FileText,
    IndianRupee,
    MapPin,
    Receipt,
    Users,
    Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import DashboardHeroSlider from "@/components/employee-dashboard/DashboardHeroSlider";
import EmployeeAnalyticsHub from "@/components/employee-dashboard/EmployeeAnalyticsHub";
import DailyThoughtCard from "@/components/common/DailyThoughtCard";
import type {
    DashboardActivityItem,
    DashboardHeroSlide,
    DashboardTaskItem,
    DashboardUpdateItem,
    EmployeeDashboardPayload,
} from "@/lib/employeeDashboard";
import { getPriorityStyles } from "@/lib/adminTaskUiShared";

type ExpenseSubtext = {
    approved: string;
    reject: string;
    all: string;
};

type StatCard = {
    id: string;
    title: string;
    value: string;
    change: string;
    expenseSubtext?: ExpenseSubtext;
    icon: LucideIcon;
    iconClass: string;
    valueClass: string;
    href: string;
};

type QuickAction = {
    title: string;
    href: string;
    icon: LucideIcon;
    accent: string;
};

const quickActions: QuickAction[] = [
    {
        title: "Attendance",
        href: "/employee-dashboard/attendance",
        icon: CalendarCheck,
        accent: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    },
    {
        title: "Apply Leave",
        href: "/employee-dashboard/leave",
        icon: CalendarDays,
        accent: "bg-[#0078D4]/10 text-[#0078D4] border-[#0078D4]/20",
    },
    {
        title: "My Tasks",
        href: "/employee-dashboard/tasks",
        icon: ClipboardList,
        accent: "bg-amber-50 text-amber-700 border-amber-200/80",
    },
    {
        title: "Add Expense",
        href: "/employee-dashboard/add-expense",
        icon: IndianRupee,
        accent: "bg-[#04163b]/10 text-[#04163b] border-[#04163b]/15",
    },
    {
        title: "My Work",
        href: "/employee-dashboard/my-work",
        icon: Briefcase,
        accent: "bg-sky-50 text-sky-700 border-sky-200/80",
    },
    {
        title: "AMC Work",
        href: "/employee-dashboard/amc-work",
        icon: Wrench,
        accent: "bg-violet-50 text-violet-700 border-violet-200/80",
    },
    {
        title: "Without AMC",
        href: "/employee-dashboard/without-amc-work",
        icon: FileText,
        accent: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    },
    {
        title: "Team Connect",
        href: "/employee-dashboard/colleague-connect",
        icon: Users,
        accent: "bg-teal-50 text-teal-700 border-teal-200/80",
    },
];

const activityDot: Record<string, string> = {
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    info: "bg-[#0078D4]",
};

const updateTagStyles: Record<DashboardUpdateItem["tagStyle"], string> = {
    leave: "bg-[#0078D4]/10 text-[#0078D4] ring-[#0078D4]/20",
    expense: "bg-amber-50 text-amber-800 ring-amber-200/80",
    task: "bg-[#F5F5F7] text-[#262626] ring-gray-200",
};

function SectionHeader({
    title,
    subtitle,
    href,
    linkLabel = "View all",
}: {
    title: string;
    subtitle?: string;
    href?: string;
    linkLabel?: string;
}) {
    return (
        <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#1a1a1a] sm:text-base">{title}</h2>
                {subtitle ? <p className="text-xs text-[#616161] mt-0.5">{subtitle}</p> : null}
            </div>
            {href ? (
                <Link
                    href={href}
                    className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-medium text-[#0078D4] touch-manipulation active:scale-[0.98] hover:bg-[#0078D4]/[0.08] transition-colors"
                >
                    {linkLabel}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
            ) : null}
        </div>
    );
}

function TaskRowCard({ task }: { task: DashboardTaskItem }) {
    const priorityClass = getPriorityStyles(task.priorityKey);
    return (
        <Link
            href={task.href}
            className="flex items-start gap-3 rounded-[6px] border border-gray-200/80 bg-[#F5F5F7]/60 p-3 touch-manipulation active:scale-[0.99] transition-colors hover:bg-[#F5F5F7] lg:rounded-none lg:border-0 lg:bg-white lg:items-center lg:px-4 lg:py-3 lg:hover:bg-[#F5F5F7]/70"
        >
            <div
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 lg:mt-0 ${
                    task.done ? "border-emerald-500 bg-emerald-500" : "border-gray-300 bg-white"
                }`}
            >
                {task.done ? (
                    <CheckCircle2 className="h-3 w-3 text-white" aria-hidden />
                ) : (
                    <Circle className="h-3 w-3 text-transparent" aria-hidden />
                )}
            </div>
            <div className="min-w-0 flex-1">
                <p
                    className={`text-sm font-medium leading-snug lg:truncate ${
                        task.done ? "text-[#616161] line-through" : "text-[#1a1a1a]"
                    }`}
                >
                    {task.title}
                </p>
                <p className="mt-1 text-xs text-[#616161] lg:mt-0.5">Due: {task.due}</p>
            </div>
            <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${priorityClass}`}
            >
                {task.priority}
            </span>
        </Link>
    );
}

function ActivityItem({ item }: { item: DashboardActivityItem }) {
    const inner = (
        <div className="flex items-start gap-3 rounded-[6px] border border-gray-100 bg-[#F5F5F7]/50 px-3 py-2.5 transition-colors hover:bg-[#F5F5F7]">
            <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${activityDot[item.type] ?? activityDot.info}`}
            />
            <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug text-[#1a1a1a]">{item.action}</p>
                <p className="mt-0.5 text-xs text-[#616161]">{item.time}</p>
            </div>
        </div>
    );

    if (item.href) {
        return (
            <Link href={item.href} className="block touch-manipulation active:opacity-90">
                {inner}
            </Link>
        );
    }
    return inner;
}

function DashboardSkeleton() {
    return (
        <div className="w-full min-w-0 animate-pulse space-y-3.5 sm:space-y-4">
            <div className="h-44 rounded-[10px] bg-gray-200/80 sm:h-48" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-24 rounded-[8px] bg-white border border-gray-200/80" />
                ))}
            </div>
            <div className="h-28 rounded-[8px] bg-white border border-gray-200/80" />
            <div className="h-52 rounded-[8px] bg-white border border-gray-200/80" />
        </div>
    );
}

export default function EmployeeDashboardPage() {
    const [data, setData] = useState<(EmployeeDashboardPayload & { greeting: string }) | null>(
        null,
    );
    const [loading, setLoading] = useState(true);
    const [analyticsLoading, setAnalyticsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async (range?: { from: string; to: string }, fullPageSpinner = true) => {
        if (!fullPageSpinner) {
            setAnalyticsLoading(true);
        }
        setError(null);
        try {
            const params = new URLSearchParams();
            if (range?.from) params.set("from", range.from);
            if (range?.to) params.set("to", range.to);
            const qs = params.toString();
            const res = await fetch(`/api/employee/dashboard${qs ? `?${qs}` : ""}`, { cache: "no-store" });
            if (!res.ok) {
                const body = (await res.json().catch(() => ({}))) as { message?: string };
                throw new Error(body.message ?? "Failed to load dashboard");
            }
            const json = (await res.json()) as EmployeeDashboardPayload & { greeting: string };
            setData(json);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to load dashboard");
        } finally {
            setLoading(false);
            setAnalyticsLoading(false);
        }
    }, []);

    const handleDateFilterChange = useCallback(
        (from: string, to: string) => {
            void load({ from, to }, false);
        },
        [load],
    );

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void load();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [load]);

    const stats: StatCard[] = useMemo(() => {
        if (!data) return [];
        return [
            {
                id: "attendance",
                title: "Days Present",
                value: String(data.stats.daysPresent),
                change: "This month",
                icon: CalendarCheck,
                iconClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
                valueClass: "text-emerald-700",
                href: "/employee-dashboard/attendance",
            },
            {
                id: "leave",
                title: "Leave Balance",
                value: String(data.stats.leaveBalance),
                change: "Days left",
                icon: CalendarDays,
                iconClass: "bg-[#0078D4]/10 text-[#0078D4] border-[#0078D4]/20",
                valueClass: "text-[#0078D4]",
                href: "/employee-dashboard/leave",
            },
            {
                id: "tasks",
                title: "Pending Tasks",
                value: String(data.stats.pendingTasks),
                change: data.stats.pendingTasks > 0 ? "Open items" : "All caught up",
                icon: ClipboardList,
                iconClass: "bg-amber-50 text-amber-700 border-amber-200/80",
                valueClass: data.stats.pendingTasks > 0 ? "text-amber-700" : "text-[#1a1a1a]",
                href: "/employee-dashboard/tasks",
            },
            {
                id: "expenses",
                title: "Expenses",
                value: data.stats.expenseTotal,
                change: data.stats.expenseSubtextApproved,
                expenseSubtext: {
                    approved: data.stats.expenseSubtextApproved,
                    reject: data.stats.expenseSubtextReject,
                    all: data.stats.expenseSubtextAll,
                },
                icon: Receipt,
                iconClass: "bg-[#04163b]/10 text-[#04163b] border-[#04163b]/15",
                valueClass: "text-[#1a1a1a]",
                href: "/employee-dashboard/add-expense",
            },
        ];
    }, [data]);

    if (loading) return <DashboardSkeleton />;

    if (error || !data) {
        return (
            <div className="mx-auto max-w-lg rounded-[8px] border border-red-200 bg-white p-6 text-center shadow-xs">
                <p className="text-sm font-semibold text-red-700">{error ?? "Unable to load dashboard"}</p>
                <button
                    type="button"
                    onClick={() => {
                        setLoading(true);
                        void load();
                    }}
                    className="mt-4 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
                >
                    Try again
                </button>
            </div>
        );
    }

    const heroSlides: DashboardHeroSlide[] = [
        ...data.heroSlides,
        {
            id: "employee-daily-thought",
            eyebrow: "Thought of the Day",
            title: "Daily Thought",
            subtitle: "",
            metrics: [],
            customContent: (
                <DailyThoughtCard className="h-full min-h-[9.5rem] sm:min-h-[12.25rem] flex flex-col justify-center rounded-[10px] px-4 py-4 sm:px-6 sm:py-5" />
            ),
        },
    ];
    const tasks = data.tasks;
    const attendanceBars = data.attendanceBars;
    const updates = data.updates;
    const recentActivity = data.recentActivity;

    return (
        <div className="w-full min-w-0 space-y-2.5 sm:space-y-3">
            <DashboardHeroSlider slides={heroSlides} />

            {/* Immediate daily action strip — top of screen for mobile & desktop ergonomics */}
            <Link
                href="/employee-dashboard/attendance"
                className={`group flex items-center justify-between gap-2.5 rounded-[8px] border bg-white px-3 py-2.5 shadow-xs touch-manipulation transition-all hover:shadow-sm active:scale-[0.99] sm:px-3.5 sm:py-3 ${
                    data.todayCheckedIn
                        ? "border-emerald-200/80 hover:border-emerald-300"
                        : "border-[#0078D4]/30 hover:border-[#0078D4]/60"
                }`}
            >
                <div className="flex min-w-0 items-center gap-3">
                    <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] text-white shadow-xs ${
                            data.todayCheckedIn ? "bg-emerald-600" : "bg-[#0078D4]"
                        }`}
                    >
                        <MapPin className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-[#1a1a1a] group-hover:text-[#0078D4] transition-colors">
                                {data.todayCheckedIn ? "View attendance" : "Mark attendance"}
                            </p>
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    data.todayCheckedIn
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-[#0078D4]/10 text-[#0078D4]"
                                }`}
                            >
                                {data.todayCheckedIn ? "Checked in" : "Action needed"}
                            </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#616161]">{data.punchSubtitle}</p>
                    </div>
                </div>
                <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        data.todayCheckedIn
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#0078D4] text-white group-hover:bg-[#106ebe]"
                    }`}
                >
                    <span className="hidden sm:inline">
                        {data.todayCheckedIn ? "Open log" : "Punch in"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </span>
            </Link>

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <Link
                            key={stat.id}
                            href={stat.href}
                            className="group flex flex-col justify-between rounded-[8px] border border-gray-200/80 bg-white p-2.5 shadow-xs touch-manipulation transition-all hover:border-[#0078D4]/40 hover:shadow-sm active:scale-[0.98] sm:p-3.5"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#616161] sm:text-[11px]">
                                        {stat.title}
                                    </p>
                                    <p className={`mt-1.5 text-lg font-bold leading-none sm:text-2xl ${stat.valueClass}`}>
                                        {stat.value}
                                    </p>
                                    {stat.expenseSubtext ? (
                                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] leading-tight sm:text-[11px]">
                                            <span className="font-medium text-emerald-700">
                                                {stat.expenseSubtext.approved}
                                            </span>
                                            <span className="font-medium text-red-600">
                                                {stat.expenseSubtext.reject}
                                            </span>
                                            <span className="font-medium text-[#0078D4]">
                                                {stat.expenseSubtext.all}
                                            </span>
                                        </div>
                                    ) : (
                                        <p className="mt-1.5 truncate text-[11px] text-[#616161] sm:text-xs">
                                            {stat.change}
                                        </p>
                                    )}
                                </div>
                                <div
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border sm:h-9 sm:w-9 ${stat.iconClass}`}
                                >
                                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>

            <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 shadow-xs sm:p-3.5">
                <SectionHeader title="Quick actions" subtitle="Jump straight to common daily workflows" />
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2 xl:grid-cols-8">
                    {quickActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <Link
                                key={action.title}
                                href={action.href}
                                className="flex flex-row items-center gap-2.5 rounded-[6px] border border-gray-200/70 bg-[#F5F5F7]/70 px-2.5 py-2.5 text-left touch-manipulation transition-all active:scale-[0.97] hover:border-[#0078D4]/40 hover:bg-[#0078D4]/[0.05] sm:flex-col sm:justify-center sm:px-2 sm:py-3 sm:text-center"
                            >
                                <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border sm:h-9 sm:w-9 sm:rounded-[6px] ${action.accent}`}
                                >
                                    <Icon className="h-4 w-4" aria-hidden />
                                </span>
                                <span className="min-w-0 truncate text-xs font-medium leading-tight text-[#1a1a1a]">
                                    {action.title}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </section>

            <EmployeeAnalyticsHub
                analytics={data.analytics}
                appliedDateRange={data.appliedDateRange}
                loading={analyticsLoading}
                onDateFilterChange={handleDateFilterChange}
            />

            <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-3">
                <section className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs lg:col-span-2">
                    <div className="border-b border-gray-100 px-3 py-2.5 sm:px-3.5">
                        <SectionHeader
                            title="My tasks"
                            subtitle="Your latest open assignments"
                            href="/employee-dashboard/tasks"
                            linkLabel="All tasks"
                        />
                    </div>

                    {tasks.length === 0 ? (
                        <p className="px-4 py-7 text-center text-sm text-[#616161]">
                            No tasks assigned yet.{" "}
                            <Link href="/employee-dashboard/tasks" className="font-medium text-[#0078D4] hover:underline">
                                View tasks
                            </Link>
                        </p>
                    ) : (
                        <>
                            <div className="space-y-2 p-3 lg:hidden">
                                {tasks.map((task) => (
                                    <TaskRowCard key={task.recordId} task={task} />
                                ))}
                            </div>
                            <div className="hidden divide-y divide-gray-100 lg:block">
                                {tasks.map((task) => (
                                    <TaskRowCard key={task.recordId} task={task} />
                                ))}
                            </div>
                        </>
                    )}
                </section>

                <section className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                    <div className="border-b border-gray-100 px-3 py-2.5 sm:px-3.5">
                        <SectionHeader
                            title="This month"
                            subtitle="Attendance breakdown"
                            href="/employee-dashboard/attendance"
                            linkLabel="Attendance"
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 sm:gap-3 lg:grid-cols-1 sm:p-3.5">
                        {attendanceBars.map((item) => (
                            <div key={item.label}>
                                <div className="mb-1 flex items-center justify-between gap-2">
                                    <span className="truncate text-xs font-medium text-[#262626] sm:text-sm">
                                        {item.label}
                                    </span>
                                    <span className="shrink-0 text-xs font-semibold text-[#616161]">
                                        {item.value} days
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-[#F5F5F7]">
                                    <div
                                        className="h-full rounded-full transition-all duration-500"
                                        style={{
                                            width: `${Math.min(100, (item.value / item.total) * 100)}%`,
                                            background: item.color,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            {updates.length > 0 || recentActivity.length > 0 ? (
                <div
                    className={`grid grid-cols-1 gap-2.5 sm:gap-3 ${
                        updates.length > 0 && recentActivity.length > 0 ? "lg:grid-cols-2" : ""
                    }`}
                >
                    {updates.length > 0 ? (
                        <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 shadow-xs sm:p-3.5">
                            <div className="flex items-center gap-2 border-b border-gray-100 pb-2 sm:pb-2.5">
                                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                    <Bell className="h-3.5 w-3.5" aria-hidden />
                                </span>
                                <SectionHeader title="Updates" />
                            </div>
                            <div className="mt-2.5 space-y-2 sm:mt-3">
                                {updates.map((a) => (
                                    <Link
                                        key={a.id}
                                        href={a.href}
                                        className="flex items-start gap-2.5 rounded-[6px] border border-gray-100 bg-[#F5F5F7]/60 p-2.5 touch-manipulation transition-colors hover:bg-[#F5F5F7] active:scale-[0.99] sm:gap-3 sm:p-3"
                                    >
                                        <span
                                            className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${updateTagStyles[a.tagStyle]}`}
                                        >
                                            {a.tag}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="line-clamp-2 text-[13px] font-medium leading-snug text-[#1a1a1a] sm:text-sm">
                                                {a.title}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-[#616161] sm:text-xs">{a.date}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    ) : null}

                    {recentActivity.length > 0 ? (
                        <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 shadow-xs sm:p-3.5">
                            <div className="border-b border-gray-100 pb-2 sm:pb-2.5">
                                <SectionHeader title="Recent activity" />
                            </div>
                            <div className="mt-2.5 space-y-2 sm:mt-3">
                                {recentActivity.map((item) => (
                                    <ActivityItem key={item.id} item={item} />
                                ))}
                            </div>
                        </section>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}

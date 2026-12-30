"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Loader2,
    RefreshCw,
    Users,
    Briefcase,
    Building2,
    Cake,
    UserPlus,
    KeyRound,
    CalendarDays,
    Clock,
    CalendarCheck2,
    Wallet,
    FileBarChart2,
    Package,
    ShieldCheck,
    Globe,
    ArrowUpRight,
} from "lucide-react";
import DashboardHeroSlider from "@/components/employee-dashboard/DashboardHeroSlider";
import AdminAnalyticsHub from "@/components/admin-dashboard/AdminAnalyticsHub";
import DailyThoughtCard from "@/components/common/DailyThoughtCard";
import type { AdminDashboardOverview } from "@/lib/adminDashboard";
import type { DashboardHeroSlide } from "@/lib/employeeDashboard";

const quickActions = [
    { title: "Add Employee", href: "/admin-dashboard/employees", icon: UserPlus },
    { title: "Employee Access", href: "/admin-dashboard/employee-access", icon: KeyRound },
    { title: "Corporate Calendar", href: "/admin-dashboard/corporate-calendar", icon: CalendarDays },
    { title: "Employee Shift", href: "/admin-dashboard/shift", icon: Clock },
    { title: "Leave Requests", href: "/admin-dashboard/leave-request", icon: CalendarCheck2 },
    { title: "Expenses", href: "/admin-dashboard/expense-management", icon: Wallet },
    { title: "AMC Report", href: "/admin-dashboard/amc-report", icon: FileBarChart2 },
    { title: "Products", href: "/admin-dashboard/products", icon: Package },
    { title: "Warranty", href: "/admin-dashboard/warranty", icon: ShieldCheck },
    { title: "Website CMS", href: "/dashboard", icon: Globe },
];

const activityDot: Record<string, string> = {
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    info: "bg-[#0078D4]",
};

export default function AdminDashboardPage() {
    const [data, setData] = useState<AdminDashboardOverview | null>(null);
    const [loading, setLoading] = useState(true);
    const [analyticsLoading, setAnalyticsLoading] = useState(false);
    const [dateRange, setDateRange] = useState<{ from: string; to: string }>({ from: "", to: "" });
    const [error, setError] = useState("");

    const fetchDashboard = useCallback(
        async (range: { from: string; to: string }, fullPageSpinner = false) => {
            if (fullPageSpinner) {
                setLoading(true);
                setError("");
            } else {
                setAnalyticsLoading(true);
            }
            try {
                const params = new URLSearchParams();
                if (range.from) params.set("from", range.from);
                if (range.to) params.set("to", range.to);
                const qs = params.toString();
                const resp = await fetch(`/api/admin/dashboard${qs ? `?${qs}` : ""}`, {
                    cache: "no-store",
                });
                const json = (await resp.json().catch(() => ({}))) as AdminDashboardOverview & { message?: string };
                if (!resp.ok) {
                    throw new Error(typeof json.message === "string" ? json.message : "Failed to load dashboard");
                }
                setData(json);
                setError("");
            } catch (e) {
                setError(e instanceof Error ? e.message : "Failed to load dashboard");
                if (fullPageSpinner) setData(null);
            } finally {
                if (fullPageSpinner) setLoading(false);
                setAnalyticsLoading(false);
            }
        },
        [],
    );

    const load = useCallback(
        async (showSpinner = true) => {
            await fetchDashboard(dateRange, showSpinner);
        },
        [dateRange, fetchDashboard],
    );

    const handleDateFilterChange = useCallback(
        (from: string, to: string) => {
            const next = { from, to };
            setDateRange(next);
            void fetchDashboard(next, false);
        },
        [fetchDashboard],
    );

    useEffect(() => {
        let active = true;
        const fetchInitial = async () => {
            try {
                const resp = await fetch("/api/admin/dashboard", { cache: "no-store" });
                const json = (await resp.json().catch(() => ({}))) as AdminDashboardOverview & { message?: string };
                if (!active) return;
                if (!resp.ok) {
                    throw new Error(typeof json.message === "string" ? json.message : "Failed to load dashboard");
                }
                setData(json);
                setError("");
            } catch (e) {
                if (!active) return;
                setError(e instanceof Error ? e.message : "Failed to load dashboard");
                setData(null);
            } finally {
                if (active) setLoading(false);
            }
        };
        void fetchInitial();
        return () => {
            active = false;
        };
    }, []);

    const stats = useMemo(() => {
        if (!data) return [];
        const s = data.stats;
        return [
            {
                title: "Portal Access",
                value: String(s.portalAccessCount),
                change: "Active employee logins",
                href: "/admin-dashboard/employee-access",
                icon: Users,
            },
            {
                title: "Total Employees",
                value: String(s.employeeCount),
                change: `${s.activeEmployeeCount} active staff`,
                href: "/admin-dashboard/employees",
                icon: Briefcase,
            },
            {
                title: "Departments",
                value: String(s.departmentCount),
                change: "Registered departments",
                href: "/admin-dashboard/department",
                icon: Building2,
            },
            {
                title: "Birthdays",
                value: String(s.birthdaysThisMonth),
                change: "Today & coming soon",
                href: "/admin-dashboard/employees",
                icon: Cake,
            },
        ];
    }, [data]);

    const maxDeptCount = useMemo(() => {
        if (!data?.departments.length) return 1;
        return Math.max(1, ...data.departments.map((d) => d.count));
    }, [data]);

    const heroSlides = useMemo(() => {
        if (!data) return [];
        const slides: DashboardHeroSlide[] = [
            {
                id: "admin-overview",
                variant: "default",
                eyebrow: "VIROS ONE Portal",
                title: "Operations & HRMS Overview",
                subtitle:
                    "Monitor employee access, attendance, pending approvals, AMC assets, and business workflows in real time.",
                badge: {
                    text: "Live data",
                    variant: "emerald",
                },
                metrics: [],
                customContent: (
                    <section className="relative flex h-full min-h-[9.5rem] flex-col justify-center overflow-hidden rounded-[10px] border border-white/10 bg-[#04163b] text-white px-4 py-4 sm:min-h-[12.25rem] sm:px-6 sm:py-5 shadow-sm">
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_90%,rgba(56,189,248,0.12),transparent_55%)]" />

                        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="max-w-2xl">
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
                                        VIROS ONE Portal
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                                        Live data
                                    </span>
                                </div>
                                <h1 className="text-xl sm:text-2xl lg:text-3xl font-light text-white tracking-tight">
                                    Operations &amp; HRMS Overview
                                </h1>
                                <p className="text-xs sm:text-sm font-light text-white/75 mt-1 leading-relaxed">
                                    Monitor employee access, attendance, pending approvals, AMC assets, and business workflows in real time.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => void load()}
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-normal rounded-full transition-all cursor-pointer"
                                >
                                    <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                                    <span>Refresh</span>
                                </button>
                                <Link
                                    href="/dashboard"
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-xs sm:text-sm font-medium rounded-full transition-all"
                                >
                                    <Globe className="w-3.5 h-3.5" />
                                    <span>Website CMS</span>
                                </Link>
                            </div>
                        </div>
                    </section>
                ),
            },
        ];

        if (data.birthdayCards && data.birthdayCards.length > 0) {
            for (const card of data.birthdayCards) {
                slides.push({
                    id: card.id,
                    variant: card.variant,
                    eyebrow: card.eyebrow,
                    title: card.title,
                    subtitle: card.subtitle,
                    badge: {
                        text: card.badgeText,
                        variant: card.variant === "birthday-today" ? "rose" : "cyan",
                    },
                    metrics: [],
                    birthdayInitials: card.initials,
                    birthdayPhotoUrl: card.profilePhotoUrl,
                    birthdayHint: card.hint,
                });
            }
        }

        if (data.corporateEvents && data.corporateEvents.length > 0) {
            for (const event of data.corporateEvents) {
                slides.push({
                    id: `admin-event-${event.id}`,
                    variant: "corporate-event",
                    eyebrow: `Corporate Event · ${(event.event_type || "company_event").replace(/_/g, " ").toUpperCase()}`,
                    title: event.title,
                    subtitle: event.description || `${event.location || ""} ${event.audience ? `· ${event.audience}` : ""}`.trim(),
                    badge: {
                        text: event.start_date,
                        variant: "cyan",
                    },
                    metrics: [],
                    corporateEvent: event,
                });
            }
        }

        slides.push({
            id: "admin-daily-thought",
            eyebrow: "Thought of the Day",
            title: "Daily Thought",
            subtitle: "",
            metrics: [],
            customContent: (
                <DailyThoughtCard className="h-full min-h-[9.5rem] sm:min-h-[12.25rem] flex flex-col justify-center rounded-[10px] px-4 py-4 sm:px-6 sm:py-5" />
            ),
        });

        return slides;
    }, [data, load]);

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2.5 py-24 text-sm text-[#616161]">
                <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" aria-hidden />
                <span>Loading dashboard…</span>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="rounded-[16px] border border-red-200 bg-red-50 px-6 py-10 text-center">
                <p className="text-sm font-semibold text-red-800">{error || "Unable to load dashboard"}</p>
                <button
                    type="button"
                    onClick={() => void load()}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
                >
                    <RefreshCw className="h-4 w-4" aria-hidden />
                    <span>Try again</span>
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-3.5 sm:space-y-4">
            <DashboardHeroSlider slides={heroSlides} />

            {/* KPI Stats Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <Link
                            key={stat.title}
                            href={stat.href}
                            className="group rounded-[12px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-xs transition-all duration-200 hover:border-[#0078D4]/40 hover:shadow-md"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        {stat.title}
                                    </p>
                                    <p className="mt-1 mb-0.5 text-2xl sm:text-[26px] font-light tracking-tight text-[#1a1a1a]">
                                        {stat.value}
                                    </p>
                                    <p className="text-[11px] text-[#616161]">{stat.change}</p>
                                </div>
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#0078D4]/10 text-[#0078D4] transition-colors group-hover:bg-[#0078D4] group-hover:text-white">
                                    <Icon className="h-4 w-4" />
                                </div>
                            </div>
                            <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] font-medium text-[#0078D4]">
                                <span>Open module</span>
                                <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Executive Multi-Domain Analytics Hub */}
            <AdminAnalyticsHub
                data={data}
                loading={analyticsLoading}
                onDateFilterChange={handleDateFilterChange}
            />

            {/* Recent Employees & Departments */}
            <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-3">
                <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs lg:col-span-2">
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                        <div>
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                                Directory
                            </span>
                            <h2 className="text-base sm:text-lg font-normal text-[#1a1a1a] tracking-tight">Recent Employees</h2>
                        </div>
                        <Link
                            href="/admin-dashboard/employees"
                            className="text-xs font-medium text-[#0078D4] hover:underline"
                        >
                            View all &rarr;
                        </Link>
                    </div>
                    {data.recentEmployees.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-[#616161]">No employees yet.</p>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {data.recentEmployees.map((emp) => (
                                <Link
                                    key={emp.employeeId}
                                    href={emp.href}
                                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#F5F5F7]/70"
                                >
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#04163b] text-xs font-semibold text-white">
                                        {emp.profilePhotoUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={emp.profilePhotoUrl}
                                                alt={emp.fullName}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            emp.initials
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-[#1a1a1a]">{emp.fullName}</p>
                                        <p className="truncate text-xs text-[#616161]">
                                            {emp.designation} &middot; {emp.department}
                                        </p>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                            emp.status.toLowerCase() === "active"
                                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                                : "bg-amber-50 text-amber-700 border border-amber-200/70"
                                        }`}
                                    >
                                        {emp.status}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                        <div>
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                                Structure
                            </span>
                            <h2 className="text-base sm:text-lg font-normal text-[#1a1a1a] tracking-tight">Departments</h2>
                        </div>
                        <Link
                            href="/admin-dashboard/department"
                            className="text-xs font-medium text-[#0078D4] hover:underline"
                        >
                            Manage &rarr;
                        </Link>
                    </div>
                    {data.departments.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-[#616161]">No department data yet.</p>
                    ) : (
                        <div className="space-y-2.5 px-4 py-3.5">
                            {data.departments.map((dept) => (
                                <div key={dept.name}>
                                    <div className="mb-1 flex items-center justify-between">
                                        <span className="text-xs sm:text-sm font-medium text-[#262626]">{dept.name}</span>
                                        <span className="text-xs font-semibold text-[#616161]">{dept.count}</span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F5F5F7]">
                                        <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{
                                                width: `${(dept.count / maxDeptCount) * 100}%`,
                                                background: dept.color || "#0078D4",
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Actions & Recent Activity */}
            <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-2">
                <div className="rounded-[14px] border border-gray-200/80 bg-white p-4 shadow-xs">
                    <div className="mb-3">
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                            Shortcuts
                        </span>
                        <h2 className="text-base sm:text-lg font-normal text-[#1a1a1a] tracking-tight">Quick Actions</h2>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {quickActions.map((action) => {
                            const Icon = action.icon;
                            return (
                                <Link
                                    key={action.title}
                                    href={action.href}
                                    className="group flex flex-col items-center justify-center gap-1.5 rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-2.5 text-center transition-all duration-200 hover:bg-white hover:border-[#0078D4]/45 hover:shadow-xs"
                                >
                                    <div className="w-8 h-8 rounded-[8px] bg-white border border-gray-200/80 text-[#0078D4] group-hover:bg-[#0078D4] group-hover:text-white group-hover:border-[#0078D4] flex items-center justify-center transition-colors">
                                        <Icon className="w-4 h-4" />
                                    </div>
                                    <span className="text-[11px] sm:text-xs font-medium leading-tight text-[#262626] group-hover:text-[#0078D4] transition-colors">
                                        {action.title}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </div>

                <div className="rounded-[14px] border border-gray-200/80 bg-white p-4 shadow-xs">
                    <div className="mb-3">
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                            Audit Stream
                        </span>
                        <h2 className="text-base sm:text-lg font-normal text-[#1a1a1a] tracking-tight">Recent Activity</h2>
                    </div>
                    {data.recentActivity.length === 0 ? (
                        <p className="text-sm text-[#616161]">No recent activity.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {data.recentActivity.map((item, i) => {
                                const inner = (
                                    <>
                                        <div
                                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${activityDot[item.type] ?? activityDot.info}`}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs sm:text-sm font-medium text-[#1a1a1a]">{item.action}</p>
                                            <p className="mt-0.5 text-[11px] text-[#616161]">{item.timeLabel}</p>
                                        </div>
                                    </>
                                );

                                return item.href ? (
                                    <Link
                                        key={`${item.time}-${i}`}
                                        href={item.href}
                                        className="flex items-start gap-2.5 border-b border-gray-100 pb-2.5 last:border-0 last:pb-0 hover:text-[#0078D4] transition-colors"
                                    >
                                        {inner}
                                    </Link>
                                ) : (
                                    <div
                                        key={`${item.time}-${i}`}
                                        className="flex items-start gap-2.5 border-b border-gray-100 pb-2.5 last:border-0 last:pb-0"
                                    >
                                        {inner}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* HRMS Snapshot Strip */}
            <div className="relative overflow-hidden rounded-[14px] bg-[#04163b] p-4 text-white shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_50%,rgba(0,120,212,0.28),transparent_60%)]" />
                <div className="relative z-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block mb-0.5">
                            Pending Approvals &amp; Outreach
                        </span>
                        <h3 className="text-base font-light text-white tracking-tight">HRMS Snapshot</h3>
                        <p className="text-[11px] font-light text-white/70">Live queue counts from your database</p>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        <Link
                            href="/admin-dashboard/leave-request"
                            className="rounded-[10px] bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 px-3 py-2 text-center transition-colors"
                        >
                            <p className="text-lg font-light text-[#38bdf8]">{data.stats.pendingLeaveCount}</p>
                            <p className="text-[10px] text-white/70 mt-0.5">Pending leave</p>
                        </Link>
                        <Link
                            href="/admin-dashboard/expense-management"
                            className="rounded-[10px] bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 px-3 py-2 text-center transition-colors"
                        >
                            <p className="text-lg font-light text-[#38bdf8]">{data.stats.pendingExpenseCount}</p>
                            <p className="text-[10px] text-white/70 mt-0.5">Expense batches</p>
                        </Link>
                        <Link
                            href="/admin-dashboard/reports/newsletter"
                            className="rounded-[10px] bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 px-3 py-2 text-center transition-colors"
                        >
                            <p className="text-lg font-light text-[#38bdf8]">{data.stats.newsletterSubscribers}</p>
                            <p className="text-[10px] text-white/70 mt-0.5">Newsletter subs</p>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

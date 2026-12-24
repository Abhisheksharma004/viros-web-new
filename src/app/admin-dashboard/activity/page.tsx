"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    Activity,
    ArrowUpRight,
    Briefcase,
    Calendar,
    Clock,
    DollarSign,
    Filter,
    Mail,
    RefreshCw,
    Search,
    UserCheck,
    Users,
} from "lucide-react";
import Toast from "@/components/Toast";

type ActivityLogItem = {
    id: string;
    title: string;
    description: string;
    category: "Employees" | "Leave" | "Expenses" | "Work Entries" | "Newsletter";
    type: "success" | "warning" | "info";
    timestamp: string;
    dateLabel: string;
    timeLabel: string;
    actor: string;
    href?: string;
};

type ActivityStats = {
    total: number;
    employees: number;
    leaveAndExpenses: number;
    workEntries: number;
};

const CATEGORIES = ["All", "Employees", "Leave", "Expenses", "Work Entries", "Newsletter"] as const;

export default function ActivityLogPage() {
    const [activities, setActivities] = useState<ActivityLogItem[]>([]);
    const [stats, setStats] = useState<ActivityStats>({ total: 0, employees: 0, leaveAndExpenses: 0, workEntries: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("All");
    const [toastState, setToastState] = useState<{ message: string; type: "success" | "error" } | null>(null);

    const fetchActivityLogs = useCallback(async () => {
        try {
            setIsLoading(true);
            const params = new URLSearchParams();
            if (searchQuery.trim()) params.set("q", searchQuery.trim());
            if (selectedCategory !== "All") params.set("category", selectedCategory);

            const response = await fetch(`/api/admin/activity-log?${params.toString()}`, { cache: "no-store" });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load activity logs");
            }
            setActivities(Array.isArray(data.activities) ? data.activities : []);
            if (data.stats) {
                setStats(data.stats);
            }
        } catch (error) {
            console.error("Error loading activity logs:", error);
            const msg = error instanceof Error ? error.message : "Unable to load activity logs right now.";
            setToastState({ message: msg, type: "error" });
        } finally {
            setIsLoading(false);
        }
    }, [searchQuery, selectedCategory]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchActivityLogs();
        }, 250);
        return () => clearTimeout(timer);
    }, [fetchActivityLogs]);

    const getCategoryBadgeClass = (category: string) => {
        switch (category) {
            case "Employees":
                return "bg-blue-50 text-blue-700 border-blue-200";
            case "Leave":
                return "bg-amber-50 text-amber-700 border-amber-200";
            case "Expenses":
                return "bg-purple-50 text-purple-700 border-purple-200";
            case "Work Entries":
                return "bg-emerald-50 text-emerald-700 border-emerald-200";
            case "Newsletter":
                return "bg-cyan-50 text-cyan-700 border-cyan-200";
            default:
                return "bg-gray-50 text-gray-700 border-gray-200";
        }
    };

    const getCategoryIcon = (category: string) => {
        switch (category) {
            case "Employees":
                return <Users className="h-4 w-4 text-blue-600" />;
            case "Leave":
                return <Calendar className="h-4 w-4 text-amber-600" />;
            case "Expenses":
                return <DollarSign className="h-4 w-4 text-purple-600" />;
            case "Work Entries":
                return <Briefcase className="h-4 w-4 text-emerald-600" />;
            case "Newsletter":
                return <Mail className="h-4 w-4 text-cyan-600" />;
            default:
                return <Activity className="h-4 w-4 text-gray-600" />;
        }
    };

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Hero Header */}
            <section className="relative overflow-hidden rounded-[14px] border border-[#0078D4]/20 bg-[#04163b] px-4 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-2xl"
                    style={{
                        background:
                            "radial-gradient(circle, rgba(0,120,212,0.34) 0%, rgba(0,120,212,0) 72%)",
                    }}
                    aria-hidden
                />
                <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            <Activity className="h-3 w-3" aria-hidden />
                            Reports
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Activity Log Directory
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Real-time audit log of admin updates, employee additions, leave requests, expenses, and system activities.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchActivityLogs()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 sm:text-sm"
                            title="Refresh activities"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                    </div>
                </div>
            </section>

            {/* Summary Stat Cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Total Activities
                        </p>
                        <div className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0078D4]/10 text-[#0078D4]">
                            <Activity className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-[#242424]">{stats.total}</p>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Employee Events
                        </p>
                        <div className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-emerald-500/10 text-emerald-600">
                            <UserCheck className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{stats.employees}</p>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Leave & Expenses
                        </p>
                        <div className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-purple-500/10 text-purple-600">
                            <Calendar className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-purple-700">
                        {stats.leaveAndExpenses}
                    </p>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Work Logs
                        </p>
                        <div className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0078D4]/10 text-[#0078D4]">
                            <Briefcase className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-[#0078D4]">{stats.workEntries}</p>
                </div>
            </div>

            {/* Activity Table Card */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold text-[#242424]">Activity Records</p>
                            <p className="mt-0.5 text-xs text-[#616161]">
                                {isLoading
                                    ? "Loading activity logs..."
                                    : `Showing ${activities.length} activity item(s).`}
                            </p>
                        </div>

                        <div className="relative w-full sm:max-w-xs">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="text"
                                placeholder="Search activity logs..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        <div className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            <Filter className="h-3.5 w-3.5" />
                            <span>Filter:</span>
                        </div>
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                                    selectedCategory === cat
                                        ? "bg-[#0078D4] text-white shadow-xs"
                                        : "bg-[#F5F5F7] text-[#616161] hover:bg-gray-200/80 hover:text-[#242424]"
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200/80">
                        <thead className="bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Category
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Activity Title & Details
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Actor
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Timestamp
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Action
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {isLoading && (
                                <tr>
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={5}>
                                        <div className="inline-flex items-center gap-2">
                                            <RefreshCw className="h-4 w-4 animate-spin text-[#0078D4]" />
                                            <span>Loading activity logs…</span>
                                        </div>
                                    </td>
                                </tr>
                            )}

                            {!isLoading && activities.length === 0 && (
                                <tr>
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={5}>
                                        No activity logs found.
                                    </td>
                                </tr>
                            )}

                            {!isLoading &&
                                activities.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getCategoryBadgeClass(
                                                    item.category
                                                )}`}
                                            >
                                                {getCategoryIcon(item.category)}
                                                <span>{item.category}</span>
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-semibold text-[#242424]">{item.title}</p>
                                            <p className="mt-0.5 text-xs text-[#616161]">{item.description}</p>
                                        </td>
                                        <td className="px-4 py-3 text-sm font-medium text-[#242424]">
                                            {item.actor || "System"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1.5 text-xs text-[#616161]">
                                                <Clock className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                                                <span>{item.timeLabel}</span>
                                            </div>
                                            <p className="mt-0.5 text-[11px] text-gray-400">{item.dateLabel}</p>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            {item.href ? (
                                                <Link
                                                    href={item.href}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#616161] transition hover:border-[#0078D4] hover:bg-[#0078D4] hover:text-white"
                                                    title="View related page"
                                                    aria-label="View related page"
                                                >
                                                    <ArrowUpRight className="h-4 w-4" />
                                                </Link>
                                            ) : (
                                                <span className="text-xs text-gray-400">—</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Toast Notification */}
            {toastState && (
                <Toast
                    message={toastState.message}
                    type={toastState.type}
                    onClose={() => setToastState(null)}
                />
            )}
        </div>
    );
}

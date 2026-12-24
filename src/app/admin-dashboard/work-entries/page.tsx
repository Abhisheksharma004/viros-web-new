"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Clock,
    Eye,
    Loader2,
    RefreshCw,
    Search,
    Users,
    X,
} from "lucide-react";
import type { AdminWorkEntrySummary, EmployeeWorkEntryRow, WorkStatus } from "@/lib/employeeWorkShared";

type EmployeeOption = {
    employee_id: string;
    full_name: string;
    department: string | null;
};

type WorkEntriesPayload = {
    entries?: EmployeeWorkEntryRow[];
    summary?: AdminWorkEntrySummary;
    message?: string;
};

const TH =
    "whitespace-nowrap px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161] bg-[#F5F5F7]/80 border-b border-gray-200/80";
const TH_CENTER = `${TH} text-center`;
const TD = "px-4 py-3 align-top text-sm text-[#242424]";
const TD_MUTED = "text-[#616161]";

function formatDateTime(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function WorkEntryViewModal({
    entry,
    onClose,
}: {
    entry: EmployeeWorkEntryRow;
    onClose: () => void;
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4 sm:py-6">
            <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={onClose} />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="work-entry-view-title"
                className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-[min(90vh,720px)] sm:rounded-[16px]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            Work Entry
                        </p>
                        <h3 id="work-entry-view-title" className="mt-0.5 text-lg font-light tracking-tight text-white">
                            Work entry details
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-300">
                            {formatDisplayDate(entry.work_date)} · #{entry.id}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                        aria-label="Close"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Employee</p>
                            <p className="mt-1 text-sm font-semibold text-[#242424]">
                                {entry.employee_name || "—"}
                            </p>
                            <p className="text-xs text-[#616161]">{entry.employee_id}</p>
                        </div>
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Status</p>
                            <p className="mt-1">
                                <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusBadgeClass(entry.status)}`}
                                >
                                    {entry.status}
                                </span>
                            </p>
                        </div>
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Date</p>
                            <p className="mt-1 text-sm font-semibold text-[#242424]">
                                {formatDisplayDate(entry.work_date)}
                            </p>
                        </div>
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Duration</p>
                            <p className="mt-1 text-sm font-semibold text-[#242424]">{entry.duration || "—"}</p>
                        </div>
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5 sm:col-span-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Task</p>
                            <p className="mt-1 text-sm font-semibold text-[#242424]">{entry.task}</p>
                        </div>
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5 sm:col-span-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Activity</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-[#242424]">
                                {entry.activity}
                            </p>
                        </div>
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5 sm:col-span-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Remark</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-[#242424]">
                                {entry.remark || "—"}
                            </p>
                        </div>
                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3.5 py-2.5 sm:col-span-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Submitted</p>
                            <p className="mt-1 text-sm font-semibold text-[#242424]">
                                {formatDateTime(entry.created_at)}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="flex shrink-0 justify-end border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex w-full items-center justify-center rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:w-auto sm:text-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

function currentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(month: string, delta: number) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(month: string) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function formatDisplayDate(iso: string) {
    const d = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function statusBadgeClass(status: WorkStatus): string {
    switch (status) {
        case "Completed":
            return "bg-emerald-100 text-emerald-900 ring-emerald-600/20";
        case "In Progress":
            return "bg-blue-100 text-blue-900 ring-blue-600/20";
        case "Pending":
            return "bg-amber-100 text-amber-900 ring-amber-600/20";
        case "On Hold":
            return "bg-gray-100 text-gray-700 ring-gray-300";
        default:
            return "bg-gray-100 text-gray-700 ring-gray-300";
    }
}

const EMPTY_SUMMARY: AdminWorkEntrySummary = {
    total: 0,
    inProgress: 0,
    completed: 0,
    employeeCount: 0,
};

function AdminWorkEntriesPageInner() {
    const searchParams = useSearchParams();
    const [month, setMonth] = useState(() => {
        const fromUrl = searchParams.get("month");
        return fromUrl && /^\d{4}-\d{2}$/.test(fromUrl) ? fromUrl : currentMonth();
    });
    const [employeeFilter, setEmployeeFilter] = useState(() => searchParams.get("employeeId")?.trim() ?? "");
    const [query, setQuery] = useState("");
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [entries, setEntries] = useState<EmployeeWorkEntryRow[]>([]);
    const [summary, setSummary] = useState<AdminWorkEntrySummary>(EMPTY_SUMMARY);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [viewEntry, setViewEntry] = useState<EmployeeWorkEntryRow | null>(null);

    const monthLabel = useMemo(() => formatMonthLabel(month), [month]);

    useEffect(() => {
        void (async () => {
            try {
                const resp = await fetch("/api/admin/employees", { cache: "no-store" });
                const data = (await resp.json().catch(() => [])) as EmployeeOption[];
                if (resp.ok && Array.isArray(data)) {
                    setEmployees(data);
                }
            } catch {
                // Employee filter still works without dropdown options.
            }
        })();
    }, []);

    const loadEntries = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const params = new URLSearchParams();
            params.set("month", month);
            params.set("limit", "500");
            if (employeeFilter.trim()) params.set("employeeId", employeeFilter.trim());
            if (query.trim()) params.set("q", query.trim());

            const resp = await fetch(`/api/admin/work-entries?${params.toString()}`, { cache: "no-store" });
            const data = (await resp.json().catch(() => ({}))) as WorkEntriesPayload;
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load work entries");
            }
            setEntries(Array.isArray(data.entries) ? data.entries : []);
            setSummary(data.summary ?? EMPTY_SUMMARY);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to load work entries");
            setEntries([]);
            setSummary(EMPTY_SUMMARY);
        } finally {
            setLoading(false);
        }
    }, [month, employeeFilter, query]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadEntries();
        }, 0);
        return () => clearTimeout(timer);
    }, [loadEntries]);

    const stats = [
        {
            label: "Total entries",
            value: summary.total,
            tone: "text-[#242424]",
            iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
            Icon: ClipboardList,
        },
        {
            label: "Employees",
            value: summary.employeeCount,
            tone: "text-indigo-700",
            iconBg: "bg-indigo-500/10 text-indigo-600",
            Icon: Users,
        },
        {
            label: "In progress",
            value: summary.inProgress,
            tone: "text-[#0078D4]",
            iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
            Icon: Clock,
        },
        {
            label: "Completed",
            value: summary.completed,
            tone: "text-emerald-700",
            iconBg: "bg-emerald-500/10 text-emerald-600",
            Icon: CheckCircle2,
        },
    ];

    return (
        <div className="space-y-3.5 sm:space-y-4">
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
                            <ClipboardList className="h-3 w-3" aria-hidden />
                            Work Management
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Employee Work Reports
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Review daily work logs, task durations, statuses, and remarks submitted by employees.
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void loadEntries()}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-60 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${loading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {stats.map(({ label, value, tone, iconBg, Icon }) => (
                    <div
                        key={label}
                        className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4"
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                {label}
                            </p>
                            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] ${iconBg}`}>
                                <Icon className="h-4 w-4" aria-hidden />
                            </span>
                        </div>
                        <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${tone}`}>
                            {loading ? "—" : value}
                        </p>
                    </div>
                ))}
            </div>

            {error ? (
                <div className="flex flex-col gap-3 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => void loadEntries()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-4 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-200"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                    </button>
                </div>
            ) : null}

            <section className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="border-b border-gray-200/80 px-4 py-3.5">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-[#242424]">Employee work entries</h2>
                            <p className="mt-0.5 text-xs text-[#616161]">
                                Daily work logs submitted by employees for {monthLabel}
                            </p>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-3">
                            <div className="flex items-center gap-1 rounded-[10px] border border-gray-300 bg-[#F5F5F7]/70 p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setMonth((m) => shiftMonth(m, -1))}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-white hover:text-[#242424]"
                                    aria-label="Previous month"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <span className="flex min-w-0 flex-1 items-center justify-center gap-1.5 text-xs font-semibold text-[#242424] sm:text-sm">
                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0078D4]" aria-hidden />
                                    <span className="truncate">{monthLabel}</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setMonth((m) => shiftMonth(m, 1))}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-white hover:text-[#242424]"
                                    aria-label="Next month"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>

                            <select
                                value={employeeFilter}
                                onChange={(e) => setEmployeeFilter(e.target.value)}
                                className="h-9 min-w-0 rounded-[10px] border border-gray-300 bg-white px-3 text-xs font-medium text-[#242424] outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                                aria-label="Filter by employee"
                            >
                                <option value="">All employees</option>
                                {employees.map((emp) => (
                                    <option key={emp.employee_id} value={emp.employee_id}>
                                        {emp.full_name} ({emp.employee_id})
                                    </option>
                                ))}
                            </select>

                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search task, activity…"
                                    className="h-9 w-full rounded-[10px] border border-gray-300 bg-white pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[960px] text-left">
                        <thead>
                            <tr>
                                <th className={TH}>Date</th>
                                <th className={TH}>Employee</th>
                                <th className={TH}>Task</th>
                                <th className={TH}>Activity</th>
                                <th className={TH}>Duration</th>
                                <th className={TH}>Status</th>
                                <th className={TH}>Remark</th>
                                <th className={TH_CENTER}>Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className={`${TD} py-12 text-center ${TD_MUTED}`}>
                                        <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#0078D4]" />
                                    </td>
                                </tr>
                            ) : entries.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className={`${TD} py-12 text-center ${TD_MUTED}`}>
                                        No work entries for {monthLabel}
                                        {employeeFilter ? " for this employee" : ""}.
                                    </td>
                                </tr>
                            ) : (
                                entries.map((row) => (
                                    <tr
                                        key={row.id}
                                        className="transition-colors hover:bg-[#F5F5F7]/60"
                                    >
                                        <td className={`${TD} whitespace-nowrap font-medium`}>
                                            {formatDisplayDate(row.work_date)}
                                        </td>
                                        <td className={TD}>
                                            <Link
                                                href={`/admin-dashboard/attendance?tab=employee&employeeId=${encodeURIComponent(row.employee_id)}&month=${month}`}
                                                className="font-semibold text-[#0078D4] hover:underline"
                                            >
                                                {row.employee_name || row.employee_id}
                                            </Link>
                                            <p className="text-xs text-[#616161]">{row.employee_id}</p>
                                        </td>
                                        <td className={`${TD} font-semibold text-[#242424]`}>{row.task}</td>
                                        <td className={`${TD} max-w-xs`}>
                                            <p className="line-clamp-2 text-[#616161]">{row.activity}</p>
                                        </td>
                                        <td className={`${TD} whitespace-nowrap text-[#616161]`}>{row.duration || "—"}</td>
                                        <td className={TD}>
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusBadgeClass(row.status)}`}
                                            >
                                                {row.status}
                                            </span>
                                        </td>
                                        <td className={`${TD} max-w-[160px] truncate text-[#616161]`}>{row.remark || "—"}</td>
                                        <td className={`${TD} text-center`}>
                                            <button
                                                type="button"
                                                onClick={() => setViewEntry(row)}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                title="View"
                                                aria-label="View work entry"
                                            >
                                                <Eye className="h-4 w-4" aria-hidden />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="divide-y divide-gray-100 md:hidden">
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" />
                        </div>
                    ) : entries.length === 0 ? (
                        <p className="px-4 py-12 text-center text-sm text-[#616161]">
                            No work entries for {monthLabel}.
                        </p>
                    ) : (
                        entries.map((row) => (
                            <article key={row.id} className="space-y-2 px-4 py-3.5">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                                            {formatDisplayDate(row.work_date)}
                                        </p>
                                        <Link
                                            href={`/admin-dashboard/attendance?tab=employee&employeeId=${encodeURIComponent(row.employee_id)}&month=${month}`}
                                            className="text-sm font-semibold text-[#242424] hover:text-[#0078D4] hover:underline"
                                        >
                                            {row.employee_name || row.employee_id}
                                        </Link>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusBadgeClass(row.status)}`}
                                    >
                                        {row.status}
                                    </span>
                                </div>
                                <p className="text-sm font-semibold text-[#242424]">{row.task}</p>
                                <p className="text-xs text-[#616161]">{row.activity}</p>
                                <p className="text-xs text-[#616161]">
                                    {row.duration || "—"}
                                    {row.remark ? ` · ${row.remark}` : ""}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setViewEntry(row)}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0078D4]/25 bg-[#0078D4]/5 px-3 py-1.5 text-xs font-semibold text-[#0078D4] transition hover:bg-[#0078D4]/10"
                                >
                                    <Eye className="h-3.5 w-3.5" aria-hidden />
                                    View
                                </button>
                            </article>
                        ))
                    )}
                </div>

                <p className="border-t border-gray-200/80 bg-[#F5F5F7]/70 px-4 py-2.5 text-xs text-[#616161]">
                    {entries.length} entr{entries.length === 1 ? "y" : "ies"} for {monthLabel}
                </p>
            </section>

            {viewEntry ? (
                <WorkEntryViewModal entry={viewEntry} onClose={() => setViewEntry(null)} />
            ) : null}
        </div>
    );
}

export default function AdminWorkEntriesPage() {
    return (
        <Suspense fallback={null}>
            <AdminWorkEntriesPageInner />
        </Suspense>
    );
}

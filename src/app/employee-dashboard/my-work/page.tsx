"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    Trash2,
} from "lucide-react";
import AddWorkEntryModal, { type WorkFormValues } from "@/components/employee-dashboard/AddWorkEntryModal";
import type { EmployeeWorkEntryRow, WorkEntrySummary, WorkStatus } from "@/lib/employeeWorkShared";

type WorkEntriesPayload = {
    entries?: EmployeeWorkEntryRow[];
    summary?: WorkEntrySummary;
    totalCount?: number;
    message?: string;
};

function getTodayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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

function formatMonthShort(month: string) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function statusBadgeClass(status: WorkStatus): string {
    switch (status) {
        case "Completed":
            return "bg-emerald-50 text-emerald-800 ring-emerald-600/15";
        case "In Progress":
            return "bg-blue-50 text-blue-800 ring-blue-600/15";
        case "Pending":
            return "bg-amber-50 text-amber-800 ring-amber-600/15";
        case "On Hold":
            return "bg-gray-100 text-gray-700 ring-gray-200";
        default:
            return "bg-gray-100 text-gray-700 ring-gray-200";
    }
}

function formatDisplayDate(iso: string): string {
    if (!iso) return "—";
    const d = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

const EMPTY_SUMMARY: WorkEntrySummary = { total: 0, inProgress: 0, completed: 0 };

export default function MyWorkPage() {
    const [month, setMonth] = useState(() => getTodayIso().slice(0, 7));
    const [entries, setEntries] = useState<EmployeeWorkEntryRow[]>([]);
    const [summary, setSummary] = useState<WorkEntrySummary>(EMPTY_SUMMARY);
    const [totalCount, setTotalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<EmployeeWorkEntryRow | null>(null);

    const monthLabel = useMemo(() => formatMonthLabel(month), [month]);
    const monthShortLabel = useMemo(() => formatMonthShort(month), [month]);

    const loadEntries = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const response = await fetch(
                `/api/employee/work-entries?month=${encodeURIComponent(month)}&limit=200`,
                { cache: "no-store" },
            );
            const data = (await response.json().catch(() => ({}))) as WorkEntriesPayload;

            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load work entries");
            }

            setEntries(Array.isArray(data.entries) ? data.entries : []);
            setSummary(data.summary ?? EMPTY_SUMMARY);
            setTotalCount(typeof data.totalCount === "number" ? data.totalCount : 0);
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Failed to load work entries");
            setEntries([]);
            setSummary(EMPTY_SUMMARY);
        } finally {
            setIsLoading(false);
        }
    }, [month]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadEntries();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadEntries]);

    const stats = [
        {
            label: "Total entries",
            value: String(summary.total),
            tone: "text-[#0078D4]",
            dot: "bg-[#0078D4]",
        },
        {
            label: "In progress",
            value: String(summary.inProgress),
            tone: "text-amber-700",
            dot: "bg-amber-500",
        },
        {
            label: "Completed",
            value: String(summary.completed),
            tone: "text-emerald-700",
            dot: "bg-emerald-500",
        },
    ];

    const handleAddEntry = async (form: WorkFormValues) => {
        const response = await fetch("/api/employee/work-entries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                work_date: form.workDate,
                task: form.task,
                activity: form.activity,
                duration: form.duration,
                status: form.status,
                remark: form.remark,
            }),
        });

        const data = (await response.json().catch(() => ({}))) as WorkEntriesPayload & {
            entry?: EmployeeWorkEntryRow;
        };

        if (!response.ok) {
            throw new Error(typeof data.message === "string" ? data.message : "Failed to save work entry");
        }

        const entryMonthValue = form.workDate.slice(0, 7);
        if (entryMonthValue !== month) {
            setMonth(entryMonthValue);
        } else {
            await loadEntries();
        }
    };

    const handleUpdateEntry = async (form: WorkFormValues) => {
        if (!editingEntry) return;

        const response = await fetch(`/api/employee/work-entries/${editingEntry.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                work_date: form.workDate,
                task: form.task,
                activity: form.activity,
                duration: form.duration,
                status: form.status,
                remark: form.remark,
            }),
        });

        const data = (await response.json().catch(() => ({}))) as WorkEntriesPayload & {
            entry?: EmployeeWorkEntryRow;
        };

        if (!response.ok) {
            throw new Error(typeof data.message === "string" ? data.message : "Failed to update work entry");
        }

        const entryMonthValue = form.workDate.slice(0, 7);
        if (entryMonthValue !== month) {
            setMonth(entryMonthValue);
        } else {
            if (data.summary) {
                setSummary(data.summary);
            }
            await loadEntries();
        }
    };

    const handleFormSubmit = async (form: WorkFormValues) => {
        if (editingEntry) {
            await handleUpdateEntry(form);
        } else {
            await handleAddEntry(form);
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm("Remove this work entry?")) return;

        const response = await fetch(`/api/employee/work-entries/${id}`, { method: "DELETE" });
        const data = (await response.json().catch(() => ({}))) as WorkEntriesPayload;

        if (!response.ok) {
            window.alert(typeof data.message === "string" ? data.message : "Failed to delete work entry");
            return;
        }

        if (data.summary) {
            setSummary(data.summary);
        }
        await loadEntries();
    };

    const openAddModal = () => {
        setEditingEntry(null);
        setModalOpen(true);
    };

    const openEditModal = (row: EmployeeWorkEntryRow) => {
        setEditingEntry(row);
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingEntry(null);
    };

    const hasAnyEntries = totalCount > 0;
    const hasMonthEntries = entries.length > 0;

    return (
        <>
            <div className="w-full space-y-2.5 sm:space-y-3">
                {/* Fluent Dark Navy Hero */}
                <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-3.5 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                    <div
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                        aria-hidden
                    />
                    <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <span className="inline-flex items-center rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                Daily Activity
                            </span>
                            <h2 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                                My Work Log
                            </h2>
                            <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                                Log daily tasks, client visits, duration, and completion progress.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={openAddModal}
                            className="inline-flex w-fit items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition cursor-pointer shrink-0"
                        >
                            <Plus className="h-4 w-4" aria-hidden />
                            <span>Add work entry</span>
                        </button>
                    </div>
                </div>

                {loadError ? (
                    <div className="flex flex-col gap-3 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
                        <span>{loadError}</span>
                        <button
                            type="button"
                            onClick={() => void loadEntries()}
                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[6px] bg-red-100 px-4 py-2 text-xs font-semibold text-red-800 touch-manipulation cursor-pointer"
                        >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                            Retry
                        </button>
                    </div>
                ) : null}

                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                    {stats.map((item) => (
                        <div
                            key={item.label}
                            className="min-w-0 rounded-[8px] border border-gray-200/80 bg-white p-2.5 shadow-xs sm:p-3.5"
                        >
                            <div className="flex items-center justify-between gap-1.5">
                                <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#616161] sm:text-[11px]">
                                    {item.label}
                                </p>
                                <span className={`h-2 w-2 shrink-0 rounded-full ${item.dot}`} />
                            </div>
                            <p
                                className={`mt-1.5 text-xl font-bold leading-none tabular-nums sm:text-2xl ${item.tone}`}
                            >
                                {isLoading ? "—" : item.value}
                            </p>
                        </div>
                    ))}
                </div>

                <section className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                    <div className="border-b border-gray-100 px-3 py-2.5 sm:px-4 sm:py-3">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                    <ClipboardList className="h-4 w-4" aria-hidden />
                                </span>
                                <div className="min-w-0">
                                    <h2 className="text-sm font-semibold text-[#1a1a1a] sm:text-base">
                                        Work entries ({entries.length}{hasAnyEntries ? `/${totalCount}` : ""})
                                    </h2>
                                    <p className="truncate text-xs text-[#616161]">
                                        Track daily tasks, activities, and progress
                                    </p>
                                </div>
                            </div>

                            <div className="flex w-full items-center gap-1 rounded-[6px] border border-gray-200/80 bg-[#F5F5F7] p-1 sm:w-auto sm:min-w-[260px]">
                                <button
                                    type="button"
                                    onClick={() => setMonth((m) => shiftMonth(m, -1))}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[#262626] touch-manipulation transition hover:bg-white cursor-pointer"
                                    aria-label="Previous month"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <span className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-2 text-xs font-semibold text-[#1a1a1a] sm:text-sm">
                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0078D4]" aria-hidden />
                                    <span className="truncate sm:hidden">{monthShortLabel}</span>
                                    <span className="hidden truncate sm:inline">{monthLabel}</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setMonth((m) => shiftMonth(m, 1))}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[#262626] touch-manipulation transition hover:bg-white cursor-pointer"
                                    aria-label="Next month"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="p-3 sm:p-4">
                        {isLoading ? (
                            <div className="flex min-h-[12rem] flex-col items-center justify-center gap-2 py-10 text-sm text-[#616161]">
                                <Loader2 className="h-7 w-7 animate-spin text-[#0078D4]" aria-hidden />
                                Loading work entries…
                            </div>
                        ) : !hasAnyEntries ? (
                            <div className="flex flex-col items-center justify-center gap-3 px-2 py-12 text-center">
                                <ClipboardList className="h-10 w-10 text-gray-300" aria-hidden />
                                <p className="text-sm font-medium text-[#1a1a1a]">No work entries yet.</p>
                                <p className="max-w-sm text-xs text-[#616161]">
                                    Log what you worked on each day — task, activity, duration, and status.
                                </p>
                                <button
                                    type="button"
                                    onClick={openAddModal}
                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[6px] border border-[#0078D4]/30 bg-[#0078D4]/[0.06] px-4 py-2 text-sm font-semibold text-[#0078D4] transition hover:bg-[#0078D4]/[0.12] cursor-pointer"
                                >
                                    <Plus className="h-4 w-4" aria-hidden />
                                    Add your first entry
                                </button>
                            </div>
                        ) : !hasMonthEntries ? (
                            <div className="flex flex-col items-center justify-center gap-3 px-2 py-12 text-center">
                                <ClipboardList className="h-10 w-10 text-gray-300" aria-hidden />
                                <p className="text-sm font-medium text-[#1a1a1a]">
                                    No work entries for {monthLabel}
                                </p>
                                <p className="max-w-sm text-xs text-[#616161]">
                                    Use the arrows to browse other months, or add an entry for this month.
                                </p>
                                <button
                                    type="button"
                                    onClick={openAddModal}
                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[6px] border border-[#0078D4]/30 bg-[#0078D4]/[0.06] px-4 py-2 text-sm font-semibold text-[#0078D4] transition hover:bg-[#0078D4]/[0.12] cursor-pointer"
                                >
                                    <Plus className="h-4 w-4" aria-hidden />
                                    Add entry for {monthShortLabel}
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="space-y-2.5 md:hidden">
                                    {entries.map((row) => (
                                        <article
                                            key={row.id}
                                            className="flex flex-col rounded-[8px] border border-gray-200/80 bg-white shadow-2xs"
                                        >
                                            <div className="flex flex-col gap-2.5 p-3.5 pb-2.5">
                                                <div className="flex items-start justify-between gap-2.5">
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                                                            {formatDisplayDate(row.work_date)}
                                                        </p>
                                                        <h3 className="mt-1 line-clamp-2 text-sm sm:text-base font-semibold leading-snug text-[#1a1a1a]">
                                                            {row.task}
                                                        </h3>
                                                    </div>
                                                    <span
                                                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${statusBadgeClass(row.status)}`}
                                                    >
                                                        {row.status}
                                                    </span>
                                                </div>
                                                <p className="line-clamp-3 text-xs sm:text-sm text-[#262626]">{row.activity}</p>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 border-t border-gray-100 px-3.5 pb-3 pt-2.5">
                                                <div className="min-w-0 text-xs">
                                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                        Duration
                                                    </p>
                                                    <p className="font-medium text-[#1a1a1a]">
                                                        {row.duration || "—"}
                                                    </p>
                                                    {row.remark ? (
                                                        <p className="mt-0.5 truncate text-[11px] text-[#616161]">
                                                            {row.remark}
                                                        </p>
                                                    ) : null}
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(row)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-gray-200 text-[#262626] hover:border-[#0078D4]/40 hover:text-[#0078D4] touch-manipulation cursor-pointer"
                                                        aria-label="Edit entry"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDelete(row.id)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-red-200 text-red-600 hover:bg-red-50 touch-manipulation cursor-pointer"
                                                        aria-label="Remove entry"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>

                                <div className="-mx-5 -my-5 hidden overflow-x-auto md:block">
                                    <table className="min-w-full">
                                        <thead className="border-b border-gray-200 bg-[#F5F5F7]">
                                            <tr>
                                                <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Date
                                                </th>
                                                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Task
                                                </th>
                                                <th className="min-w-[200px] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Activity
                                                </th>
                                                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Duration
                                                </th>
                                                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Status
                                                </th>
                                                <th className="min-w-[120px] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Remark
                                                </th>
                                                <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Action
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {entries.map((row) => (
                                                <tr
                                                    key={row.id}
                                                    className="transition-colors hover:bg-[#0078D4]/[0.04]"
                                                >
                                                    <td className="whitespace-nowrap px-5 py-3.5 text-sm text-[#262626]">
                                                        {formatDisplayDate(row.work_date)}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-sm font-semibold text-[#1a1a1a]">
                                                        {row.task}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-sm text-[#262626]">
                                                        {row.activity}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3.5 text-sm text-[#262626]">
                                                        {row.duration || "—"}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <span
                                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusBadgeClass(row.status)}`}
                                                        >
                                                            {row.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-sm text-[#616161]">
                                                        {row.remark || "—"}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-right">
                                                        <div className="inline-flex items-center justify-end gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(row)}
                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-gray-200 bg-white text-[#262626] transition hover:border-[#0078D4]/40 hover:text-[#0078D4] cursor-pointer"
                                                                title="Edit"
                                                                aria-label="Edit entry"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => void handleDelete(row.id)}
                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 cursor-pointer"
                                                                title="Remove"
                                                                aria-label="Remove entry"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>
                </section>
            </div>

            <button
                type="button"
                onClick={openAddModal}
                className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] right-4 z-40 inline-flex h-13 w-13 items-center justify-center rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-white shadow-lg touch-manipulation transition active:scale-95 sm:hidden cursor-pointer"
                aria-label="Add work entry"
            >
                <Plus className="h-6 w-6" aria-hidden />
            </button>

            <AddWorkEntryModal
                open={modalOpen}
                onClose={closeModal}
                onSubmit={handleFormSubmit}
                month={month}
                editingEntry={editingEntry}
            />
        </>
    );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronRight, Clock, Eye, Loader2, Pencil, Search, X } from "lucide-react";
import {
    EMPLOYEE_TASK_STATUSES,
    PRIORITY_FILTERS,
    STATUS_FILTERS,
    formatAssignDate,
    formatAssignedByLabel,
    formatRemarkDateTime,
    formatTaskDate,
    getPriorityStyles,
    getStatusLabel,
    getStatusStyles,
    type PriorityFilter,
    type StatusFilter,
    type TaskRow,
    type TaskStatus,
} from "@/lib/adminTaskUiShared";

const fluentInputClass =
    "h-10 w-full rounded-[6px] border border-gray-200 bg-white px-3 text-sm text-[#1a1a1a] outline-none placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20 transition-colors";
const fluentSelectClass = fluentInputClass;
const fluentLabelClass = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]";
const textareaClass =
    "w-full min-h-[100px] resize-y rounded-[6px] border border-gray-200 bg-white px-3 py-2.5 text-sm text-[#1a1a1a] outline-none placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20 transition-colors";

type ModalMode = "view" | "update" | null;
type TasksPageVariant = "my" | "history";

function employeeEditableStatus(status: TaskStatus): TaskStatus {
    if (status === "pending" || status === "in-progress" || status === "completed") {
        return status;
    }
    return "pending";
}

function isTeamTask(task: TaskRow): boolean {
    return (task.assignees?.length ?? 0) > 1;
}

function canEmployeeUpdateTask(task: TaskRow): boolean {
    return task.status !== "completed";
}

function assigneeSummary(task: TaskRow): string {
    if (task.assignees?.length) {
        return task.assignees.map((a) => a.full_name).join(", ");
    }
    return task.assignee && task.assignee !== "—" ? task.assignee : "—";
}

function TaskCard({
    task,
    onView,
    onUpdate,
}: {
    task: TaskRow;
    onView: (task: TaskRow) => void;
    onUpdate: (task: TaskRow) => void;
}) {
    return (
        <div className="flex w-full flex-col gap-3 rounded-[8px] border border-gray-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <button
                type="button"
                onClick={() => onView(task)}
                className="flex cursor-pointer flex-col gap-2.5 text-left"
            >
                <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                            {task.id}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#616161]">
                            Assigned {formatAssignDate(task.assignDate)}
                            {" · "}
                            By {formatAssignedByLabel(task.assignedBy)}
                        </p>
                        <h3 className="mt-1.5 line-clamp-2 text-sm sm:text-base font-semibold text-[#1a1a1a]">
                            {task.title}
                        </h3>
                        {task.description ? (
                            <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-[#616161]">{task.description}</p>
                        ) : null}
                    </div>
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#616161]" aria-hidden />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${getPriorityStyles(task.priority)}`}
                    >
                        {task.priority}
                    </span>
                    <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusStyles(task.status)}`}
                    >
                        {getStatusLabel(task.status)}
                    </span>
                    {isTeamTask(task) ? (
                        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                            Team
                        </span>
                    ) : null}
                    {(task.remarks?.length ?? 0) > 0 ? (
                        <span className="inline-flex rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-medium text-[#616161]">
                            {task.remarks!.length} remark{task.remarks!.length === 1 ? "" : "s"}
                        </span>
                    ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-2.5 text-xs">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                            Due date
                        </p>
                        <p
                            className={`mt-0.5 font-semibold ${
                                task.isOverdue ? "text-red-600" : "text-[#1a1a1a]"
                            }`}
                        >
                            {formatTaskDate(task.dueDate)}
                        </p>
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                            Assigned to
                        </p>
                        <p className="mt-0.5 line-clamp-2 font-medium text-[#262626]">
                            {assigneeSummary(task)}
                        </p>
                    </div>
                </div>
            </button>

            {canEmployeeUpdateTask(task) ? (
                <button
                    type="button"
                    onClick={() => onUpdate(task)}
                    className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] text-xs sm:text-sm font-semibold text-white shadow-xs transition active:scale-[0.98]"
                >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    Update progress
                </button>
            ) : null}
        </div>
    );
}

export default function EmployeeTasksPageContent({ variant = "my" }: { variant?: TasksPageVariant }) {
    const isHistory = variant === "history";
    const [tasks, setTasks] = useState<TaskRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
    const [modalMode, setModalMode] = useState<ModalMode>(null);
    const [viewTask, setViewTask] = useState<TaskRow | null>(null);
    const [editStatus, setEditStatus] = useState<TaskStatus>("pending");
    const [editRemark, setEditRemark] = useState("");
    const [saveLoading, setSaveLoading] = useState(false);
    const [saveError, setSaveError] = useState("");

    const loadTasks = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const resp = await fetch("/api/employee/tasks", { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                const detail =
                    typeof data.error === "string"
                        ? data.error
                        : typeof data.message === "string"
                          ? data.message
                          : "Failed to load tasks";
                throw new Error(detail);
            }
            setTasks(Array.isArray(data.tasks) ? (data.tasks as TaskRow[]) : []);
        } catch (err) {
            console.error("Error loading employee tasks:", err);
            setError(err instanceof Error ? err.message : "Failed to load tasks");
            setTasks([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadTasks();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadTasks]);

    const scopedTasks = useMemo(() => {
        if (isHistory) return tasks.filter((t) => t.status === "completed");
        return tasks.filter((t) => t.status !== "completed");
    }, [tasks, isHistory]);

    const filteredTasks = useMemo(() => {
        const q = search.trim().toLowerCase();
        return scopedTasks.filter((task) => {
            if (!isHistory) {
                if (statusFilter === "overdue") {
                    if (!task.isOverdue) return false;
                } else if (statusFilter !== "all" && task.status !== statusFilter) {
                    return false;
                }
            }
            if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
            if (!q) return true;
            const assigneeText = assigneeSummary(task).toLowerCase();
            return (
                task.id.toLowerCase().includes(q) ||
                task.title.toLowerCase().includes(q) ||
                task.description.toLowerCase().includes(q) ||
                assigneeText.includes(q)
            );
        });
    }, [scopedTasks, search, statusFilter, priorityFilter, isHistory]);

    const stats = useMemo(() => {
        if (isHistory) {
            return [
                {
                    label: "Completed",
                    value: String(scopedTasks.length),
                    tone: "text-emerald-700",
                    dot: "bg-emerald-500",
                },
                {
                    label: "Team Task",
                    value: String(scopedTasks.filter((t) => isTeamTask(t)).length),
                    tone: "text-indigo-700",
                    dot: "bg-indigo-500",
                },
                {
                    label: "With Remarks",
                    value: String(scopedTasks.filter((t) => (t.remarks?.length ?? 0) > 0).length),
                    tone: "text-[#0078D4]",
                    dot: "bg-[#0078D4]",
                },
                {
                    label: "High Priority",
                    value: String(scopedTasks.filter((t) => t.priority === "high").length),
                    tone: "text-red-600",
                    dot: "bg-red-500",
                },
                {
                    label: "Medium",
                    value: String(scopedTasks.filter((t) => t.priority === "medium").length),
                    tone: "text-amber-700",
                    dot: "bg-amber-500",
                },
                {
                    label: "Low",
                    value: String(scopedTasks.filter((t) => t.priority === "low").length),
                    tone: "text-[#616161]",
                    dot: "bg-gray-400",
                },
            ];
        }
        return [
            {
                label: "Active",
                value: String(scopedTasks.length),
                tone: "text-[#0078D4]",
                dot: "bg-[#0078D4]",
            },
            {
                label: "Team Task",
                value: String(scopedTasks.filter((t) => isTeamTask(t)).length),
                tone: "text-indigo-700",
                dot: "bg-indigo-500",
            },
            {
                label: "Pending",
                value: String(scopedTasks.filter((t) => t.status === "pending").length),
                tone: "text-amber-700",
                dot: "bg-amber-500",
            },
            {
                label: "In Progress",
                value: String(scopedTasks.filter((t) => t.status === "in-progress").length),
                tone: "text-sky-700",
                dot: "bg-sky-500",
            },
            {
                label: "Overdue",
                value: String(scopedTasks.filter((t) => t.isOverdue).length),
                tone: "text-red-600",
                dot: "bg-red-500",
            },
            {
                label: "Completed",
                value: String(tasks.filter((t) => t.status === "completed").length),
                tone: "text-emerald-700",
                dot: "bg-emerald-500",
            },
        ];
    }, [scopedTasks, tasks, isHistory]);

    const openViewModal = (task: TaskRow) => {
        setViewTask(task);
        setSaveError("");
        setModalMode("view");
    };

    const openUpdateModal = (task: TaskRow) => {
        if (!canEmployeeUpdateTask(task)) return;
        setViewTask(task);
        setEditStatus(employeeEditableStatus(task.status));
        setEditRemark("");
        setSaveError("");
        setModalMode("update");
    };

    const closeModal = () => {
        setModalMode(null);
        setViewTask(null);
        setEditRemark("");
        setSaveError("");
        setSaveLoading(false);
    };

    const mergeTaskInList = (updated: TaskRow) => {
        setTasks((prev) => prev.map((t) => (t.recordId === updated.recordId ? updated : t)));
        setViewTask(updated);
    };

    const handleSaveUpdate = async () => {
        if (!viewTask) return;
        const remark = editRemark.trim();
        const statusChanged = editStatus !== employeeEditableStatus(viewTask.status);
        if (!statusChanged && !remark) {
            setSaveError("Change status and/or add a remark before saving.");
            return;
        }

        try {
            setSaveLoading(true);
            setSaveError("");
            const resp = await fetch(`/api/employee/tasks/${viewTask.recordId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: statusChanged ? editStatus : undefined,
                    remark: remark || undefined,
                }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string" ? data.message : "Failed to update task",
                );
            }
            const updated = data as TaskRow;
            mergeTaskInList(updated);
            setEditRemark("");
            setModalMode("view");
        } catch (err) {
            setSaveError(err instanceof Error ? err.message : "Failed to update task");
        } finally {
            setSaveLoading(false);
        }
    };

    const emptyMessage =
        scopedTasks.length === 0
            ? isHistory
                ? "No completed tasks yet."
                : "No active tasks assigned to you yet."
            : "No tasks match your filters.";

    return (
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
                            {isHistory ? "Task Archive" : "Task Workspace"}
                        </span>
                        <h2 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                            {isHistory ? "Completed Tasks" : "My Assigned Tasks"}
                        </h2>
                        <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                            {isHistory
                                ? "Review previously completed assignments and remarks."
                                : "Track due dates, view assignment details, and post progress remarks."}
                        </p>
                    </div>

                    <Link
                        href={isHistory ? "/employee-dashboard/tasks" : "/employee-dashboard/task-history"}
                        className="inline-flex w-fit items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20 shrink-0"
                    >
                        <Clock className="h-3.5 w-3.5" aria-hidden />
                        <span>{isHistory ? "Active tasks" : "Task history"}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                </div>
            </div>

            {/* Stats — 3×2 on mobile/tablet, 6 cols on desktop */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 lg:grid-cols-6">
                {stats.map((item) => (
                    <div
                        key={item.label}
                        className="min-w-0 rounded-[8px] border border-gray-200/80 bg-white p-2.5 shadow-2xs sm:p-3"
                    >
                        <div className="flex items-center justify-between gap-1.5">
                            <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                {item.label}
                            </p>
                            <span className={`h-2 w-2 shrink-0 rounded-full ${item.dot}`} />
                        </div>
                        <p className={`mt-1.5 text-xl font-bold leading-none tabular-nums sm:text-2xl ${item.tone}`}>
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* Filters Card */}
            <div className="rounded-[8px] border border-gray-200/80 bg-white p-2.5 sm:p-3 shadow-xs">
                <div
                    className={`grid w-full min-w-0 items-center gap-2 ${
                        isHistory
                            ? "grid-cols-1 sm:grid-cols-[200px_1fr]"
                            : "grid-cols-2 sm:grid-cols-[180px_180px_1fr]"
                    }`}
                >
                    {!isHistory ? (
                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                            className={`${fluentSelectClass} min-w-0 text-xs sm:text-sm`}
                        >
                            {STATUS_FILTERS.map((f) => (
                                <option key={f.id} value={f.id}>
                                    {f.label === "All" ? "All statuses" : f.label}
                                </option>
                            ))}
                        </select>
                    ) : null}
                    <select
                        aria-label="Filter by priority"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
                        className={`${fluentSelectClass} min-w-0 text-xs sm:text-sm`}
                    >
                        {PRIORITY_FILTERS.map((f) => (
                            <option key={f.id} value={f.id}>
                                {f.label === "All" ? "All priorities" : f.label}
                            </option>
                        ))}
                    </select>
                    <div className={`relative min-w-0 ${!isHistory ? "col-span-2 sm:col-span-1" : ""}`}>
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                        <input
                            type="search"
                            placeholder="Search tasks by ID, title, or assignee…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className={`${fluentInputClass} pl-9 text-xs sm:text-sm`}
                        />
                    </div>
                </div>
            </div>

            {error && (
                <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            <div className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 sm:px-5">
                    <h2 className="text-sm font-semibold text-[#1a1a1a] sm:text-base">
                        {isHistory ? "Completed tasks" : "Assigned tasks"}
                    </h2>
                    <span className="rounded-full bg-[#F5F5F7] border border-gray-200/70 px-2.5 py-0.5 text-xs font-semibold text-[#616161]">
                        {filteredTasks.length}/{scopedTasks.length}
                    </span>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-14 text-sm text-[#616161]">
                        <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" aria-hidden />
                        Loading your tasks…
                    </div>
                ) : filteredTasks.length === 0 ? (
                    <p className="px-4 py-14 text-center text-sm text-[#616161]">{emptyMessage}</p>
                ) : (
                    <>
                        {/* Mobile: card list */}
                        <div className="flex flex-col gap-2.5 p-3 md:hidden">
                            {filteredTasks.map((task) => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    onView={openViewModal}
                                    onUpdate={openUpdateModal}
                                />
                            ))}
                        </div>

                        {/* Desktop: table */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="min-w-full">
                                <thead className="border-b border-gray-200 bg-[#F5F5F7]">
                                    <tr>
                                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Task ID
                                        </th>
                                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Title
                                        </th>
                                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Assigned to
                                        </th>
                                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Priority / Status
                                        </th>
                                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Due date
                                        </th>
                                        <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredTasks.map((task) => (
                                        <tr key={task.id} className="transition-colors hover:bg-[#0078D4]/[0.04]">
                                            <td className="whitespace-nowrap px-5 py-3.5">
                                                <p className="text-sm font-semibold text-[#0078D4]">
                                                    {task.id}
                                                </p>
                                                <p className="mt-0.5 text-xs text-[#616161]">
                                                    {formatAssignDate(task.assignDate)}
                                                </p>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <p className="text-sm font-semibold text-[#1a1a1a]">
                                                    {task.title}
                                                </p>
                                                <p className="mt-0.5 line-clamp-1 text-xs text-[#616161]">
                                                    {task.description}
                                                </p>
                                            </td>
                                            <td className="max-w-[220px] px-5 py-3.5 text-sm text-[#262626]">
                                                <p className="line-clamp-2">{assigneeSummary(task)}</p>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${getPriorityStyles(task.priority)}`}
                                                    >
                                                        {task.priority}
                                                    </span>
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusStyles(task.status)}`}
                                                    >
                                                        {getStatusLabel(task.status)}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap px-5 py-3.5">
                                                <span
                                                    className={`text-sm font-medium ${
                                                        task.isOverdue
                                                            ? "text-red-600 font-semibold"
                                                            : "text-[#262626]"
                                                    }`}
                                                >
                                                    {formatTaskDate(task.dueDate)}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openViewModal(task)}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-gray-200 bg-white text-[#262626] transition hover:border-[#0078D4]/40 hover:text-[#0078D4]"
                                                        title="View task"
                                                        aria-label="View task"
                                                    >
                                                        <Eye className="h-4 w-4" aria-hidden />
                                                    </button>
                                                    {canEmployeeUpdateTask(task) ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => openUpdateModal(task)}
                                                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] text-white shadow-2xs transition"
                                                            title="Update task"
                                                            aria-label="Update task"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                                                        </button>
                                                    ) : null}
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

            {/* View Task Modal */}
            {viewTask && modalMode === "view" && (
                <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4 sm:py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={closeModal}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[12px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-[min(90vh,660px)] sm:rounded-[10px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative flex shrink-0 items-center justify-between gap-4 overflow-hidden border-b border-white/10 bg-[#04163b] px-4 py-4 sm:px-6">
                            <div
                                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                                aria-hidden
                            />
                            <div className="relative z-10 min-w-0">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8]">
                                    Assignment Details
                                </span>
                                <h3 className="text-base sm:text-lg font-semibold text-white">Task details</h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="relative z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] bg-white/10 text-white transition hover:bg-white/20"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Task ID</p>
                                    <p className="mt-0.5 break-all text-sm font-semibold text-[#0078D4]">
                                        {viewTask.id}
                                    </p>
                                </div>
                                <div className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Assign date</p>
                                    <p className="mt-0.5 text-sm font-semibold text-[#1a1a1a]">
                                        {formatAssignDate(viewTask.assignDate)}
                                    </p>
                                </div>
                                <div className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Assigned by</p>
                                    <p className="mt-0.5 text-sm font-semibold text-[#1a1a1a]">
                                        {formatAssignedByLabel(viewTask.assignedBy)}
                                    </p>
                                    {viewTask.assignedBy?.email ? (
                                        <p className="mt-0.5 text-xs text-[#616161] truncate">
                                            {viewTask.assignedBy.email}
                                        </p>
                                    ) : null}
                                </div>
                                <div className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Due date</p>
                                    <p
                                        className={`mt-0.5 text-sm font-semibold ${
                                            viewTask.isOverdue ? "text-red-600" : "text-[#1a1a1a]"
                                        }`}
                                    >
                                        {formatTaskDate(viewTask.dueDate)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Priority</p>
                                    <div className="mt-1">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${getPriorityStyles(viewTask.priority)}`}
                                        >
                                            {viewTask.priority}
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Status</p>
                                    <div className="mt-1">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusStyles(viewTask.status)}`}
                                        >
                                            {getStatusLabel(viewTask.status)}
                                        </span>
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Title</p>
                                    <p className="mt-1 break-words text-sm font-semibold text-[#1a1a1a]">
                                        {viewTask.title}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Description</p>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[#262626] leading-relaxed">
                                        {viewTask.description || "—"}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Assigned to</p>
                                    {viewTask.assignees && viewTask.assignees.length > 0 ? (
                                        <ul className="mt-1.5 space-y-1.5">
                                            {viewTask.assignees.map((a) => (
                                                <li
                                                    key={a.employee_id}
                                                    className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2 text-sm text-[#1a1a1a]"
                                                >
                                                    <span className="font-semibold">{a.full_name}</span>
                                                    <span className="mt-0.5 block text-xs text-[#616161]">
                                                        {a.employee_id}
                                                        {a.department ? ` · ${a.department}` : ""}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="mt-1 text-sm font-medium text-[#1a1a1a]">
                                            {assigneeSummary(viewTask)}
                                        </p>
                                    )}
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">Remarks</p>
                                    {viewTask.remarks && viewTask.remarks.length > 0 ? (
                                        <ul className="mt-1.5 max-h-48 space-y-2 overflow-y-auto">
                                            {viewTask.remarks.map((r) => (
                                                <li
                                                    key={r.id}
                                                    className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2"
                                                >
                                                    <p className="text-sm text-[#1a1a1a] whitespace-pre-wrap break-words">
                                                        {r.remark}
                                                    </p>
                                                    <p className="mt-1 text-[11px] text-[#616161]">
                                                        {r.employeeName} · {formatRemarkDateTime(r.createdAt)}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="mt-1 text-sm text-[#616161]">No remarks yet.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-col gap-2 border-t border-gray-100 bg-[#F5F5F7]/70 px-4 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6">
                            {canEmployeeUpdateTask(viewTask) ? (
                                <button
                                    type="button"
                                    onClick={() => openUpdateModal(viewTask)}
                                    className="min-h-10 w-full cursor-pointer rounded-[6px] border border-gray-200 bg-white px-5 py-2 text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] sm:w-auto"
                                >
                                    Update task
                                </button>
                            ) : null}
                            <button
                                type="button"
                                onClick={closeModal}
                                className="min-h-10 w-full cursor-pointer rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-sm font-semibold text-white shadow-xs transition sm:w-auto"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Update Task Modal */}
            {viewTask && modalMode === "update" && canEmployeeUpdateTask(viewTask) && (
                <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4 sm:py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={closeModal}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[12px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-[min(90vh,640px)] sm:rounded-[10px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative flex shrink-0 items-center justify-between gap-4 overflow-hidden border-b border-white/10 bg-[#04163b] px-4 py-4 sm:px-6">
                            <div
                                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                                aria-hidden
                            />
                            <div className="relative z-10 min-w-0">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8]">
                                    Progress Update
                                </span>
                                <h3 className="text-base sm:text-lg font-semibold text-white">Update task</h3>
                                <p className="truncate text-xs text-white/75">{viewTask.id}</p>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="relative z-10 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] bg-white/10 text-white transition hover:bg-white/20"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                            <p className="mb-4 text-sm font-semibold text-[#1a1a1a]">{viewTask.title}</p>

                            <div className="space-y-4">
                                <div>
                                    <label htmlFor="task-update-status" className={fluentLabelClass}>
                                        Status
                                    </label>
                                    <select
                                        id="task-update-status"
                                        value={editStatus}
                                        onChange={(e) =>
                                            setEditStatus(e.target.value as TaskStatus)
                                        }
                                        className={`${fluentSelectClass} w-full touch-manipulation`}
                                    >
                                        {EMPLOYEE_TASK_STATUSES.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="task-update-remark" className={fluentLabelClass}>
                                        Add remark
                                    </label>
                                    <textarea
                                        id="task-update-remark"
                                        value={editRemark}
                                        onChange={(e) => setEditRemark(e.target.value)}
                                        placeholder="Write your update or notes for this task…"
                                        rows={4}
                                        className={`${textareaClass} w-full touch-manipulation`}
                                    />
                                </div>

                                {viewTask.remarks && viewTask.remarks.length > 0 ? (
                                    <div>
                                        <p className={fluentLabelClass}>Previous remarks</p>
                                        <ul className="max-h-40 space-y-2 overflow-y-auto">
                                            {viewTask.remarks.map((r) => (
                                                <li
                                                    key={r.id}
                                                    className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2 text-sm text-[#262626]"
                                                >
                                                    <p className="whitespace-pre-wrap break-words">
                                                        {r.remark}
                                                    </p>
                                                    <p className="mt-1 text-[11px] text-[#616161]">
                                                        {r.employeeName} ·{" "}
                                                        {formatRemarkDateTime(r.createdAt)}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ) : null}
                            </div>

                            {saveError ? (
                                <p className="mt-4 rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                                    {saveError}
                                </p>
                            ) : null}
                        </div>
                        <div className="flex shrink-0 flex-col gap-2 border-t border-gray-100 bg-[#F5F5F7]/70 px-4 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6">
                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={saveLoading}
                                className="min-h-10 w-full cursor-pointer rounded-[6px] border border-gray-200 bg-white px-5 py-2 text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-50 sm:w-auto"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSaveUpdate()}
                                disabled={saveLoading}
                                className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-sm font-semibold text-white shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                                {saveLoading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                        Saving…
                                    </>
                                ) : (
                                    "Save update"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

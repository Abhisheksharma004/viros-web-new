"use client";

import type { ReactNode } from "react";
import {
    formatRejectionDetail,
    statusDisplayLabel,
    type LeaveRejectionStage,
} from "@/lib/leaveRequestDisplay";
import { Loader2, Plus, Undo2 } from "lucide-react";

export type LeaveDayType = "full" | "first-half" | "second-half";
export type LeaveStatus = "pending" | "l1_approved" | "approved" | "rejected" | "cancelled";

export type EmployeeLeaveRequestRow = {
    id: number;
    request_id: string;
    policy_id: number;
    policy_code: string;
    policy_name: string;
    start_date: string;
    end_date: string;
    days: number;
    day_type: LeaveDayType;
    reason: string;
    status: LeaveStatus;
    rejected_at_stage: LeaveRejectionStage | null;
    rejection_reason: string | null;
    applied_on: string;
};

export type LeaveHistoryFilter = "all" | "rejected" | "withdrawn" | "past";

export const LEAVE_STATUS_STYLES: Record<LeaveStatus, { label: string; className: string }> = {
    pending: { label: "Pending L1", className: "bg-amber-100 text-amber-900 ring-amber-500/25" },
    l1_approved: {
        label: "L1 Approved",
        className: "bg-sky-100 text-sky-900 ring-sky-500/25",
    },
    approved: {
        label: "L2 Approved",
        className: "bg-emerald-100 text-emerald-900 ring-emerald-500/25",
    },
    rejected: { label: "Rejected", className: "bg-red-100 text-red-900 ring-red-500/25" },
    cancelled: { label: "Withdrawn", className: "bg-gray-100 text-gray-700 ring-gray-400/25" },
};

export function getTodayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatLeaveDisplayDate(value: string) {
    if (!value?.trim()) return "—";
    const iso = /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : value;
    const d = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function leaveDayTypeLabel(dayType: LeaveDayType) {
    if (dayType === "first-half") return "First half";
    if (dayType === "second-half") return "Second half";
    return "Full day";
}

function isLeavePeriodStillActive(endDate: string, today: string) {
    const end = endDate?.trim().slice(0, 10);
    if (!end || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return true;
    return today <= end;
}

function isLeavePeriodCompleted(endDate: string, today: string) {
    const end = endDate?.trim().slice(0, 10);
    if (!end || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return false;
    return today > end;
}

export function isLeaveRequestIncomplete(row: EmployeeLeaveRequestRow, today: string) {
    if (row.status === "rejected" || row.status === "cancelled") return false;
    return isLeavePeriodStillActive(row.end_date, today);
}

export function isLeaveRequestInHistory(row: EmployeeLeaveRequestRow, today: string) {
    if (row.status === "rejected" || row.status === "cancelled") return true;
    return isLeavePeriodCompleted(row.end_date, today);
}

export function sortLeaveByEndDateDesc(rows: EmployeeLeaveRequestRow[]) {
    return [...rows].sort((a, b) => {
        const endA = a.end_date?.slice(0, 10) ?? "";
        const endB = b.end_date?.slice(0, 10) ?? "";
        if (endB !== endA) return endB.localeCompare(endA);
        return (b.applied_on ?? "").localeCompare(a.applied_on ?? "");
    });
}

export function filterLeaveHistory(
    rows: EmployeeLeaveRequestRow[],
    filter: LeaveHistoryFilter,
): EmployeeLeaveRequestRow[] {
    switch (filter) {
        case "rejected":
            return rows.filter((r) => r.status === "rejected");
        case "withdrawn":
            return rows.filter((r) => r.status === "cancelled");
        case "past":
            return rows.filter((r) => r.status !== "rejected" && r.status !== "cancelled");
        default:
            return rows;
    }
}

export function leaveHistoryEmptyMessage(
    totalHistory: number,
    filter: LeaveHistoryFilter,
): string {
    if (totalHistory === 0) {
        return "No completed, rejected, or withdrawn leave yet.";
    }
    if (filter === "rejected") return "No rejected leave in your history.";
    if (filter === "withdrawn") return "No withdrawn leave in your history.";
    if (filter === "past") return "No past leave periods in your history.";
    return "No matching leave in your history.";
}

export function canWithdrawLeave(status: LeaveStatus, endDate?: string, today?: string) {
    if (status === "pending" || status === "l1_approved") return true;
    if (status === "approved") {
        if (!endDate || !today) return true;
        return isLeavePeriodStillActive(endDate, today);
    }
    return false;
}

function RejectionStageNote({
    status,
    rejectedAtStage,
    rejectionReason,
}: {
    status: LeaveStatus;
    rejectedAtStage?: LeaveRejectionStage | null;
    rejectionReason?: string | null;
}) {
    if (status !== "rejected") return null;
    const { stageLine, reasonLine } = formatRejectionDetail(rejectedAtStage, rejectionReason);
    if (!stageLine && !reasonLine) {
        return (
            <p className="mt-1 text-xs font-medium text-red-700">
                Rejection details were not recorded.
            </p>
        );
    }
    return (
        <div className="mt-1 space-y-0.5">
            {stageLine ? (
                <p className="text-xs font-semibold text-red-800">{stageLine}</p>
            ) : null}
            {reasonLine ? (
                <p className="text-xs text-red-700">
                    <span className="font-bold">Reason:</span> {reasonLine}
                </p>
            ) : null}
        </div>
    );
}

function ApprovalStagePills({ status }: { status: LeaveStatus }) {
    const l1Done = status === "l1_approved" || status === "approved";
    const l2Done = status === "approved";
    const rejected = status === "rejected";
    return (
        <div className="mt-1 flex flex-wrap items-center gap-1">
            <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    rejected
                        ? "bg-gray-100 text-gray-500"
                        : l1Done
                          ? "bg-emerald-100 text-emerald-800"
                          : status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-gray-100 text-gray-500"
                }`}
            >
                L1 {l1Done ? "✓" : "○"}
            </span>
            <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    rejected
                        ? "bg-gray-100 text-gray-500"
                        : l2Done
                          ? "bg-emerald-100 text-emerald-800"
                          : l1Done
                            ? "bg-amber-100 text-amber-800"
                            : "bg-gray-100 text-gray-500"
                }`}
            >
                L2 {l2Done ? "✓" : "○"}
            </span>
        </div>
    );
}

function LeaveRequestMobileCard({
    row,
    statusLabel,
    statusStyle,
    showWithdrawAction = false,
    withdrawBusyId = null,
    onWithdraw,
}: {
    row: EmployeeLeaveRequestRow;
    statusLabel: string;
    statusStyle: { label: string; className: string };
    showWithdrawAction?: boolean;
    withdrawBusyId?: number | null;
    onWithdraw?: (row: EmployeeLeaveRequestRow) => void;
}) {
    const period =
        row.start_date && row.end_date
            ? row.start_date === row.end_date
                ? formatLeaveDisplayDate(row.start_date)
                : `${formatLeaveDisplayDate(row.start_date)} – ${formatLeaveDisplayDate(row.end_date)}`
            : "—";

    return (
        <article className="px-4 py-4 active:bg-[#F5F5F7]/70 sm:px-5">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                        {row.request_id}
                    </p>
                    <p className="mt-0.5 text-sm sm:text-base font-semibold leading-snug text-[#1a1a1a]">
                        {row.policy_name}
                        <span className="ml-1 text-xs sm:text-sm font-medium text-[#616161]">
                            ({row.policy_code})
                        </span>
                    </p>
                </div>
                <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusStyle.className}`}
                >
                    {statusLabel}
                </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                        Period
                    </p>
                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#1a1a1a]">{period}</p>
                    <p className="text-[11px] text-[#616161]">{leaveDayTypeLabel(row.day_type)}</p>
                </div>
                <div className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                        Days
                    </p>
                    <p className="mt-0.5 text-xl sm:text-2xl font-bold tabular-nums text-[#1a1a1a]">
                        {row.days}
                    </p>
                    <p className="text-[11px] text-[#616161]">
                        Applied {formatLeaveDisplayDate(row.applied_on)}
                    </p>
                </div>
            </div>

            {row.reason ? (
                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#262626]">
                    <span className="font-semibold text-[#1a1a1a]">Reason:</span> {row.reason}
                </p>
            ) : null}

            <ApprovalStagePills status={row.status} />
            <RejectionStageNote
                status={row.status}
                rejectedAtStage={row.rejected_at_stage}
                rejectionReason={row.rejection_reason}
            />

            {showWithdrawAction && canWithdrawLeave(row.status, row.end_date, getTodayIso()) && onWithdraw ? (
                <button
                    type="button"
                    disabled={withdrawBusyId === row.id}
                    onClick={() => onWithdraw(row)}
                    className="mt-3 flex h-10 w-full touch-manipulation items-center justify-center gap-2 rounded-[6px] border border-gray-200 bg-white text-sm font-medium text-[#262626] shadow-2xs hover:bg-[#F5F5F7] active:bg-[#F5F5F7] disabled:opacity-60 cursor-pointer"
                >
                    {withdrawBusyId === row.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                        <Undo2 className="h-4 w-4" aria-hidden />
                    )}
                    Withdraw request
                </button>
            ) : null}
        </article>
    );
}

export function LeaveHistoryFilterBar({
    filter,
    onFilterChange,
}: {
    filter: LeaveHistoryFilter;
    onFilterChange: (f: LeaveHistoryFilter) => void;
}) {
    const filters = [
        { id: "all" as const, label: "All" },
        { id: "rejected" as const, label: "Rejected" },
        { id: "withdrawn" as const, label: "Withdrawn" },
        { id: "past" as const, label: "Past leave" },
    ];

    return (
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {filters.map((f) => (
                <button
                    key={f.id}
                    type="button"
                    onClick={() => onFilterChange(f.id)}
                    className={`touch-manipulation rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                        filter === f.id
                            ? f.id === "rejected"
                                ? "bg-red-600 text-white shadow-2xs"
                                : "bg-[#0078D4] text-white shadow-2xs"
                            : "border border-gray-200 bg-white text-[#262626] hover:bg-[#F5F5F7]"
                    }`}
                >
                    {f.label}
                </button>
            ))}
        </div>
    );
}

export function LeaveRequestsSection({
    title,
    subtitle,
    rows,
    emptyMessage,
    showWithdrawAction,
    showNewRequestButton,
    onNewRequest,
    policiesAvailable,
    withdrawBusyId,
    onWithdraw,
    toolbar,
}: {
    title: string;
    subtitle: string;
    rows: EmployeeLeaveRequestRow[];
    emptyMessage: string;
    showWithdrawAction: boolean;
    showNewRequestButton?: boolean;
    onNewRequest?: () => void;
    policiesAvailable: boolean;
    withdrawBusyId: number | null;
    onWithdraw?: (row: EmployeeLeaveRequestRow) => void;
    toolbar?: ReactNode;
}) {
    return (
        <div className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
            <div className="border-b border-gray-100 px-4 py-3.5 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-sm sm:text-base font-semibold text-[#1a1a1a]">{title}</h2>
                        <p className="text-xs text-[#616161] mt-0.5">{subtitle}</p>
                    </div>
                    {showNewRequestButton && onNewRequest ? (
                        <button
                            type="button"
                            onClick={onNewRequest}
                            disabled={!policiesAvailable}
                            className="hidden h-9 w-full touch-manipulation items-center justify-center gap-1.5 rounded-[6px] border border-[#0078D4]/30 bg-[#0078D4]/[0.06] px-3 text-xs font-semibold text-[#0078D4] hover:bg-[#0078D4]/[0.12] disabled:opacity-60 sm:inline-flex sm:w-auto cursor-pointer transition-colors"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            New request
                        </button>
                    ) : null}
                </div>
                {toolbar ? <div className="mt-3">{toolbar}</div> : null}
            </div>

            <div className="divide-y divide-gray-100 md:hidden">
                {rows.length === 0 ? (
                    <p className="px-4 py-12 text-center text-sm text-[#616161]">{emptyMessage}</p>
                ) : (
                    rows.map((row) => {
                        const statusStyle = LEAVE_STATUS_STYLES[row.status];
                        const statusLabel = statusDisplayLabel(
                            row.status,
                            row.rejected_at_stage,
                        );
                        return (
                            <LeaveRequestMobileCard
                                key={row.id}
                                row={row}
                                statusLabel={statusLabel}
                                statusStyle={statusStyle}
                                showWithdrawAction={showWithdrawAction}
                                withdrawBusyId={withdrawBusyId}
                                onWithdraw={onWithdraw}
                            />
                        );
                    })
                )}
            </div>

            <div className="hidden overflow-x-auto md:block">
                {rows.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-[#616161]">{emptyMessage}</p>
                ) : (
                    <table className="w-full min-w-[720px] text-left">
                        <thead>
                            <tr className="border-b border-gray-200 bg-[#F5F5F7]">
                                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Request ID
                                </th>
                                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Type
                                </th>
                                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Period
                                </th>
                                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Days
                                </th>
                                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Status
                                </th>
                                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Applied on
                                </th>
                                {showWithdrawAction ? (
                                    <th className="whitespace-nowrap px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Action
                                    </th>
                                ) : null}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {rows.map((row) => {
                                const statusStyle = LEAVE_STATUS_STYLES[row.status];
                                const statusLabel = statusDisplayLabel(
                                    row.status,
                                    row.rejected_at_stage,
                                );
                                return (
                                    <tr
                                        key={row.id}
                                        className="transition-colors hover:bg-[#0078D4]/[0.04]"
                                    >
                                        <td className="whitespace-nowrap px-4 py-3.5 text-sm font-semibold text-[#0078D4]">
                                            {row.request_id}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3.5 text-sm font-medium text-[#1a1a1a]">
                                            {row.policy_name}
                                            <span className="ml-1 text-xs text-[#616161]">
                                                ({row.policy_code})
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-sm text-[#1a1a1a]">
                                            <p className="font-medium">
                                                {row.start_date && row.end_date
                                                    ? row.start_date === row.end_date
                                                        ? formatLeaveDisplayDate(row.start_date)
                                                        : `${formatLeaveDisplayDate(row.start_date)} – ${formatLeaveDisplayDate(row.end_date)}`
                                                    : "—"}
                                            </p>
                                            <p className="text-xs text-[#616161]">
                                                {leaveDayTypeLabel(row.day_type)}
                                            </p>
                                            {row.reason ? (
                                                <p
                                                    className="mt-1 line-clamp-2 text-xs text-[#616161]"
                                                    title={row.reason}
                                                >
                                                    {row.reason}
                                                </p>
                                            ) : null}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3.5 text-sm font-semibold tabular-nums text-[#1a1a1a]">
                                            {row.days}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusStyle.className}`}
                                            >
                                                {statusLabel}
                                            </span>
                                            <ApprovalStagePills status={row.status} />
                                            <RejectionStageNote
                                                status={row.status}
                                                rejectedAtStage={row.rejected_at_stage}
                                                rejectionReason={row.rejection_reason}
                                            />
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3.5 text-sm text-[#616161]">
                                            {formatLeaveDisplayDate(row.applied_on)}
                                        </td>
                                        {showWithdrawAction ? (
                                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                                                {canWithdrawLeave(row.status, row.end_date, getTodayIso()) && onWithdraw ? (
                                                    <button
                                                        type="button"
                                                        disabled={withdrawBusyId === row.id}
                                                        onClick={() => void onWithdraw(row)}
                                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] border border-gray-200 bg-white px-2.5 text-xs font-medium text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-60 cursor-pointer transition-colors"
                                                    >
                                                        {withdrawBusyId === row.id ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                        ) : (
                                                            <Undo2 className="h-3.5 w-3.5" />
                                                        )}
                                                        Withdraw
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-gray-400">—</span>
                                                )}
                                            </td>
                                        ) : null}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

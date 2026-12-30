"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import EmployeeAvatar from "@/components/common/EmployeeAvatar";
import { useEmployeePhotoMap } from "@/hooks/useEmployeePhotoMap";
import {
    Calendar,
    Check,
    CheckCircle2,
    Clock,
    Eye,
    FileText,
    Loader2,
    Search,
    User,
    X,
    XCircle,
} from "lucide-react";
import {
    formatRejectionDetail,
    statusDisplayLabel,
    type LeaveRejectionStage,
} from "@/lib/leaveRequestDisplay";
import { useModulePermission } from "@/context/ModulePermissionContext";

type LeaveStatus = "pending" | "l1_approved" | "approved" | "rejected" | "cancelled";
type StatusFilter = LeaveStatus | "all";
type DayType = "full" | "first-half" | "second-half";

type LeaveRequestRow = {
    id: number;
    request_id: string;
    employee_id: string;
    employee_name: string;
    department: string;
    designation: string;
    policy_id: number;
    policy_code: string;
    policy_name: string;
    start_date: string;
    end_date: string;
    days: number;
    day_type: DayType;
    reason: string;
    attachment_name: string;
    status: LeaveStatus;
    rejected_at_stage: LeaveRejectionStage | null;
    rejection_reason: string | null;
    applied_on: string;
};

type RejectModalTarget = {
    id: number;
    requestId: string;
    stage: LeaveRejectionStage;
    employeeName: string;
};

type LeaveStats = {
    pending: number;
    l1_approved: number;
    approved: number;
    rejected: number;
    cancelled: number;
    total: number;
};

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "pending", label: "Pending L1" },
    { id: "l1_approved", label: "Pending L2" },
    { id: "approved", label: "L2 Approved" },
    { id: "rejected", label: "Rejected" },
    { id: "cancelled", label: "Cancelled" },
];

const STATUS_STYLES: Record<LeaveStatus, { label: string; className: string }> = {
    pending: { label: "Pending L1", className: "bg-amber-50 text-amber-800 ring-amber-600/20" },
    l1_approved: { label: "L1 Approved", className: "bg-sky-50 text-[#0078D4] ring-[#0078D4]/20" },
    approved: { label: "L2 Approved", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
    rejected: { label: "Rejected", className: "bg-rose-50 text-rose-700 ring-rose-600/20" },
    cancelled: { label: "Cancelled", className: "bg-gray-100 text-[#616161] ring-gray-300/60" },
};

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
            <p className="mt-1.5 text-xs font-medium text-rose-700">
                Rejection details were not recorded.
            </p>
        );
    }
    return (
        <div className="mt-1.5 space-y-1 rounded-[8px] border border-rose-200 bg-rose-50/80 px-2.5 py-1.5 text-xs text-rose-800">
            {stageLine ? <p className="font-semibold">{stageLine}</p> : null}
            {reasonLine ? (
                <p>
                    <span className="font-semibold">Reason:</span> {reasonLine}
                </p>
            ) : null}
        </div>
    );
}

function ApprovalStageBadges({ status }: { status: LeaveStatus }) {
    const l1Done = status === "l1_approved" || status === "approved";
    const l2Done = status === "approved";
    const rejected = status === "rejected";
    return (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    rejected
                        ? "bg-gray-100 text-[#616161]"
                        : l1Done
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                          : "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20"
                }`}
            >
                L1 {l1Done ? "✓" : "○"}
            </span>
            <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    rejected
                        ? "bg-gray-100 text-[#616161]"
                        : l2Done
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                          : l1Done
                            ? "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20"
                            : "bg-gray-100 text-[#616161] ring-1 ring-gray-300/60"
                }`}
            >
                L2 {l2Done ? "✓" : "○"}
            </span>
        </div>
    );
}

const inputClass =
    "h-9 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";
const labelClass = "mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]";

function formatDisplayDate(value: string) {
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

function dayTypeLabel(dayType: DayType) {
    if (dayType === "first-half") return "First half";
    if (dayType === "second-half") return "Second half";
    return "Full day";
}

function periodLabel(row: LeaveRequestRow) {
    if (!row.start_date || !row.end_date) return "—";
    if (row.start_date === row.end_date) return formatDisplayDate(row.start_date);
    return `${formatDisplayDate(row.start_date)} – ${formatDisplayDate(row.end_date)}`;
}

export default function AdminLeaveRequestPage() {
    const { write: canWrite, admin: isAdmin } = useModulePermission();
    const employeePhotoMap = useEmployeePhotoMap();
    const [requests, setRequests] = useState<LeaveRequestRow[]>([]);
    const [stats, setStats] = useState<LeaveStats>({
        pending: 0,
        l1_approved: 0,
        approved: 0,
        rejected: 0,
        cancelled: 0,
        total: 0,
    });
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [search, setSearch] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [actionBusyId, setActionBusyId] = useState<number | null>(null);
    const [viewRow, setViewRow] = useState<LeaveRequestRow | null>(null);
    const [rejectModal, setRejectModal] = useState<RejectModalTarget | null>(null);
    const [rejectReason, setRejectReason] = useState("");
    const [rejectError, setRejectError] = useState("");
    const [toast, setToast] = useState("");
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [bulkBusy, setBulkBusy] = useState(false);

    const selectableIds = useMemo(
        () => requests.filter((r) => r.status === "pending" || r.status === "l1_approved").map((r) => r.id),
        [requests],
    );

    const handleBulkAction = async (action: "approve" | "reject") => {
        if (selectedIds.length === 0 || bulkBusy) return;
        setBulkBusy(true);
        setToast("");
        let okCount = 0;
        let failCount = 0;
        for (const id of selectedIds) {
            try {
                const resp = await fetch(`/api/admin/leave-requests/${id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        status: action === "approve" ? "approved" : "rejected",
                        rejection_reason: action === "reject" ? "Bulk rejected by Administrator" : "",
                    }),
                });
                if (resp.ok) okCount += 1;
                else failCount += 1;
            } catch {
                failCount += 1;
            }
        }
        setSelectedIds([]);
        setBulkBusy(false);
        await fetchRequests();
        setToast(
            failCount === 0
                ? `${okCount} leave request(s) ${action === "approve" ? "approved" : "rejected"}.`
                : `${okCount} updated, ${failCount} failed.`,
        );
    };

    const openRejectModal = (row: LeaveRequestRow) => {
        const stage: LeaveRejectionStage = row.status === "l1_approved" ? "l2" : "l1";
        setRejectModal({
            id: row.id,
            requestId: row.request_id,
            stage,
            employeeName: row.employee_name,
        });
        setRejectReason("");
        setRejectError("");
    };

    const closeRejectModal = () => {
        setRejectModal(null);
        setRejectReason("");
        setRejectError("");
    };

    const fetchRequests = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const params = new URLSearchParams({ stats: "1" });
            if (statusFilter !== "all") params.set("status", statusFilter);
            if (search.trim()) params.set("search", search.trim());

            const resp = await fetch(`/api/admin/leave-requests?${params}`, { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string" ? data.message : "Failed to load leave requests",
                );
            }
            setRequests(Array.isArray(data.requests) ? data.requests : []);
            if (data.stats && typeof data.stats === "object") {
                setStats({
                    pending: Number(data.stats.pending) || 0,
                    l1_approved: Number(data.stats.l1_approved) || 0,
                    approved: Number(data.stats.approved) || 0,
                    rejected: Number(data.stats.rejected) || 0,
                    cancelled: Number(data.stats.cancelled) || 0,
                    total: Number(data.stats.total) || 0,
                });
            }
        } catch (error) {
            console.error("Load leave requests failed:", error);
            setLoadError(error instanceof Error ? error.message : "Failed to load leave requests");
            setRequests([]);
        } finally {
            setIsLoading(false);
        }
    }, [statusFilter, search]);

    useEffect(() => {
        const t = window.setTimeout(() => void fetchRequests(), search ? 300 : 0);
        return () => window.clearTimeout(t);
    }, [fetchRequests, search]);

    const statCards = useMemo(
        () => [
            {
                label: "Pending L1",
                value: stats.pending,
                tone: "text-amber-700",
                iconWrap: "bg-amber-50 text-amber-700",
                Icon: Clock,
                filter: "pending" as const,
            },
            {
                label: "Pending L2",
                value: stats.l1_approved,
                tone: "text-[#0078D4]",
                iconWrap: "bg-sky-50 text-[#0078D4]",
                Icon: CheckCircle2,
                filter: "l1_approved" as const,
            },
            {
                label: "L2 Approved",
                value: stats.approved,
                tone: "text-emerald-700",
                iconWrap: "bg-emerald-50 text-emerald-700",
                Icon: Check,
                filter: "approved" as const,
            },
            {
                label: "Rejected",
                value: stats.rejected,
                tone: "text-rose-700",
                iconWrap: "bg-rose-50 text-rose-700",
                Icon: XCircle,
                filter: "rejected" as const,
            },
        ],
        [stats],
    );

    const updateStatus = async (
        id: number,
        status: LeaveStatus,
        rejectionReason?: string,
    ) => {
        try {
            setActionBusyId(id);
            setToast("");
            const resp = await fetch(`/api/admin/leave-requests/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status,
                    rejection_reason: rejectionReason ?? "",
                }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Update failed");
            }
            const row = data as LeaveRequestRow;
            let msg = `Request marked as ${STATUS_STYLES[status].label.toLowerCase()}.`;
            if (status === "rejected") {
                const { stageLine, reasonLine } = formatRejectionDetail(
                    row.rejected_at_stage,
                    row.rejection_reason,
                );
                msg = [stageLine, reasonLine ? `Reason: ${reasonLine}` : null]
                    .filter(Boolean)
                    .join(" ");
            }
            setToast(msg);
            if (viewRow?.id === id) setViewRow(row);
            closeRejectModal();
            await fetchRequests();
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to update request";
            if (rejectModal) setRejectError(message);
            else setToast(message);
        } finally {
            setActionBusyId(null);
        }
    };

    const confirmReject = () => {
        if (!rejectModal) return;
        const reason = rejectReason.trim();
        if (!reason) {
            setRejectError(
                `Please enter a reason for ${rejectModal.stage === "l2" ? "L2" : "L1"} rejection.`,
            );
            return;
        }
        void updateStatus(rejectModal.id, "rejected", reason);
    };

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Hero Header Banner */}
            <div className="relative overflow-hidden rounded-[14px] bg-[#04163b] px-4 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute inset-0 opacity-60"
                    style={{
                        background:
                            "radial-gradient(650px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                    }}
                />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            HRMS
                        </span>
                        <h1 className="mt-1 text-xl font-light tracking-tight text-white sm:text-2xl">
                            Leave Requests
                        </h1>
                        <p className="mt-0.5 text-xs text-white/75">
                            Review, approve, or reject employee leave applications across L1 and L2 stages.
                        </p>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white">
                        <FileText className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                        <span>Total: {stats.total}</span>
                    </div>
                </div>
            </div>

            {loadError && (
                <div className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-rose-700">
                    {loadError}
                </div>
            )}

            {toast && (
                <div
                    className={`rounded-[12px] border px-4 py-2.5 text-xs sm:text-sm font-medium ${
                        toast.includes("Failed") || toast.includes("Cannot")
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                >
                    {toast}
                </div>
            )}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {statCards.map((card) => {
                    const KpiIcon = card.Icon;
                    const active = statusFilter === card.filter;
                    return (
                        <button
                            key={card.label}
                            type="button"
                            onClick={() => setStatusFilter(active ? "all" : card.filter)}
                            className={`flex items-center justify-between gap-3 rounded-[12px] border bg-white p-3.5 text-left shadow-xs transition-all sm:p-4 ${
                                active
                                    ? "border-[#0078D4] ring-2 ring-[#0078D4]/20"
                                    : "border-gray-200/80 hover:border-[#0078D4]/40"
                            }`}
                        >
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    {card.label}
                                </p>
                                <p className={`mt-1 text-2xl font-light tabular-nums ${card.tone}`}>
                                    {card.value}
                                </p>
                            </div>
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${card.iconWrap}`}>
                                <KpiIcon className="h-4.5 w-4.5" aria-hidden />
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-gray-200/80 bg-white p-1 shadow-xs">
                    {STATUS_FILTERS.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => setStatusFilter(f.id)}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                                statusFilter === f.id
                                    ? "bg-[#0078D4] text-white shadow-xs"
                                    : "text-[#616161] hover:bg-[#F5F5F7] hover:text-[#242424]"
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
                <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search ID, employee, type…"
                        className={`${inputClass} pl-8`}
                    />
                </div>
            </div>

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                <div className="border-b border-gray-200/80 px-4 py-3.5 sm:px-5">
                    <p className="text-sm font-semibold text-[#242424]">Requested leave</p>
                    <p className="mt-0.5 text-xs text-[#616161]">
                        {isLoading
                            ? "Loading…"
                            : `${requests.length} request${requests.length === 1 ? "" : "s"}`}
                    </p>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 px-6 py-12 text-xs sm:text-sm text-[#616161]">
                        <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" />
                        Loading leave requests…
                    </div>
                ) : requests.length === 0 ? (
                    <p className="px-6 py-12 text-center text-xs sm:text-sm text-[#616161]">
                        No leave requests found for this filter.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        {selectedIds.length > 0 && (canWrite || isAdmin) ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0078D4]/20 bg-[#0078D4]/5 px-4 py-2.5 text-xs">
                                <span className="font-semibold text-[#04163b]">
                                    {selectedIds.length} request(s) selected
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={bulkBusy}
                                        onClick={() => void handleBulkAction("approve")}
                                        className="inline-flex items-center gap-1 rounded-[8px] bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                                    >
                                        {bulkBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
                                        Bulk Approve
                                    </button>
                                    <button
                                        type="button"
                                        disabled={bulkBusy}
                                        onClick={() => void handleBulkAction("reject")}
                                        className="inline-flex items-center gap-1 rounded-[8px] bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                                    >
                                        <XCircle className="h-3.5 w-3.5" aria-hidden />
                                        Bulk Reject
                                    </button>
                                    <button
                                        type="button"
                                        disabled={bulkBusy}
                                        onClick={() => setSelectedIds([])}
                                        className="rounded-[8px] border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#616161] hover:text-[#1a1a1a] cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                </div>
                            </div>
                        ) : null}
                        <table className="min-w-full divide-y divide-gray-200/80">
                            <thead className="bg-[#F5F5F7]/80">
                                <tr>
                                    {(canWrite || isAdmin) ? (
                                        <th className="w-10 px-3 py-2.5 text-center sm:px-4">
                                            <input
                                                type="checkbox"
                                                aria-label="Select all pending leave requests"
                                                disabled={selectableIds.length === 0}
                                                checked={
                                                    selectableIds.length > 0 &&
                                                    selectableIds.every((id) => selectedIds.includes(id))
                                                }
                                                onChange={(e) =>
                                                    setSelectedIds(e.target.checked ? selectableIds : [])
                                                }
                                                className="h-4 w-4 rounded border-gray-300 text-[#0078D4] focus:ring-[#0078D4] cursor-pointer"
                                            />
                                        </th>
                                    ) : null}
                                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                        Request
                                    </th>
                                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Employee
                                    </th>
                                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Leave type
                                    </th>
                                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Period
                                    </th>
                                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Days
                                    </th>
                                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Status
                                    </th>
                                    <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                        Manage
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200/70">
                                {requests.map((row) => {
                                    const statusStyle = STATUS_STYLES[row.status];
                                    const statusLabel = statusDisplayLabel(
                                        row.status,
                                        row.rejected_at_stage,
                                    );
                                    const busy = actionBusyId === row.id;
                                    return (
                                        <tr
                                            key={row.id}
                                            className={`transition-colors hover:bg-[#F5F5F7]/70 ${
                                                selectedIds.includes(row.id) ? "bg-[#0078D4]/5" : "bg-white"
                                            }`}
                                        >
                                            {(canWrite || isAdmin) ? (
                                                <td className="w-10 px-3 py-3 text-center sm:px-4">
                                                    {row.status === "pending" || row.status === "l1_approved" ? (
                                                        <input
                                                            type="checkbox"
                                                            aria-label={`Select ${row.request_id}`}
                                                            checked={selectedIds.includes(row.id)}
                                                            onChange={(e) =>
                                                                setSelectedIds((prev) =>
                                                                    e.target.checked
                                                                        ? [...prev, row.id]
                                                                        : prev.filter((x) => x !== row.id),
                                                                )
                                                            }
                                                            className="h-4 w-4 rounded border-gray-300 text-[#0078D4] focus:ring-[#0078D4] cursor-pointer"
                                                        />
                                                    ) : null}
                                                </td>
                                            ) : null}
                                            <td className="whitespace-nowrap px-4 py-3 sm:px-5">
                                                <p className="text-xs sm:text-sm font-semibold text-[#242424]">
                                                    {row.request_id}
                                                </p>
                                                <p className="text-xs text-[#616161]">
                                                    Applied {formatDisplayDate(row.applied_on)}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <EmployeeAvatar
                                                        name={row.employee_name}
                                                        employeeId={row.employee_id}
                                                        photoUrl={employeePhotoMap[row.employee_id]}
                                                        size="sm"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-xs sm:text-sm font-semibold text-[#242424]">
                                                            {row.employee_name}
                                                        </p>
                                                        <p className="text-xs text-[#616161]">
                                                            {row.employee_id}
                                                            {row.department ? ` · ${row.department}` : ""}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm text-[#242424]">
                                                {row.policy_name}
                                                <span className="ml-1 text-xs text-[#616161]">
                                                    ({row.policy_code})
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs sm:text-sm text-[#242424]">
                                                <p className="font-medium">{periodLabel(row)}</p>
                                                <p className="text-xs text-[#616161]">
                                                    {dayTypeLabel(row.day_type)}
                                                </p>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm font-semibold tabular-nums text-[#242424]">
                                                {row.days}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusStyle.className}`}
                                                >
                                                    {statusLabel}
                                                </span>
                                                <ApprovalStageBadges status={row.status} />
                                                <RejectionStageNote
                                                    status={row.status}
                                                    rejectedAtStage={row.rejected_at_stage}
                                                    rejectionReason={row.rejection_reason}
                                                />
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right sm:px-5">
                                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        title="View details"
                                                        onClick={() => setViewRow(row)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#0078D4]/20 bg-[#0078D4]/5 text-[#0078D4] transition-colors hover:bg-[#0078D4] hover:text-white"
                                                    >
                                                        <Eye className="h-3.5 w-3.5" />
                                                    </button>
                                                    {(canWrite || isAdmin) && row.status === "pending" && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    void updateStatus(row.id, "l1_approved")
                                                                }
                                                                className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-[#0078D4] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#106ebe] disabled:opacity-60"
                                                            >
                                                                {busy ? (
                                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                                ) : (
                                                                    <Check className="h-3.5 w-3.5" />
                                                                )}
                                                                Approve L1
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                onClick={() => openRejectModal(row)}
                                                                className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-rose-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                                                            >
                                                                <XCircle className="h-3.5 w-3.5" />
                                                                Reject L1
                                                            </button>
                                                        </>
                                                    )}
                                                    {(canWrite || isAdmin) && row.status === "l1_approved" && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    void updateStatus(row.id, "approved")
                                                                }
                                                                className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-emerald-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                                            >
                                                                {busy ? (
                                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                                ) : (
                                                                    <Check className="h-3.5 w-3.5" />
                                                                )}
                                                                Approve L2
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                onClick={() => openRejectModal(row)}
                                                                className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-rose-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                                                            >
                                                                <XCircle className="h-3.5 w-3.5" />
                                                                Reject L2
                                                            </button>
                                                        </>
                                                    )}
                                                    {(canWrite || isAdmin) && row.status === "approved" && (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() =>
                                                                void updateStatus(row.id, "cancelled")
                                                            }
                                                            className="inline-flex h-8 items-center rounded-[8px] border border-gray-300 bg-white px-2.5 text-xs font-semibold text-[#242424] transition-colors hover:bg-[#F5F5F7] disabled:opacity-60"
                                                        >
                                                            Cancel
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {viewRow && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    onClick={() => setViewRow(null)}
                >
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
                    <div
                        className="relative max-h-[min(90vh,720px)] w-full max-w-lg overflow-y-auto rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[16px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="sticky top-0 z-10 overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/10 text-[#38bdf8]">
                                        <FileText className="h-4.5 w-4.5" />
                                    </span>
                                    <div>
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                            Leave Request Detail
                                        </p>
                                        <h2 className="text-lg font-light text-white">{viewRow.request_id}</h2>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewRow(null)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                                    aria-label="Close"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="space-y-4 p-5">
                            <div className="flex items-center gap-3 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] p-3.5">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#04163b] text-white">
                                    <User className="h-5 w-5 text-[#38bdf8]" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-[#242424]">{viewRow.employee_name}</p>
                                    <p className="text-xs text-[#616161]">
                                        {viewRow.employee_id}
                                        {viewRow.designation ? ` · ${viewRow.designation}` : ""}
                                    </p>
                                    {viewRow.department && (
                                        <p className="text-xs text-[#616161]">{viewRow.department}</p>
                                    )}
                                </div>
                            </div>

                            <dl className="grid grid-cols-2 gap-3.5 text-xs sm:text-sm">
                                <div>
                                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Leave type
                                    </dt>
                                    <dd className="mt-0.5 font-semibold text-[#242424]">
                                        {viewRow.policy_name} ({viewRow.policy_code})
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Status</dt>
                                    <dd className="mt-1">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${STATUS_STYLES[viewRow.status].className}`}
                                        >
                                            {statusDisplayLabel(
                                                viewRow.status,
                                                viewRow.rejected_at_stage,
                                            )}
                                        </span>
                                        <ApprovalStageBadges status={viewRow.status} />
                                        <RejectionStageNote
                                            status={viewRow.status}
                                            rejectedAtStage={viewRow.rejected_at_stage}
                                            rejectionReason={viewRow.rejection_reason}
                                        />
                                    </dd>
                                </div>
                                {viewRow.status === "rejected" && viewRow.rejection_reason && (
                                    <div className="col-span-2">
                                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Rejection reason
                                        </dt>
                                        <dd className="mt-1 rounded-[10px] border border-rose-200 bg-rose-50/70 p-3 text-xs sm:text-sm text-rose-900">
                                            {viewRow.rejection_reason}
                                        </dd>
                                    </div>
                                )}
                                <div className="col-span-2">
                                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Period</dt>
                                    <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#242424]">
                                        <Calendar className="h-4 w-4 text-[#0078D4]" />
                                        {periodLabel(viewRow)} · {dayTypeLabel(viewRow.day_type)} ·{" "}
                                        {viewRow.days} day{viewRow.days === 1 ? "" : "s"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Applied on
                                    </dt>
                                    <dd className="mt-0.5 font-semibold text-[#242424]">
                                        {formatDisplayDate(viewRow.applied_on)}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Attachment
                                    </dt>
                                    <dd className="mt-0.5 font-medium text-[#242424]">
                                        {viewRow.attachment_name || "—"}
                                    </dd>
                                </div>
                                <div className="col-span-2">
                                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Reason</dt>
                                    <dd className="mt-1 rounded-[10px] border border-gray-200/80 bg-[#F5F5F7] p-3 text-xs sm:text-sm text-[#242424]">
                                        {viewRow.reason || "—"}
                                    </dd>
                                </div>
                            </dl>

                            {viewRow.status === "pending" && (
                                <div className="flex flex-col gap-2 border-t border-gray-200/80 pt-4 sm:flex-row">
                                    <button
                                        type="button"
                                        disabled={actionBusyId === viewRow.id}
                                        onClick={() => void updateStatus(viewRow.id, "l1_approved")}
                                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0078D4] text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] disabled:opacity-60 transition-colors"
                                    >
                                        {actionBusyId === viewRow.id ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Check className="h-4 w-4" />
                                        )}
                                        Approve L1
                                    </button>
                                    <button
                                        type="button"
                                        disabled={actionBusyId === viewRow.id}
                                        onClick={() => openRejectModal(viewRow)}
                                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-rose-600 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 transition-colors"
                                    >
                                        <XCircle className="h-4 w-4" />
                                        Reject L1
                                    </button>
                                </div>
                            )}
                            {viewRow.status === "l1_approved" && (
                                <div className="flex flex-col gap-2 border-t border-gray-200/80 pt-4 sm:flex-row">
                                    <button
                                        type="button"
                                        disabled={actionBusyId === viewRow.id}
                                        onClick={() => void updateStatus(viewRow.id, "approved")}
                                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                                    >
                                        {actionBusyId === viewRow.id ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Check className="h-4 w-4" />
                                        )}
                                        Approve L2
                                    </button>
                                    <button
                                        type="button"
                                        disabled={actionBusyId === viewRow.id}
                                        onClick={() => openRejectModal(viewRow)}
                                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-rose-600 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 transition-colors"
                                    >
                                        <XCircle className="h-4 w-4" />
                                        Reject L2
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {rejectModal && (
                <div
                    className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="reject-modal-title"
                    onClick={closeRejectModal}
                >
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
                    <div
                        className="relative w-full max-w-md overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[16px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(225,29,72,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                                        Approval Action
                                    </p>
                                    <h2 id="reject-modal-title" className="text-lg font-light text-white">
                                        Reject at {rejectModal.stage === "l2" ? "L2" : "L1"}
                                    </h2>
                                    <p className="mt-0.5 text-xs text-white/75">
                                        {rejectModal.requestId} · {rejectModal.employeeName}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeRejectModal}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                                    aria-label="Close"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="space-y-4 p-5">
                            <p className="text-xs sm:text-sm text-[#616161]">
                                {rejectModal.stage === "l2"
                                    ? "This request passed L1. Enter why L2 approval is denied."
                                    : "Enter why this request is denied at first-level (L1) approval."}
                            </p>
                            <div>
                                <label htmlFor="reject-reason" className={labelClass}>
                                    Rejection reason <span className="text-rose-600">*</span>
                                </label>
                                <textarea
                                    id="reject-reason"
                                    value={rejectReason}
                                    onChange={(e) => {
                                        setRejectReason(e.target.value);
                                        setRejectError("");
                                    }}
                                    rows={4}
                                    placeholder={`Reason for ${rejectModal.stage === "l2" ? "L2" : "L1"} rejection…`}
                                    className="w-full resize-none rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                                />
                            </div>
                            {rejectError && (
                                <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs sm:text-sm font-medium text-rose-700">
                                    {rejectError}
                                </p>
                            )}
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeRejectModal}
                                    disabled={actionBusyId === rejectModal.id}
                                    className="inline-flex h-9 items-center justify-center rounded-full border border-gray-300 bg-white px-5 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-60 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmReject}
                                    disabled={actionBusyId === rejectModal.id}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 transition-colors"
                                >
                                    {actionBusyId === rejectModal.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <XCircle className="h-4 w-4" />
                                    )}
                                    Confirm reject {rejectModal.stage === "l2" ? "L2" : "L1"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

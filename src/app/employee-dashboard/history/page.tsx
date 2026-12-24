"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, ArrowLeft, Clock, Loader2, Plus, Undo2 } from "lucide-react";
import {
    type EmployeeLeaveRequestRow,
    type LeaveHistoryFilter,
    LeaveHistoryFilterBar,
    LeaveRequestsSection,
    filterLeaveHistory,
    getTodayIso,
    isLeaveRequestInHistory,
    leaveHistoryEmptyMessage,
    sortLeaveByEndDateDesc,
} from "@/components/employee-dashboard/EmployeeLeaveRequestList";

export default function EmployeeLeaveHistoryPage() {
    const today = useMemo(() => getTodayIso(), []);
    const [requests, setRequests] = useState<EmployeeLeaveRequestRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [historyFilter, setHistoryFilter] = useState<LeaveHistoryFilter>("all");

    const fetchLeaveHistory = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const resp = await fetch("/api/employee/leave", { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string" ? data.message : "Failed to load leave history",
                );
            }
            setRequests(Array.isArray(data.requests) ? data.requests : []);
        } catch (error) {
            const msg =
                error instanceof Error ? error.message : "Failed to load leave history";
            setLoadError(msg);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void fetchLeaveHistory();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [fetchLeaveHistory]);

    const [withdrawBusyId, setWithdrawBusyId] = useState<number | null>(null);
    const [withdrawConfirmTarget, setWithdrawConfirmTarget] = useState<EmployeeLeaveRequestRow | null>(null);
    const [isWithdrawing, setIsWithdrawing] = useState(false);

    const promptWithdrawLeave = useCallback((row: EmployeeLeaveRequestRow) => {
        setWithdrawConfirmTarget(row);
    }, []);

    const handleConfirmWithdraw = useCallback(async () => {
        if (!withdrawConfirmTarget || isWithdrawing) return;
        const target = withdrawConfirmTarget;
        try {
            setIsWithdrawing(true);
            setWithdrawBusyId(target.id);
            const resp = await fetch(`/api/employee/leave/${target.id}`, { method: "DELETE" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string"
                        ? data.message
                        : "Failed to withdraw leave",
                );
            }
            setWithdrawConfirmTarget(null);
            void fetchLeaveHistory();
        } catch (error) {
            console.error("Withdraw leave failed:", error);
            alert(error instanceof Error ? error.message : "Failed to withdraw leave");
        } finally {
            setIsWithdrawing(false);
            setWithdrawBusyId(null);
        }
    }, [withdrawConfirmTarget, isWithdrawing, fetchLeaveHistory]);

    const leaveHistory = useMemo(
        () =>
            sortLeaveByEndDateDesc(requests.filter((r) => isLeaveRequestInHistory(r, today))),
        [requests, today],
    );

    const historyRejectedCount = useMemo(
        () => leaveHistory.filter((r) => r.status === "rejected").length,
        [leaveHistory],
    );

    const filteredLeaveHistory = useMemo(
        () => filterLeaveHistory(leaveHistory, historyFilter),
        [leaveHistory, historyFilter],
    );

    const emptyMessage = useMemo(
        () => leaveHistoryEmptyMessage(leaveHistory.length, historyFilter),
        [leaveHistory.length, historyFilter],
    );

    return (
        <div className="w-full space-y-2.5 sm:space-y-3">
            {withdrawConfirmTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04163b]/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md overflow-hidden rounded-[10px] border border-gray-200/80 bg-white p-5 sm:p-6 shadow-2xl">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-[#1a1a1a]">
                                    Withdraw Leave Request {withdrawConfirmTarget.request_id}?
                                </h3>
                                <p className="mt-1.5 text-sm text-[#616161] leading-relaxed">
                                    Are you sure you want to withdraw your leave request for{" "}
                                    <span className="font-semibold text-[#1a1a1a]">{withdrawConfirmTarget.policy_name}</span>?
                                    This action cannot be undone and your leave days will be restored.
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setWithdrawConfirmTarget(null)}
                                disabled={isWithdrawing}
                                className="inline-flex h-10 touch-manipulation items-center justify-center rounded-[6px] border border-gray-200 bg-white px-4 text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleConfirmWithdraw()}
                                disabled={isWithdrawing}
                                className="inline-flex h-10 touch-manipulation items-center justify-center gap-2 rounded-[6px] bg-red-600 hover:bg-red-700 px-4 text-sm font-medium text-white disabled:opacity-50 cursor-pointer"
                            >
                                {isWithdrawing ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Undo2 className="h-4 w-4" />
                                )}
                                Yes, withdraw request
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Fluent Dark Navy Hero */}
            <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-3.5 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                    aria-hidden
                />
                <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <span className="inline-flex items-center rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            Leave Archive
                        </span>
                        <h2 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                            Leave History
                        </h2>
                        <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                            Past leave periods, manager decisions, and withdrawn requests
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                            href="/employee-dashboard/leave"
                            className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                            <span>Balances</span>
                        </Link>
                        <Link
                            href="/employee-dashboard/leave"
                            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition"
                        >
                            <Plus className="h-4 w-4" aria-hidden />
                            <span>Apply leave</span>
                        </Link>
                    </div>
                </div>
            </div>

            {loadError ? (
                <button
                    type="button"
                    onClick={() => void fetchLeaveHistory()}
                    className="flex w-full items-start gap-2 rounded-[8px] border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 hover:bg-amber-100/80 cursor-pointer"
                >
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <span>
                        {loadError}
                        <span className="mt-0.5 block text-xs font-semibold text-amber-800">
                            Tap to retry
                        </span>
                    </span>
                </button>
            ) : null}

            {isLoading ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center gap-2.5 rounded-[8px] border border-gray-200/80 bg-white py-12 text-xs font-medium text-[#616161] shadow-xs">
                    <Loader2 className="h-7 w-7 animate-spin text-[#0078D4]" />
                    <p>Loading leave history…</p>
                </div>
            ) : (
                <LeaveRequestsSection
                    title="Past & processed requests"
                    subtitle={`${leaveHistory.length} record${leaveHistory.length === 1 ? "" : "s"}${historyRejectedCount > 0 ? ` · ${historyRejectedCount} rejected` : ""}`}
                    rows={filteredLeaveHistory}
                    emptyMessage={emptyMessage}
                    showWithdrawAction={true}
                    policiesAvailable
                    withdrawBusyId={withdrawBusyId}
                    onWithdraw={(r) => promptWithdrawLeave(r)}
                    toolbar={
                        <LeaveHistoryFilterBar
                            filter={historyFilter}
                            onFilterChange={setHistoryFilter}
                        />
                    }
                />
            )}

            {!isLoading && leaveHistory.length > 0 ? (
                <p className="flex items-center gap-2 text-xs text-[#616161] px-1">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#0078D4]" aria-hidden />
                    Includes past leave, manager rejections, and requests you withdrew.
                </p>
            ) : null}
        </div>
    );
}

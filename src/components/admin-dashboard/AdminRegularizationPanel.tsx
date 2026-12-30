"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Clock, Loader2, X } from "lucide-react";
import EmployeeAvatar from "@/components/common/EmployeeAvatar";

type AdminRegItem = {
    id: number;
    employeeId: string;
    employeeName: string;
    department: string;
    profilePhotoUrl: string;
    attendanceDate: string;
    requestedCheckIn: string;
    requestedCheckOut: string;
    reason: string;
    status: "pending" | "approved" | "rejected";
    adminNote: string;
};

export default function AdminRegularizationPanel({
    onReviewed,
}: {
    onReviewed?: () => void;
}) {
    const [requests, setRequests] = useState<AdminRegItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [feedback, setFeedback] = useState("");

    const loadRequests = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/attendance/regularize?status=pending", {
                cache: "no-store",
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && Array.isArray(data.requests)) {
                setRequests(data.requests as AdminRegItem[]);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const t = window.setTimeout(() => void loadRequests(), 0);
        return () => window.clearTimeout(t);
    }, [loadRequests]);

    const handleReview = async (id: number, action: "approve" | "reject") => {
        if (busyId !== null) return;
        setBusyId(id);
        setFeedback("");
        try {
            const res = await fetch("/api/admin/attendance/regularize", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, action }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Action failed");
            }
            setFeedback(typeof data.message === "string" ? data.message : "Updated");
            await loadRequests();
            onReviewed?.();
        } catch (err) {
            setFeedback(err instanceof Error ? err.message : "Action failed");
        } finally {
            setBusyId(null);
        }
    };

    if (!loading && requests.length === 0 && !feedback) {
        return null;
    }

    return (
        <div className="rounded-[12px] border border-[#0078D4]/25 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#0078D4]/10 text-[#0078D4]">
                        <Clock className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                        <h3 className="text-sm font-semibold text-[#1a1a1a]">
                            Pending Regularization Requests ({requests.length})
                        </h3>
                        <p className="text-[11px] text-[#616161]">
                            Approving updates the employee&apos;s attendance record automatically.
                        </p>
                    </div>
                </div>
            </div>

            {feedback ? (
                <p className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                    {feedback}
                </p>
            ) : null}

            {loading ? (
                <div className="flex items-center gap-2 py-2 text-xs text-[#616161]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0078D4]" aria-hidden />
                    Checking pending requests…
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {requests.map((req) => (
                        <div
                            key={req.id}
                            className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 flex flex-col justify-between gap-2.5"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <EmployeeAvatar
                                        name={req.employeeName}
                                        employeeId={req.employeeId}
                                        photoUrl={req.profilePhotoUrl}
                                        size="sm"
                                    />
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold text-[#1a1a1a]">
                                            {req.employeeName}
                                        </p>
                                        <p className="text-[11px] text-[#616161]">
                                            {req.employeeId} · {req.attendanceDate}
                                        </p>
                                    </div>
                                </div>
                                <span className="shrink-0 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                    Pending
                                </span>
                            </div>

                            <div className="text-xs text-[#262626] space-y-1">
                                <p>
                                    Requested IN: <strong>{req.requestedCheckIn || "—"}</strong> · OUT:{" "}
                                    <strong>{req.requestedCheckOut || "—"}</strong>
                                </p>
                                <p className="text-[11px] text-[#616161]">{req.reason}</p>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1 border-t border-gray-200/70">
                                <button
                                    type="button"
                                    disabled={busyId === req.id}
                                    onClick={() => void handleReview(req.id, "reject")}
                                    className="inline-flex items-center gap-1 rounded-[8px] border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                                >
                                    <X className="h-3 w-3" aria-hidden />
                                    Reject
                                </button>
                                <button
                                    type="button"
                                    disabled={busyId === req.id}
                                    onClick={() => void handleReview(req.id, "approve")}
                                    className="inline-flex items-center gap-1 rounded-[8px] bg-emerald-600 hover:bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
                                >
                                    {busyId === req.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                                    ) : (
                                        <Check className="h-3 w-3" aria-hidden />
                                    )}
                                    Approve
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, Loader2, Plus, X } from "lucide-react";

type RegItem = {
    id: number;
    attendanceDate: string;
    requestedCheckIn: string;
    requestedCheckOut: string;
    reason: string;
    status: "pending" | "approved" | "rejected";
    adminNote: string;
};

export default function AttendanceRegularizationPanel({
    todayIso,
    onApprovedRefresh,
}: {
    todayIso: string;
    onApprovedRefresh?: () => void;
}) {
    const [requests, setRequests] = useState<RegItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [attendanceDate, setAttendanceDate] = useState(todayIso);
    const [checkInTime, setCheckInTime] = useState("09:30");
    const [checkOutTime, setCheckOutTime] = useState("18:30");
    const [reason, setReason] = useState("");

    const loadRequests = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/employee/attendance/regularize", { cache: "no-store" });
            const data = await res.json().catch(() => ({}));
            if (res.ok && Array.isArray(data.requests)) {
                setRequests(data.requests as RegItem[]);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const t = window.setTimeout(() => void loadRequests(), 0);
        return () => window.clearTimeout(t);
    }, [loadRequests]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setSubmitting(true);
        try {
            const res = await fetch("/api/employee/attendance/regularize", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    attendanceDate,
                    checkInTime,
                    checkOutTime,
                    reason,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to submit request");
            }
            setSuccess("Regularization request submitted for Admin review.");
            setReason("");
            setOpen(false);
            await loadRequests();
            onApprovedRefresh?.();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to submit request");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-semibold text-[#1a1a1a] flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-[#0078D4]" aria-hidden />
                        Attendance Regularization
                    </h3>
                    <p className="text-xs text-[#616161]">
                        Forgot to punch or faced GPS/network issues? Request a correction.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        setError("");
                        setSuccess("");
                        setOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                    Request Regularization
                </button>
            </div>

            {success ? (
                <p className="rounded-[6px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                    {success}
                </p>
            ) : null}

            {loading ? (
                <div className="flex items-center gap-2 py-2 text-xs text-[#616161]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0078D4]" aria-hidden />
                    Loading requests…
                </div>
            ) : requests.length === 0 ? (
                <p className="text-xs text-[#616161]">No regularization requests submitted yet.</p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {requests.slice(0, 6).map((req) => (
                        <div
                            key={req.id}
                            className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 px-3 py-2 text-xs space-y-1"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-[#1a1a1a]">{req.attendanceDate}</span>
                                <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                        req.status === "approved"
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : req.status === "rejected"
                                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                                            : "bg-amber-50 text-amber-800 border border-amber-200"
                                    }`}
                                >
                                    {req.status}
                                </span>
                            </div>
                            <p className="text-[11px] text-[#262626]">
                                IN: <strong>{req.requestedCheckIn || "—"}</strong> · OUT:{" "}
                                <strong>{req.requestedCheckOut || "—"}</strong>
                            </p>
                            <p className="text-[11px] text-[#616161] truncate" title={req.reason}>
                                {req.reason}
                            </p>
                            {req.adminNote ? (
                                <p className="text-[10px] text-[#0078D4] truncate">Admin: {req.adminNote}</p>
                            ) : null}
                        </div>
                    ))}
                </div>
            )}

            {open ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04163b]/60 px-4 py-6 backdrop-blur-xs">
                    <div className="w-full max-w-md overflow-hidden rounded-[12px] border border-gray-200/80 bg-white shadow-2xl">
                        <div className="flex items-center justify-between bg-[#04163b] px-4 py-3 text-white">
                            <h4 className="text-sm font-semibold">Request Attendance Regularization</h4>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="rounded p-1 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                            >
                                <X className="h-4 w-4" aria-hidden />
                            </button>
                        </div>

                        <form onSubmit={(e) => void handleSubmit(e)} className="p-4 space-y-3 text-xs">
                            {error ? (
                                <p className="rounded-[6px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                                    {error}
                                </p>
                            ) : null}

                            <div>
                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                    Attendance Date *
                                </label>
                                <input
                                    type="date"
                                    required
                                    max={todayIso}
                                    value={attendanceDate}
                                    onChange={(e) => setAttendanceDate(e.target.value)}
                                    className="w-full rounded-[6px] border border-gray-200 bg-white px-3 py-2 text-xs text-[#1a1a1a]"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                                <div>
                                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                        Check-In Time
                                    </label>
                                    <input
                                        type="time"
                                        value={checkInTime}
                                        onChange={(e) => setCheckInTime(e.target.value)}
                                        className="w-full rounded-[6px] border border-gray-200 bg-white px-3 py-2 text-xs text-[#1a1a1a]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                        Check-Out Time
                                    </label>
                                    <input
                                        type="time"
                                        value={checkOutTime}
                                        onChange={(e) => setCheckOutTime(e.target.value)}
                                        className="w-full rounded-[6px] border border-gray-200 bg-white px-3 py-2 text-xs text-[#1a1a1a]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                    Reason *
                                </label>
                                <textarea
                                    required
                                    rows={3}
                                    placeholder="e.g. Missed punch due to client site visit / network issue"
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    className="w-full rounded-[6px] border border-gray-200 bg-white px-3 py-2 text-xs text-[#1a1a1a]"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="rounded-[6px] border border-gray-200 bg-[#F5F5F7] px-3.5 py-2 text-xs font-medium text-[#262626] cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                                >
                                    {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                                    Submit Request
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

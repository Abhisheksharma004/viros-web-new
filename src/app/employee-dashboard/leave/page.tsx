"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { collectLeaveRequestErrors, countLeaveDays } from "@/lib/leaveValidation";
import {
    type EmployeeLeaveRequestRow,
    type LeaveDayType,
    LeaveRequestsSection,
    formatLeaveDisplayDate,
    getTodayIso,
    isLeaveRequestIncomplete,
} from "@/components/employee-dashboard/EmployeeLeaveRequestList";
import {
    AlertCircle,
    AlertTriangle,
    Calendar,
    CalendarDays,
    CheckCircle2,
    Clock,
    FileText,
    Info,
    Loader2,
    Paperclip,
    Plus,
    RotateCcw,
    Send,
    Undo2,
    X,
} from "lucide-react";

type DayType = LeaveDayType;
type LeaveRequestRow = EmployeeLeaveRequestRow;

type LeavePolicy = {
    id: number;
    code: string;
    name: string;
    description: string;
    days_per_year: number;
    accrual_cycle: string;
    half_day_allowed: boolean;
    document_required: boolean;
    min_notice_days: number;
    max_consecutive_days: number;
    requires_approval: boolean;
    all_months_applicable: boolean;
    applicable_months: number[];
    applicable_from_joining: boolean;
    months_after_joining: number;
    max_days_per_request: number;
    max_days_per_month: number;
    min_days_per_request: number;
    enforce_remaining_balance_cap: boolean;
    must_use_full_balance_when_low: boolean;
    full_balance_threshold_days: number;
    max_requests_per_month: number;
    max_requests_per_year: number;
    min_gap_days_between_requests: number;
    weekdays_only: boolean;
    allow_backdated_leave: boolean;
    max_advance_booking_days: number;
};

type OrgSettings = {
    fiscal_year_start_month: number;
    default_min_notice_days: number;
    max_consecutive_days_default: number;
    allow_half_day: boolean;
    count_weekends_in_leave: boolean;
};

type LeaveBalance = {
    policy_id: number;
    code: string;
    name: string;
    accrual_cycle: string;
    paid?: boolean;
    total: number;
    used: number;
    remaining: number;
};

const CARD_COLORS = [
    { accent: "text-[#0078D4]", bar: "bg-[#0078D4]" },
    { accent: "text-emerald-700", bar: "bg-emerald-500" },
    { accent: "text-[#04163b]", bar: "bg-[#04163b]" },
    { accent: "text-amber-700", bar: "bg-amber-500" },
    { accent: "text-violet-700", bar: "bg-violet-500" },
    { accent: "text-rose-700", bar: "bg-rose-500" },
];

const INPUT =
    "h-10 w-full rounded-[6px] border border-gray-200 bg-white px-3 text-sm font-medium text-[#1a1a1a] outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20 transition-colors";
const LABEL = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]";

function addDays(iso: string, days: number) {
    const d = new Date(iso + "T12:00:00");
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function policyHints(policy: LeavePolicy, settings: OrgSettings, joiningDate: string | null) {
    const hints: string[] = [];
    const notice = policy.min_notice_days || settings.default_min_notice_days;
    if (notice > 0) hints.push(`Apply at least ${notice} day(s) before leave starts.`);
    if (policy.max_advance_booking_days > 0) {
        hints.push(`Book up to ${policy.max_advance_booking_days} days in advance.`);
    }
    if (!policy.all_months_applicable && policy.applicable_months.length > 0) {
        hints.push("Only allowed in specific months (see policy).");
    }
    if (policy.applicable_from_joining && joiningDate) {
        hints.push(`Available ${policy.months_after_joining} month(s) after joining.`);
    }
    if (policy.document_required) hints.push("Supporting document required.");
    if (policy.half_day_allowed && settings.allow_half_day) {
        hints.push("Half-day allowed on a single date.");
    } else {
        hints.push("Full-day only for this leave type.");
    }
    if (policy.requires_approval) hints.push("Manager approval required.");
    return hints;
}

function LeaveAlertPopup({
    open,
    onClose,
    variant = "error",
    messages = [],
    title,
    subtitle,
}: {
    open: boolean;
    onClose: () => void;
    variant?: "error" | "success";
    messages?: string[];
    title?: string;
    subtitle?: string;
}) {
    const isSuccess = variant === "success";

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    if (!open) return null;
    if (isSuccess && !title) return null;
    if (!isSuccess && messages.length === 0) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="leave-alert-title"
            onClick={onClose}
        >
            <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
            <div
                className="relative max-h-[min(85dvh,520px)] w-full max-w-md overflow-y-auto rounded-t-[12px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-none sm:rounded-[10px]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-4 sm:p-5">
                    <div
                        className={`flex items-start gap-3 rounded-[8px] border px-4 py-3.5 text-sm ${
                            isSuccess
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-red-200 bg-red-50 text-red-800"
                        }`}
                    >
                        {isSuccess ? (
                            <CheckCircle2
                                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                                aria-hidden
                            />
                        ) : (
                            <AlertCircle
                                className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                                aria-hidden
                            />
                        )}
                        <div className="min-w-0 flex-1">
                            {isSuccess ? (
                                <>
                                    <p id="leave-alert-title" className="font-semibold leading-snug">
                                        {title}
                                    </p>
                                    {subtitle ? (
                                        <p className="mt-0.5 text-xs sm:text-sm leading-snug">{subtitle}</p>
                                    ) : null}
                                </>
                            ) : (
                                <>
                                    <p
                                        id="leave-alert-title"
                                        className="text-xs font-semibold uppercase tracking-wider text-red-700"
                                    >
                                        {messages.length === 1
                                            ? "Cannot submit leave"
                                            : `${messages.length} issues found`}
                                    </p>
                                    {messages.length === 1 ? (
                                        <p className="mt-1.5 font-medium leading-snug">
                                            {messages[0]}
                                        </p>
                                    ) : (
                                        <ul className="mt-2 list-none space-y-1.5">
                                            {messages.map((msg) => (
                                                <li
                                                    key={msg}
                                                    className="flex gap-2 font-medium leading-snug"
                                                >
                                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                                                    {msg}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`mt-4 flex h-10 w-full items-center justify-center rounded-[6px] text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer ${
                            isSuccess
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : "bg-[#0078D4] hover:bg-[#106ebe]"
                        }`}
                    >
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
}

function LeaveApplyModal({
    open,
    onClose,
    onSuccess,
    today,
    policies,
    settings,
    joiningDate,
    balances,
    existingRequests,
    initialPolicyId,
    workingDays,
}: {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
    today: string;
    policies: LeavePolicy[];
    settings: OrgSettings;
    joiningDate: string | null;
    balances: LeaveBalance[];
    existingRequests: LeaveRequestRow[];
    /** When set, pre-selects this leave type when the modal opens (e.g. from balance card click). */
    initialPolicyId?: number | null;
    workingDays?: number[];
}) {
    const [policyId, setPolicyId] = useState<number>(() => {
        if (initialPolicyId != null && policies.some((p) => p.id === initialPolicyId)) {
            return initialPolicyId;
        }
        return policies[0]?.id ?? 0;
    });
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [dayType, setDayType] = useState<DayType>("full");
    const [reason, setReason] = useState("");
    const [attachmentName, setAttachmentName] = useState("");
    const [alertOpen, setAlertOpen] = useState(false);
    const [alertMessages, setAlertMessages] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const showAlert = useCallback((messages: string[]) => {
        if (messages.length === 0) return;
        setAlertMessages(messages);
        setAlertOpen(true);
    }, []);

    const effectivePolicyId = policies.some((p) => p.id === policyId)
        ? policyId
        : (policies[0]?.id ?? 0);
    const selectedPolicy = policies.find((p) => p.id === effectivePolicyId);
    const selectedBalance = balances.find((b) => b.policy_id === effectivePolicyId);
    const remaining = selectedBalance?.remaining ?? 0;
    const hasQuota = selectedPolicy?.accrual_cycle !== "none" && (selectedBalance?.total ?? 0) > 0;

    const halfDayEnabled =
        Boolean(selectedPolicy?.half_day_allowed) && settings.allow_half_day;
    const effectiveDayType: DayType = halfDayEnabled ? dayType : "full";

    const requestedDays = useMemo(
        () =>
            countLeaveDays(startDate, endDate, effectiveDayType, {
                weekdaysOnly: selectedPolicy?.weekdays_only,
                excludeWeekends: !settings.count_weekends_in_leave,
                workingDays,
            }),
        [startDate, endDate, effectiveDayType, selectedPolicy, settings.count_weekends_in_leave, workingDays],
    );

    const minDate = useMemo(() => {
        if (!selectedPolicy) return today;
        if (selectedPolicy.allow_backdated_leave) return "";
        const notice = selectedPolicy.min_notice_days || settings.default_min_notice_days;
        return addDays(today, notice);
    }, [selectedPolicy, settings.default_min_notice_days, today]);

    const maxDate = useMemo(() => {
        if (!selectedPolicy?.max_advance_booking_days) return "";
        return addDays(today, selectedPolicy.max_advance_booking_days);
    }, [selectedPolicy, today]);

    const resetForm = useCallback(() => {
        setPolicyId(policies[0]?.id ?? 0);
        setStartDate("");
        setEndDate("");
        setDayType("full");
        setReason("");
        setAttachmentName("");
        setAlertOpen(false);
        setAlertMessages([]);
    }, [policies]);

    const handleClose = useCallback(() => {
        resetForm();
        onClose();
    }, [onClose, resetForm]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        window.addEventListener("keydown", onKeyDown);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = prev;
        };
    }, [open, handleClose]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPolicy) {
            showAlert(["No leave type available."]);
            return;
        }

        const balanceRemaining = hasQuota ? remaining : 999;
        const clientErrors = collectLeaveRequestErrors({
            policy: selectedPolicy,
            settings,
            joiningDate,
            startDate,
            endDate,
            dayType: effectiveDayType,
            requestedDays,
            balanceRemaining,
            existingRequests: existingRequests.map((r) => ({
                id: r.id,
                policy_id: r.policy_id,
                policy_code: r.policy_code,
                days: r.days,
                day_type: r.day_type,
                start_date: r.start_date,
                end_date: r.end_date,
                status: r.status,
            })),
            attachmentName,
            reason,
        });
        if (clientErrors.length > 0) {
            showAlert(clientErrors);
            return;
        }

        try {
            setIsSubmitting(true);
            const resp = await fetch("/api/employee/leave", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    policy_id: effectivePolicyId,
                    start_date: startDate,
                    end_date: endDate,
                    day_type: effectiveDayType,
                    reason,
                    attachment_name: attachmentName,
                }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                const apiMessages = Array.isArray(data.messages)
                    ? data.messages.filter((m: unknown) => typeof m === "string")
                    : [];
                if (apiMessages.length > 0) {
                    showAlert(apiMessages);
                    return;
                }
                showAlert([
                    typeof data.message === "string" ? data.message : "Submit failed",
                ]);
                return;
            }
            resetForm();
            onClose();
            onSuccess();
        } catch (error) {
            showAlert([
                error instanceof Error ? error.message : "Failed to submit request",
            ]);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!open) return null;

    const hints = selectedPolicy ? policyHints(selectedPolicy, settings, joiningDate) : [];

    return (
        <>
            <LeaveAlertPopup
                open={alertOpen}
                variant="error"
                messages={alertMessages}
                onClose={() => setAlertOpen(false)}
            />
            <div
            className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-modal-title"
            onClick={handleClose}
        >
            <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />

            <div
                className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[12px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-[min(92vh,880px)] sm:rounded-[10px]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="relative shrink-0 overflow-hidden border-b border-white/10 bg-[#04163b] px-4 py-4 sm:px-6">
                    <div
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                        aria-hidden
                    />
                    <div className="relative z-10 flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 text-white">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4] border border-white/20">
                                <FileText className="h-5 w-5" aria-hidden />
                            </span>
                            <div>
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8]">
                                    Time-Off Request
                                </span>
                                <h2 id="leave-modal-title" className="text-base sm:text-lg font-semibold leading-tight">
                                    Apply for leave
                                </h2>
                                <p className="text-xs text-white/75">
                                    Rules follow company leave policy
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
                >
                    <div className="space-y-4 p-4 sm:p-5">
                        {policies.length === 0 ? (
                            <p className="text-sm text-[#616161]">
                                No active leave policies. Contact HR.
                            </p>
                        ) : (
                            <>
                                <div>
                                    <label htmlFor="modal-leave-type" className={LABEL}>
                                        Leave type
                                    </label>
                                    <select
                                        id="modal-leave-type"
                                        value={effectivePolicyId || ""}
                                        onChange={(e) => setPolicyId(Number(e.target.value))}
                                        className={INPUT}
                                    >
                                        {policies.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.name} ({p.code})
                                            </option>
                                        ))}
                                    </select>
                                    {selectedPolicy?.description && (
                                        <p className="mt-1.5 text-xs text-[#616161]">
                                            {selectedPolicy.description}
                                        </p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="modal-start-date" className={LABEL}>
                                            From date
                                        </label>
                                        <div className="relative">
                                            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                                            <input
                                                id="modal-start-date"
                                                type="date"
                                                min={minDate || undefined}
                                                max={maxDate || undefined}
                                                value={startDate}
                                                onChange={(e) => {
                                                    setStartDate(e.target.value);
                                                    if (endDate && e.target.value > endDate) {
                                                        setEndDate(e.target.value);
                                                    }
                                                }}
                                                className={`${INPUT} pl-10`}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor="modal-end-date" className={LABEL}>
                                            To date
                                        </label>
                                        <div className="relative">
                                            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                                            <input
                                                id="modal-end-date"
                                                type="date"
                                                min={startDate || minDate || undefined}
                                                max={maxDate || undefined}
                                                value={endDate}
                                                onChange={(e) => setEndDate(e.target.value)}
                                                className={`${INPUT} pl-10`}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {halfDayEnabled && (
                                    <div>
                                        <span className={LABEL}>Duration</span>
                                        <div className="grid grid-cols-3 gap-2">
                                            {(
                                                [
                                                    { value: "full", label: "Full" },
                                                    { value: "first-half", label: "1st half" },
                                                    { value: "second-half", label: "2nd half" },
                                                ] as const
                                            ).map((opt) => {
                                                const active = effectiveDayType === opt.value;
                                                return (
                                                    <button
                                                        key={opt.value}
                                                        type="button"
                                                        onClick={() => setDayType(opt.value)}
                                                        className={`rounded-[6px] border py-2 text-xs font-semibold transition sm:text-sm cursor-pointer ${
                                                            active
                                                                ? "border-[#0078D4] bg-[#0078D4]/10 text-[#0078D4]"
                                                                : "border-gray-200 bg-white text-[#262626] hover:bg-[#F5F5F7]"
                                                        }`}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {startDate && endDate && endDate >= startDate && (
                                    <div className="flex items-center gap-3 rounded-[6px] border border-[#0078D4]/25 bg-[#0078D4]/[0.06] px-3.5 py-2.5">
                                        <CalendarDays className="h-5 w-5 shrink-0 text-[#0078D4]" />
                                        <div className="min-w-0 text-sm">
                                            <p className="font-semibold text-[#04163b]">
                                                {requestedDays} day{requestedDays === 1 ? "" : "s"}{" "}
                                                requested
                                            </p>
                                            <p className="truncate text-xs text-[#616161]">
                                                {formatLeaveDisplayDate(startDate)}
                                                {startDate !== endDate &&
                                                    ` → ${formatLeaveDisplayDate(endDate)}`}
                                            </p>
                                            {hasQuota && (
                                                <p className="mt-0.5 text-xs font-semibold text-[#0078D4]">
                                                    {remaining} day{remaining === 1 ? "" : "s"}{" "}
                                                    remaining
                                                </p>
                                            )}
                                            {selectedPolicy?.accrual_cycle === "none" && (
                                                <p className="mt-0.5 text-xs font-medium text-[#616161]">
                                                    Granted as per policy (no fixed quota)
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <div className="rounded-[6px] border border-gray-200/70 bg-[#F5F5F7]/70 p-3.5">
                                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#04163b]">
                                        <Info className="h-3.5 w-3.5 text-[#0078D4]" aria-hidden />
                                        Policy conditions
                                    </p>
                                    <ul className="space-y-1 text-xs text-[#616161]">
                                        {hints.map((h) => (
                                            <li key={h} className="flex gap-2">
                                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#0078D4]" />
                                                {h}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div>
                                    <label htmlFor="modal-reason" className={LABEL}>
                                        Reason
                                    </label>
                                    <textarea
                                        id="modal-reason"
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        rows={3}
                                        placeholder="Why do you need this leave?"
                                        className="w-full resize-none rounded-[6px] border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-[#1a1a1a] outline-none placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="modal-attachment" className={LABEL}>
                                        Attachment{" "}
                                        {selectedPolicy?.document_required ? (
                                            <span className="text-red-600">*</span>
                                        ) : (
                                            <span className="font-normal normal-case text-[#616161]">
                                                (optional)
                                            </span>
                                        )}
                                    </label>
                                    <label
                                        htmlFor="modal-attachment"
                                        className="flex min-h-[2.75rem] cursor-pointer touch-manipulation items-center gap-2.5 rounded-[6px] border border-dashed border-gray-300 bg-[#F5F5F7]/70 px-3.5 py-2.5 transition hover:border-[#0078D4] hover:bg-[#0078D4]/[0.05]"
                                    >
                                        <Paperclip className="h-4 w-4 shrink-0 text-[#616161]" />
                                        <span className="truncate text-xs sm:text-sm font-medium text-[#262626]">
                                            {attachmentName || "Medical certificate or document"}
                                        </span>
                                        <input
                                            id="modal-attachment"
                                            type="file"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            className="sr-only"
                                            onChange={(e) =>
                                                setAttachmentName(e.target.files?.[0]?.name ?? "")
                                            }
                                        />
                                    </label>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="sticky bottom-0 flex shrink-0 flex-col gap-2 border-t border-gray-100 bg-[#F5F5F7]/80 p-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-5">
                        <div className="grid grid-cols-2 gap-2 sm:contents">
                            <button
                                type="button"
                                onClick={() => resetForm()}
                                disabled={isSubmitting}
                                className="inline-flex h-10 w-full touch-manipulation items-center justify-center gap-1.5 rounded-[6px] border border-gray-200 bg-white px-4 text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-60 sm:w-auto cursor-pointer"
                            >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                                Clear
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="inline-flex h-10 w-full touch-manipulation items-center justify-center rounded-[6px] border border-gray-200 bg-white px-4 text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] sm:hidden cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting || policies.length === 0}
                            className="inline-flex h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 text-sm font-semibold text-white shadow-xs disabled:opacity-60 sm:h-10 sm:w-auto cursor-pointer transition-colors"
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            ) : (
                                <Send className="h-4 w-4" aria-hidden />
                            )}
                            {isSubmitting ? "Submitting…" : "Submit request"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
        </>
    );
}

export default function EmployeeLeaveRequestPage() {
    const today = useMemo(() => getTodayIso(), []);

    const [policies, setPolicies] = useState<LeavePolicy[]>([]);
    const [settings, setSettings] = useState<OrgSettings | null>(null);
    const [joiningDate, setJoiningDate] = useState<string | null>(null);
    const [balances, setBalances] = useState<LeaveBalance[]>([]);
    const [requests, setRequests] = useState<LeaveRequestRow[]>([]);
    const [workingDays, setWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
    const [upcomingHolidays, setUpcomingHolidays] = useState<
        Array<{ id: number; title: string; start_date: string; end_date: string | null }>
    >([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [pageAlertOpen, setPageAlertOpen] = useState(false);
    const [pageAlertMessages, setPageAlertMessages] = useState<string[]>([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [modalInitialPolicyId, setModalInitialPolicyId] = useState<number | null>(null);
    const [successAlertOpen, setSuccessAlertOpen] = useState(false);
    const [withdrawSuccessOpen, setWithdrawSuccessOpen] = useState(false);
    const [withdrawBusyId, setWithdrawBusyId] = useState<number | null>(null);
    const [withdrawConfirmTarget, setWithdrawConfirmTarget] = useState<LeaveRequestRow | null>(null);
    const [isWithdrawing, setIsWithdrawing] = useState(false);

    /** Opens apply-leave modal; pass policyId from a balance card to pre-select that leave type. */
    const openLeaveApplyModal = useCallback((policyId?: number) => {
        if (policyId != null && Number.isFinite(policyId) && policyId > 0) {
            setModalInitialPolicyId(policyId);
        } else {
            setModalInitialPolicyId(null);
        }
        setModalOpen(true);
    }, []);

    const closeLeaveApplyModal = useCallback(() => {
        setModalOpen(false);
        setModalInitialPolicyId(null);
    }, []);

    const fetchLeaveData = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const resp = await fetch("/api/employee/leave", { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string" ? data.message : "Failed to load leave data",
                );
            }
            setPolicies(Array.isArray(data.policies) ? data.policies : []);
            setSettings(data.settings ?? null);
            setUpcomingHolidays(Array.isArray(data.upcoming_holidays) ? data.upcoming_holidays : []);
            setJoiningDate(data.joining_date ?? null);
            setBalances(Array.isArray(data.balances) ? data.balances : []);
            setRequests(Array.isArray(data.requests) ? data.requests : []);
            setWorkingDays(Array.isArray(data.working_days) ? data.working_days : [1, 2, 3, 4, 5]);
        } catch (error) {
            console.error("Load leave data failed:", error);
            const msg =
                error instanceof Error ? error.message : "Failed to load leave data";
            setLoadError(msg);
            setPageAlertMessages([msg]);
            setPageAlertOpen(true);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void fetchLeaveData();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [fetchLeaveData]);

    const promptWithdrawLeave = useCallback((row: LeaveRequestRow) => {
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
            setWithdrawSuccessOpen(true);
            void fetchLeaveData();
        } catch (error) {
            console.error("Withdraw leave failed:", error);
            const msg =
                error instanceof Error ? error.message : "Failed to withdraw leave";
            setPageAlertMessages([msg]);
            setPageAlertOpen(true);
        } finally {
            setIsWithdrawing(false);
            setWithdrawBusyId(null);
        }
    }, [withdrawConfirmTarget, isWithdrawing, fetchLeaveData]);

    const balanceCards = useMemo(() => {
        return balances
            .filter((b) => b.accrual_cycle !== "none" || b.total > 0)
            .map((b, idx) => ({
                ...b,
                ...CARD_COLORS[idx % CARD_COLORS.length],
            }));
    }, [balances]);

    const defaultHints = useMemo(() => {
        if (!policies.length || !settings) return [];
        return policyHints(policies[0], settings, joiningDate).slice(0, 4);
    }, [policies, settings, joiningDate]);

    const recentRequests = useMemo(
        () => requests.filter((r) => isLeaveRequestIncomplete(r, today)),
        [requests, today],
    );

    return (
        <div className="w-full space-y-2.5 sm:space-y-3">
            <LeaveAlertPopup
                open={pageAlertOpen}
                variant="error"
                messages={pageAlertMessages}
                onClose={() => {
                    setPageAlertOpen(false);
                    setPageAlertMessages([]);
                }}
            />
            <LeaveAlertPopup
                open={successAlertOpen}
                variant="success"
                title="Request submitted"
                subtitle="Your manager will review it shortly."
                onClose={() => setSuccessAlertOpen(false)}
            />
            <LeaveAlertPopup
                open={withdrawSuccessOpen}
                variant="success"
                title="Leave withdrawn"
                subtitle="Your leave request has been cancelled."
                onClose={() => setWithdrawSuccessOpen(false)}
            />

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
            {settings && modalOpen && (
                <LeaveApplyModal
                    key={`${modalInitialPolicyId ?? "default"}`}
                    open={modalOpen}
                    onClose={closeLeaveApplyModal}
                    onSuccess={() => {
                        setSuccessAlertOpen(true);
                        void fetchLeaveData();
                    }}
                    today={today}
                    policies={policies}
                    settings={settings}
                    joiningDate={joiningDate}
                    balances={balances}
                    existingRequests={requests}
                    initialPolicyId={modalInitialPolicyId}
                    workingDays={workingDays}
                />
            )}

            {/* Fluent Dark Navy Hero */}
            <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-3.5 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                    aria-hidden
                />
                <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            Leave Management
                        </span>
                        <h2 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                            Leave Balance &amp; Requests
                        </h2>
                        <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                            Tap any leave card to apply — policy rules are verified automatically.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                            href="/employee-dashboard/history"
                            className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
                        >
                            <Clock className="h-3.5 w-3.5" aria-hidden />
                            <span>Leave history</span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => openLeaveApplyModal()}
                            disabled={policies.length === 0 || isLoading}
                            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 cursor-pointer"
                        >
                            <Plus className="h-4 w-4" aria-hidden />
                            <span>Apply leave</span>
                        </button>
                    </div>
                </div>
            </div>

            {loadError && (
                <button
                    type="button"
                    onClick={() => {
                        setPageAlertMessages([loadError]);
                        setPageAlertOpen(true);
                    }}
                    className="flex w-full items-start gap-2 rounded-[8px] border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 hover:bg-amber-100/80 cursor-pointer"
                >
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <span>
                        {loadError}
                        <span className="mt-0.5 block text-xs font-semibold text-amber-800">
                            Tap to view details
                        </span>
                    </span>
                </button>
            )}

            {isLoading ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center gap-2.5 rounded-[8px] border border-gray-200/80 bg-white py-12 text-xs font-medium text-[#616161] shadow-xs">
                    <Loader2 className="h-7 w-7 animate-spin text-[#0078D4]" />
                    <p>Loading leave balances…</p>
                </div>
            ) : (
                <>
                    {upcomingHolidays.length > 0 ? (
                        <div className="rounded-[10px] border border-[#0078D4]/20 bg-white px-3.5 py-2.5 shadow-xs flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0078D4] mr-1">
                                <Calendar className="h-3.5 w-3.5" aria-hidden />
                                Upcoming Holidays:
                            </span>
                            {upcomingHolidays.map((h) => (
                                <span
                                    key={h.id}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200/80 bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-medium text-[#1a1a1a]"
                                >
                                    <span>{h.title}</span>
                                    <span className="text-[#616161] font-mono text-[10px]">{h.start_date}</span>
                                </span>
                            ))}
                        </div>
                    ) : null}

                    {balanceCards.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
                            {balanceCards.map((b) => {
                                const isUnpaidOrNoQuota = b.paid === false || b.accrual_cycle === "none" || b.total === 0;
                                const displayValue = isUnpaidOrNoQuota && b.total === 0 ? b.used : b.remaining;
                                const displaySubtext = isUnpaidOrNoQuota && b.total === 0 ? "days taken" : "days left";
                                const displayFooter = isUnpaidOrNoQuota && b.total === 0 ? "Unpaid / No Quota Limit" : `${b.used}/${b.total} used`;
                                const pct = b.total > 0 ? Math.round((b.used / b.total) * 100) : 0;
                                return (
                                    <button
                                        key={b.policy_id}
                                        type="button"
                                        onClick={() => openLeaveApplyModal(b.policy_id)}
                                        className="group flex flex-col justify-between rounded-[8px] border border-gray-200/80 bg-white p-3.5 text-left shadow-xs touch-manipulation transition-all hover:border-[#0078D4]/40 hover:shadow-sm active:scale-[0.98] sm:p-4 cursor-pointer"
                                        aria-label={`Apply for ${b.name}`}
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="line-clamp-2 text-xs font-semibold text-[#1a1a1a] sm:text-sm">
                                                    {b.name}
                                                </p>
                                                <span className="shrink-0 rounded-[6px] bg-[#F5F5F7] border border-gray-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#616161]">
                                                    {b.code}
                                                </span>
                                            </div>
                                            <div className="mt-2.5 flex items-baseline gap-1.5">
                                                <span className={`text-2xl font-bold tabular-nums sm:text-3xl ${b.accent}`}>
                                                    {displayValue}
                                                </span>
                                                <span className="text-[11px] font-medium text-[#616161] sm:text-xs">
                                                    {displaySubtext}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="mt-3">
                                            <div className="h-1.5 overflow-hidden rounded-full bg-[#F5F5F7]">
                                                <div
                                                    className={`h-full rounded-full ${b.bar}`}
                                                    style={{ width: `${isUnpaidOrNoQuota && b.total === 0 ? 0 : Math.min(100, pct)}%` }}
                                                />
                                            </div>
                                            <p className="mt-1.5 text-[11px] font-medium text-[#616161]">
                                                {displayFooter}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-[8px] border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-[#616161] sm:px-6">
                            No quota-based leave policies configured. You can still apply using the button above.
                        </div>
                    )}

                    {defaultHints.length > 0 && (
                        <div className="rounded-[8px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4">
                            <div className="flex items-center gap-2 mb-2.5">
                                <span className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-[#0078D4]/10 text-[#0078D4]">
                                    <Info className="h-3.5 w-3.5" aria-hidden />
                                </span>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1a1a1a]">
                                    Before you apply
                                </h3>
                            </div>
                            <ul className="grid gap-1.5 text-xs leading-relaxed text-[#616161] sm:grid-cols-2">
                                {defaultHints.map((h) => (
                                    <li key={h} className="flex items-start gap-2">
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0078D4]" />
                                        <span>{h}</span>
                                    </li>
                                ))}
                                {joiningDate && (
                                    <li className="flex items-start gap-2 sm:col-span-2">
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0078D4]" />
                                        <span>Joining date: {formatLeaveDisplayDate(joiningDate)}</span>
                                    </li>
                                )}
                            </ul>
                        </div>
                    )}

                    <LeaveRequestsSection
                        title="Recent requests"
                        subtitle={`${recentRequests.length} current or upcoming request${recentRequests.length === 1 ? "" : "s"}`}
                        rows={recentRequests}
                        emptyMessage={
                            requests.length === 0
                                ? "No leave requests yet."
                                : "No pending or upcoming leave. View leave history for past or rejected requests."
                        }
                        showWithdrawAction
                        showNewRequestButton
                        onNewRequest={() => openLeaveApplyModal()}
                        policiesAvailable={policies.length > 0}
                        withdrawBusyId={withdrawBusyId}
                        onWithdraw={(r) => promptWithdrawLeave(r)}
                    />
                </>
            )}
        </div>
    );
}

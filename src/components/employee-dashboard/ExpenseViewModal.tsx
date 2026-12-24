"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, Trash2, X } from "lucide-react";
import type { EmployeeExpenseRow } from "@/lib/employeeExpenses";
import {
    formatCurrency,
    formatExpenseDate,
    formatExpenseDateTime,
    getExpenseStatusLabel,
    getExpenseStatusStyles,
    isEmployeeEditableExpenseStatus,
    resolveExpenseApprovedAmount,
} from "@/lib/employeeExpenseUi";

type ExpenseViewModalProps = {
    expense: EmployeeExpenseRow | null;
    onClose: () => void;
    onEdit?: (expense: EmployeeExpenseRow) => void;
    onDelete?: (expense: EmployeeExpenseRow) => Promise<void>;
};

function ViewField({
    label,
    value,
    className = "",
    multiline,
}: {
    label: string;
    value: string;
    className?: string;
    multiline?: boolean;
}) {
    return (
        <div className={`rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5 ${className}`}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">{label}</p>
            <p
                className={`mt-0.5 text-sm font-medium text-[#1a1a1a] ${multiline ? "whitespace-pre-wrap break-words" : "break-words"}`}
            >
                {value}
            </p>
        </div>
    );
}

export default function ExpenseViewModal({ expense, onClose, onEdit, onDelete }: ExpenseViewModalProps) {
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (!expense) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [expense, onClose]);

    if (!expense) return null;

    const canModify = isEmployeeEditableExpenseStatus(expense.status) && onEdit && onDelete;

    const handleDelete = async () => {
        const label = expense.status === "rework" ? "rework expense" : "draft expense";
        if (!onDelete || !window.confirm(`Remove this ${label}?`)) return;
        setIsDeleting(true);
        try {
            await onDelete(expense);
            onClose();
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:px-4 sm:py-6">
            <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={onClose} />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="expense-view-title"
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
                            Expense Claim
                        </span>
                        <h3 id="expense-view-title" className="text-base sm:text-lg font-semibold text-white">
                            Expense details
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="relative z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] bg-white/10 text-white transition hover:bg-white/20"
                        aria-label="Close"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                    <div className="mb-4 flex items-center justify-between gap-3 rounded-[8px] border border-[#0078D4]/20 bg-[#0078D4]/[0.06] px-4 py-3">
                        <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getExpenseStatusStyles(expense.status)}`}
                        >
                            {getExpenseStatusLabel(expense.status)}
                        </span>
                        <p className="text-xl font-bold tabular-nums text-[#04163b]">{formatCurrency(expense.amount)}</p>
                    </div>

                    {expense.status === "approved" ? (
                        <div className="mb-4 rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3">
                            <p className="text-xs font-medium text-emerald-800">Approved amount</p>
                            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-900">
                                {formatCurrency(resolveExpenseApprovedAmount(expense) ?? expense.amount)}
                            </p>
                            {(resolveExpenseApprovedAmount(expense) ?? expense.amount) < expense.amount ? (
                                <p className="mt-1 text-xs text-amber-800">
                                    Partial approval (claimed {formatCurrency(expense.amount)})
                                </p>
                            ) : null}
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                        <ViewField
                            label="Expense ID"
                            value={expense.expense_id}
                            className="sm:col-span-2"
                        />
                        <ViewField label="Date" value={formatExpenseDate(expense.expense_date)} />
                        <ViewField label="Category" value={expense.category} />
                        <ViewField label="Payment mode" value={expense.payment_mode} />
                        <ViewField
                            label="Receipt ref."
                            value={expense.receipt_reference?.trim() || "—"}
                        />
                        {expense.from_address?.trim() ? (
                            <ViewField
                                label="From address"
                                value={expense.from_address}
                                className="sm:col-span-2"
                                multiline
                            />
                        ) : null}
                        {expense.to_address?.trim() ? (
                            <ViewField
                                label="To address"
                                value={expense.to_address}
                                className="sm:col-span-2"
                                multiline
                            />
                        ) : null}
                        <ViewField
                            label="Description"
                            value={expense.title}
                            className="sm:col-span-2"
                            multiline
                        />
                        <ViewField
                            label="Submitted"
                            value={formatExpenseDateTime(expense.created_at)}
                            className="sm:col-span-2"
                        />
                        {expense.status === "rejected" && expense.reject_reason?.trim() ? (
                            <div className="rounded-[6px] border border-red-200 bg-red-50 px-3 py-2.5 sm:col-span-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-red-800">Rejection reason</p>
                                <p className="mt-1 text-sm font-medium text-red-900 whitespace-pre-wrap break-words">
                                    {expense.reject_reason}
                                </p>
                            </div>
                        ) : null}
                        {expense.status === "rework" ? (
                            <div className="rounded-[6px] border border-orange-200 bg-orange-50 px-3 py-2.5 sm:col-span-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-800">Rework note</p>
                                <p className="mt-1 text-sm font-medium text-orange-900 whitespace-pre-wrap break-words">
                                    {expense.reject_reason?.trim() || "Admin sent this expense back for corrections."}
                                </p>
                            </div>
                        ) : null}
                    </div>
                </div>

                <div className="flex shrink-0 flex-col gap-2 border-t border-gray-100 bg-[#F5F5F7]/70 px-4 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6">
                    {canModify ? (
                        <>
                            <button
                                type="button"
                                onClick={() => void handleDelete()}
                                disabled={isDeleting}
                                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[6px] border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-60 sm:w-auto cursor-pointer"
                            >
                                {isDeleting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                ) : (
                                    <Trash2 className="h-4 w-4" aria-hidden />
                                )}
                                Delete
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    onEdit(expense);
                                    onClose();
                                }}
                                disabled={isDeleting}
                                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[6px] border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#262626] transition hover:bg-[#F5F5F7] disabled:opacity-60 sm:w-auto cursor-pointer"
                            >
                                <Pencil className="h-4 w-4" aria-hidden />
                                Edit
                            </button>
                        </>
                    ) : null}
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isDeleting}
                        className="min-h-10 w-full cursor-pointer rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 sm:w-auto"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

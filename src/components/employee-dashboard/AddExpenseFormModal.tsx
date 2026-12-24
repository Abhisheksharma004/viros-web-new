"use client";

import { useEffect, useMemo, useState } from "react";
import { IndianRupee, Loader2, Plus, Send, X } from "lucide-react";
import { todayDateOnly } from "@/lib/dateOnly";

const modalInputClass =
    "h-10 w-full rounded-[6px] border border-gray-200 bg-white px-3 text-sm font-medium text-[#1a1a1a] outline-none placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20 transition-colors";
const modalLabelClass = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]";

export type AddExpenseFormValues = {
    expense_date: string;
    category: string;
    from_address: string;
    to_address: string;
    title: string;
    amount: string;
    payment_mode: string;
    receipt_reference: string;
};

type AddExpenseFormModalProps = {
    open: boolean;
    categories: string[];
    paymentModes: string[];
    onClose: () => void;
    onSubmit: (form: AddExpenseFormValues) => Promise<void>;
    /** When set, the modal opens in edit mode with pre-filled values. */
    initialValues?: AddExpenseFormValues | null;
    /** Restrict expense date to this calendar month (YYYY-MM). */
    month?: string;
};

export function expenseRowToFormValues(
    expense: {
        expense_date: string;
        category: string;
        from_address: string | null;
        to_address: string | null;
        title: string;
        amount: number;
        payment_mode: string;
        receipt_reference: string | null;
    },
): AddExpenseFormValues {
    return {
        expense_date: expense.expense_date,
        category: expense.category,
        from_address: expense.from_address ?? "",
        to_address: expense.to_address ?? "",
        title: expense.title,
        amount: String(expense.amount),
        payment_mode: expense.payment_mode,
        receipt_reference: expense.receipt_reference ?? "",
    };
}

function getMonthDateBounds(month: string) {
    const [y, m] = month.split("-").map(Number);
    const start = `${month}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const end = `${month}-${String(lastDay).padStart(2, "0")}`;
    return { min: start, max: end };
}

export function emptyExpenseForm(todayIso: string): AddExpenseFormValues {
    return {
        expense_date: todayIso,
        category: "",
        from_address: "",
        to_address: "",
        title: "",
        amount: "",
        payment_mode: "",
        receipt_reference: "",
    };
}

export default function AddExpenseFormModal({
    open,
    categories,
    paymentModes,
    onClose,
    onSubmit,
    initialValues = null,
    month,
}: AddExpenseFormModalProps) {
    const isEdit = Boolean(initialValues);
    const dateBounds = useMemo(() => (month ? getMonthDateBounds(month) : null), [month]);

    const [form, setForm] = useState<AddExpenseFormValues>(() =>
        emptyExpenseForm(todayDateOnly()),
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!open) return;
        const timer = window.setTimeout(() => {
            if (initialValues) {
                setForm(initialValues);
            } else {
                const d = new Date();
                const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                const defaultDate =
                    dateBounds && today >= dateBounds.min && today <= dateBounds.max
                        ? today
                        : dateBounds?.max ?? today;
                setForm(emptyExpenseForm(defaultDate));
            }
            setError("");
            setIsSubmitting(false);
        }, 0);
        return () => window.clearTimeout(timer);
    }, [open, initialValues, dateBounds]);

    if (!open) return null;

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError("");
        try {
            await onSubmit(form);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to submit expense");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4 sm:py-6">
            <div
                className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                aria-hidden
                onClick={() => {
                    if (!isSubmitting) onClose();
                }}
            />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-expense-title"
                className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[12px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-[min(90vh,720px)] sm:rounded-[10px]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="relative flex shrink-0 items-start justify-between gap-4 overflow-hidden border-b border-white/10 bg-[#04163b] px-4 py-4 sm:px-6">
                    <div
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                        aria-hidden
                    />
                    <div className="relative z-10 min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8]">
                            Expense Entry
                        </span>
                        <h3
                            id="add-expense-title"
                            className="mt-0.5 flex items-center gap-2 text-base sm:text-lg font-semibold text-white"
                        >
                            <Plus className="h-4 w-4 shrink-0 text-[#38bdf8]" aria-hidden />
                            {isEdit ? "Edit expense" : "Add expense"}
                        </h3>
                        <p className="mt-0.5 text-xs text-white/75">
                            {isEdit
                                ? "Update this entry, then submit for admin approval when ready"
                                : "Save as draft — submit the full month when ready"}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            if (!isSubmitting) onClose();
                        }}
                        disabled={isSubmitting}
                        className="relative z-10 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
                        aria-label="Close"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <form onSubmit={(e) => void handleSubmit(e)} className="flex min-h-0 flex-1 flex-col">
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                        {error ? (
                            <p className="rounded-[6px] border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                                {error}
                            </p>
                        ) : null}

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="modal_expense_date" className={modalLabelClass}>
                                    Expense date *
                                </label>
                                <input
                                    id="modal_expense_date"
                                    name="expense_date"
                                    type="date"
                                    required
                                    min={dateBounds?.min}
                                    max={dateBounds?.max}
                                    value={form.expense_date}
                                    onChange={handleChange}
                                    className={modalInputClass}
                                />
                            </div>
                            <div>
                                <label htmlFor="modal_category" className={modalLabelClass}>
                                    Category *
                                </label>
                                <select
                                    id="modal_category"
                                    name="category"
                                    required
                                    value={form.category}
                                    onChange={handleChange}
                                    className={modalInputClass}
                                >
                                    <option value="">Select category</option>
                                    {categories.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="modal_from_address" className={modalLabelClass}>
                                    From address
                                </label>
                                <input
                                    id="modal_from_address"
                                    name="from_address"
                                    type="text"
                                    placeholder="Starting location"
                                    value={form.from_address}
                                    onChange={handleChange}
                                    className={modalInputClass}
                                />
                            </div>
                            <div>
                                <label htmlFor="modal_to_address" className={modalLabelClass}>
                                    To address
                                </label>
                                <input
                                    id="modal_to_address"
                                    name="to_address"
                                    type="text"
                                    placeholder="Destination"
                                    value={form.to_address}
                                    onChange={handleChange}
                                    className={modalInputClass}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="modal_title" className={modalLabelClass}>
                                Title / description *
                            </label>
                            <input
                                id="modal_title"
                                name="title"
                                type="text"
                                required
                                placeholder="e.g. Client visit cab fare"
                                value={form.title}
                                onChange={handleChange}
                                className={modalInputClass}
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="modal_amount" className={modalLabelClass}>
                                    Amount (₹) *
                                </label>
                                <div className="relative">
                                    <IndianRupee
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]"
                                        aria-hidden
                                    />
                                    <input
                                        id="modal_amount"
                                        name="amount"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        required
                                        placeholder="0.00"
                                        value={form.amount}
                                        onChange={handleChange}
                                        className={`${modalInputClass} pl-9`}
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="modal_payment_mode" className={modalLabelClass}>
                                    Payment mode *
                                </label>
                                <select
                                    id="modal_payment_mode"
                                    name="payment_mode"
                                    required
                                    value={form.payment_mode}
                                    onChange={handleChange}
                                    className={modalInputClass}
                                >
                                    <option value="">Select mode</option>
                                    {paymentModes.map((m) => (
                                        <option key={m} value={m}>
                                            {m}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="modal_receipt_reference" className={modalLabelClass}>
                                Receipt / bill no.
                            </label>
                            <input
                                id="modal_receipt_reference"
                                name="receipt_reference"
                                type="text"
                                placeholder="Optional reference number"
                                value={form.receipt_reference}
                                onChange={handleChange}
                                className={modalInputClass}
                            />
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-gray-100 bg-[#F5F5F7]/70 px-4 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="inline-flex h-10 items-center justify-center rounded-[6px] border border-gray-200 bg-white px-4 text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 cursor-pointer"
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            ) : (
                                <Send className="h-4 w-4" aria-hidden />
                            )}
                            {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Save draft"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

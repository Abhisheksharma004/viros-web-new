"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Eye,
    Loader2,
    Pencil,
    Plus,
    Receipt,
    RefreshCw,
    Send,
    Trash2,
    Wallet,
} from "lucide-react";
import AddExpenseFormModal, {
    type AddExpenseFormValues,
    expenseRowToFormValues,
} from "@/components/employee-dashboard/AddExpenseFormModal";
import ExpenseViewModal from "@/components/employee-dashboard/ExpenseViewModal";
import type { EmployeeExpenseRow, EmployeeMonthClaimInfo } from "@/lib/employeeExpenses";
import {
    formatCurrencyWhole,
    formatExpenseDate,
    getExpenseStatusLabel,
    getExpenseStatusStyles,
    isEmployeeEditableExpenseStatus,
} from "@/lib/employeeExpenseUi";

type ExpenseSummary = {
    totalAmount: number;
    expenseCount: number;
    pendingCount: number;
    draftCount: number;
    draftAmount: number;
};

type ExpensesPayload = {
    expenses: EmployeeExpenseRow[];
    summary: ExpenseSummary;
    monthClaim: EmployeeMonthClaimInfo;
    month: string;
    categories: string[];
    paymentModes: string[];
};

const EMPTY_MONTH_CLAIM: EmployeeMonthClaimInfo = {
    status: "empty",
    draftCount: 0,
    draftAmount: 0,
    reworkCount: 0,
    reworkAmount: 0,
    submitCount: 0,
    submitAmount: 0,
    submittedCount: 0,
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    canAdd: true,
    canSubmit: false,
    canEdit: true,
};

function ExpenseReworkNote({ note }: { note: string | null }) {
    if (!note?.trim()) return null;
    return (
        <p className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-snug text-orange-800 sm:line-clamp-3">
            
            {note.trim()}
        </p>
    );
}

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

type ExpenseStatusFilter = "all" | "rejected" | "pending" | "draft" | "rework";

function parseStatusFilter(value: string | null): ExpenseStatusFilter {
    if (value === "rejected" || value === "pending" || value === "draft" || value === "rework") {
        return value;
    }
    return "all";
}

function getStatusFilterLabel(filter: ExpenseStatusFilter): string {
    if (filter === "all") return "matching";
    return getExpenseStatusLabel(filter).toLowerCase();
}

function excludeApprovedExpenses(expenses: EmployeeExpenseRow[]) {
    return expenses.filter((exp) => exp.status !== "approved");
}

function AddExpensePageInner() {
    const searchParams = useSearchParams();
    const initialStatus = parseStatusFilter(searchParams.get("status"));

    const [month, setMonth] = useState(() => getTodayIso().slice(0, 7));
    const [expenses, setExpenses] = useState<EmployeeExpenseRow[]>([]);
    const [summary, setSummary] = useState<ExpenseSummary>({
        totalAmount: 0,
        expenseCount: 0,
        pendingCount: 0,
        draftCount: 0,
        draftAmount: 0,
    });
    const [monthClaim, setMonthClaim] = useState<EmployeeMonthClaimInfo>(EMPTY_MONTH_CLAIM);
    const [categories, setCategories] = useState<string[]>([]);
    const [paymentModes, setPaymentModes] = useState<string[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [successAlert, setSuccessAlert] = useState<{ open: boolean; message: string }>({
        open: false,
        message: "",
    });

    const [addModalOpen, setAddModalOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<EmployeeExpenseRow | null>(null);
    const [viewExpense, setViewExpense] = useState<EmployeeExpenseRow | null>(null);
    const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [statusFilter, setStatusFilter] = useState<ExpenseStatusFilter>(initialStatus);

    const loadExpenses = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const response = await fetch(
                `/api/employee/expenses?month=${encodeURIComponent(month)}&limit=50&excludeApproved=true`,
                { cache: "no-store" },
            );
            const data = (await response.json().catch(() => ({}))) as ExpensesPayload & {
                message?: string;
            };

            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load expenses");
            }

            setExpenses(excludeApprovedExpenses(Array.isArray(data.expenses) ? data.expenses : []));
            setSummary(
                data.summary ?? {
                    totalAmount: 0,
                    expenseCount: 0,
                    pendingCount: 0,
                    draftCount: 0,
                    draftAmount: 0,
                },
            );
            setMonthClaim(data.monthClaim ?? EMPTY_MONTH_CLAIM);
            if (Array.isArray(data.categories)) setCategories(data.categories);
            if (Array.isArray(data.paymentModes)) setPaymentModes(data.paymentModes);
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Failed to load expenses");
            setExpenses([]);
        } finally {
            setIsLoading(false);
        }
    }, [month]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadExpenses();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadExpenses]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setStatusFilter(parseStatusFilter(searchParams.get("status")));
        }, 0);
        return () => window.clearTimeout(timer);
    }, [searchParams]);

    const monthLabel = useMemo(() => formatMonthLabel(month), [month]);
    const monthShortLabel = useMemo(() => formatMonthShort(month), [month]);

    const filteredExpenses = useMemo(() => {
        if (statusFilter === "all") return expenses;
        return expenses.filter((exp) => exp.status === statusFilter);
    }, [expenses, statusFilter]);

    const handleAddExpense = async (form: AddExpenseFormValues) => {
        const expenseMonth = form.expense_date.slice(0, 7);
        if (expenseMonth !== month) {
            throw new Error(`Expense date must fall within ${formatMonthLabel(month)}`);
        }

        const isEdit = Boolean(editingExpense);
        const url = isEdit
            ? `/api/employee/expenses/${editingExpense!.id}`
            : "/api/employee/expenses";
        const response = await fetch(url, {
            method: isEdit ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                expense_date: form.expense_date,
                category: form.category,
                from_address: form.from_address,
                to_address: form.to_address,
                title: form.title,
                amount: form.amount,
                payment_mode: form.payment_mode,
                receipt_reference: form.receipt_reference,
            }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(typeof data.message === "string" ? data.message : "Failed to save expense");
        }

        setSuccessAlert({
            open: true,
            message:
                typeof data.message === "string"
                    ? data.message
                    : isEdit
                      ? "Expense updated"
                      : "Expense saved as draft",
        });

        setEditingExpense(null);

        if (expenseMonth !== month) {
            setMonth(expenseMonth);
        } else {
            await loadExpenses();
        }
    };

    const handleDeleteExpense = async (expense: EmployeeExpenseRow) => {
        const label = expense.status === "rework" ? "rework expense" : "draft expense";
        if (!window.confirm(`Remove this ${label}?`)) return;
        const response = await fetch(`/api/employee/expenses/${expense.id}`, {
            method: "DELETE",
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(typeof data.message === "string" ? data.message : "Failed to delete expense");
        }
        await loadExpenses();
    };

    const handleSubmitBatch = async () => {
        if (!monthClaim.canSubmit) return;
        const resubmitNote =
            monthClaim.submittedCount > 0
                ? `\n\nThese expense${monthClaim.submitCount === 1 ? "" : "s"} will be sent back for admin review.`
                : `\n\nYou won't be able to add new expenses for ${monthLabel} after this until admin sends items for rework.`;
        if (
            !window.confirm(
                `Submit ${monthClaim.submitCount} expense${monthClaim.submitCount === 1 ? "" : "s"} (${formatCurrencyWhole(monthClaim.submitAmount)}) for admin approval?${resubmitNote}`,
            )
        ) {
            return;
        }

        setIsSubmittingBatch(true);
        setSubmitError("");
        try {
            const response = await fetch("/api/employee/expenses/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ month }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to submit batch");
            }
            setSuccessAlert({
                open: true,
                message: typeof data.message === "string" ? data.message : "Monthly expenses submitted",
            });
            await loadExpenses();
        } catch (error) {
            setSubmitError(error instanceof Error ? error.message : "Failed to submit batch");
        } finally {
            setIsSubmittingBatch(false);
        }
    };

    const openAddModal = () => {
        setEditingExpense(null);
        setAddModalOpen(true);
    };

    const openEditModal = (expense: EmployeeExpenseRow) => {
        setEditingExpense(expense);
        setAddModalOpen(true);
    };

    const stats = [
        {
            label: "Draft total",
            value: formatCurrencyWhole(summary.draftAmount),
            tone: "text-[#1a1a1a]",
            dot: "bg-slate-400",
            hidden: monthClaim.status === "submitted",
        },
        {
            label: "Month total",
            value: formatCurrencyWhole(summary.totalAmount),
            tone: "text-[#0078D4]",
            dot: "bg-[#0078D4]",
            hidden: false,
        },
        {
            label: monthClaim.status === "submitted" ? "Pending" : "Draft entries",
            value:
                monthClaim.status === "submitted"
                    ? String(monthClaim.pendingCount)
                    : String(summary.draftCount),
            tone: monthClaim.status === "submitted" ? "text-amber-700" : "text-[#262626]",
            dot: monthClaim.status === "submitted" ? "bg-amber-500" : "bg-[#04163b]",
            hidden: false,
        },
    ].filter((item) => !item.hidden);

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
                            Expense Workspace
                        </span>
                        <h2 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                            Monthly Expenses
                        </h2>
                        <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                            Add entries throughout the month, then submit in one batch for approval.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openAddModal}
                        disabled={!monthClaim.canAdd}
                        className="inline-flex w-fit items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 cursor-pointer shrink-0"
                    >
                        <Plus className="h-4 w-4" aria-hidden />
                        <span>Add expense</span>
                    </button>
                </div>
            </div>

            {loadError ? (
                <div className="flex flex-col gap-3 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
                    <span>{loadError}</span>
                    <button
                        type="button"
                        onClick={() => void loadExpenses()}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[6px] bg-red-100 px-4 py-2 text-xs font-semibold text-red-800 touch-manipulation cursor-pointer"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                        Retry
                    </button>
                </div>
            ) : null}

            <div className={`grid gap-2 sm:gap-2.5 ${stats.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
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
                            className={`mt-1.5 max-w-full text-[clamp(0.875rem,3vw,1.5rem)] font-bold leading-tight tabular-nums sm:text-2xl ${item.tone}`}
                        >
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>

            {submitError ? (
                <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {submitError}
                </div>
            ) : null}

            <section className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                <div className="border-b border-gray-100 px-3 py-2.5 sm:px-4 sm:py-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                <Receipt className="h-4 w-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold text-[#1a1a1a] sm:text-base">
                                    Expense entries
                                </h2>
                                <p className="truncate text-xs text-[#616161]">
                                    Showing {filteredExpenses.length} of {expenses.length} entries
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
                            Loading expenses…
                        </div>
                    ) : expenses.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-3 px-2 py-12 text-center">
                            <Wallet className="h-10 w-10 text-gray-300" aria-hidden />
                            <p className="text-sm font-medium text-[#1a1a1a]">
                                No expenses for {monthLabel}
                            </p>
                            <p className="max-w-sm text-xs text-[#616161]">
                                Add each expense as a draft, then submit the full month for admin approval.
                            </p>
                            {monthClaim.canAdd ? (
                                <button
                                    type="button"
                                    onClick={openAddModal}
                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[6px] border border-[#0078D4]/30 bg-[#0078D4]/[0.06] px-4 py-2 text-sm font-semibold text-[#0078D4] transition hover:bg-[#0078D4]/[0.12] cursor-pointer"
                                >
                                    <Plus className="h-4 w-4" aria-hidden />
                                    Add your first expense
                                </button>
                            ) : null}
                        </div>
                    ) : filteredExpenses.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-3 px-2 py-12 text-center">
                            <Wallet className="h-10 w-10 text-gray-300" aria-hidden />
                            <p className="text-sm font-medium text-[#616161]">
                                No {getStatusFilterLabel(statusFilter)} expenses for {monthLabel}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2.5 lg:hidden">
                                {filteredExpenses.map((exp) => (
                                    <div
                                        key={exp.id}
                                        className="flex flex-col rounded-[8px] border border-gray-200/80 bg-white shadow-2xs"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setViewExpense(exp)}
                                            className="flex w-full cursor-pointer flex-col gap-2 p-3.5 pb-2.5 text-left touch-manipulation active:scale-[0.99]"
                                        >
                                            <div className="flex items-start justify-between gap-2.5">
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                                                        {exp.expense_id}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] text-[#616161]">
                                                        {formatExpenseDate(exp.expense_date)} · {exp.payment_mode}
                                                    </p>
                                                    <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-[#1a1a1a]">
                                                        {exp.title}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-xs font-medium text-[#0078D4]">
                                                        {exp.category}
                                                    </p>
                                                </div>
                                                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#616161]" aria-hidden />
                                            </div>
                                        </button>
                                        <div className="flex items-center justify-between gap-2 border-t border-gray-100 px-3.5 pb-3 pt-2.5">
                                            <div className="min-w-0 flex-1">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getExpenseStatusStyles(exp.status)}`}
                                                >
                                                    {getExpenseStatusLabel(exp.status)}
                                                </span>
                                                {exp.status === "rework" ? (
                                                    <ExpenseReworkNote note={exp.reject_reason} />
                                                ) : null}
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                {isEmployeeEditableExpenseStatus(exp.status) ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(exp)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-gray-200 text-[#262626] hover:border-[#0078D4]/40 hover:text-[#0078D4] touch-manipulation cursor-pointer"
                                                            aria-label="Edit expense"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => void handleDeleteExpense(exp)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-red-200 text-red-600 hover:bg-red-50 touch-manipulation cursor-pointer"
                                                            aria-label="Delete expense"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </>
                                                ) : null}
                                                <p className="text-sm font-bold tabular-nums text-[#1a1a1a]">
                                                    {formatCurrencyWhole(exp.amount)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="-mx-5 -my-5 hidden overflow-x-auto lg:block">
                                <table className="min-w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-gray-200 bg-[#F5F5F7] text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            <th className="px-5 py-3">Expense ID</th>
                                            <th className="px-4 py-3">Date</th>
                                            <th className="px-4 py-3">Category</th>
                                            <th className="px-4 py-3">Description</th>
                                            <th className="px-4 py-3">Amount</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-5 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredExpenses.map((exp) => (
                                            <tr key={exp.id} className="transition-colors hover:bg-[#0078D4]/[0.04]">
                                                <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-[#0078D4]">
                                                    {exp.expense_id}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-[#262626]">
                                                    {formatExpenseDate(exp.expense_date)}
                                                </td>
                                                <td className="px-4 py-3.5 text-[#262626]">{exp.category}</td>
                                                <td className="max-w-[240px] truncate px-4 py-3.5 font-medium text-[#1a1a1a]">
                                                    {exp.title}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 font-semibold tabular-nums text-[#1a1a1a]">
                                                    {formatCurrencyWhole(exp.amount)}
                                                </td>
                                                <td className="max-w-[220px] px-4 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getExpenseStatusStyles(exp.status)}`}
                                                    >
                                                        {getExpenseStatusLabel(exp.status)}
                                                    </span>
                                                    {exp.status === "rework" ? (
                                                        <ExpenseReworkNote note={exp.reject_reason} />
                                                    ) : null}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {isEmployeeEditableExpenseStatus(exp.status) ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditModal(exp)}
                                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-gray-200 bg-white text-[#262626] transition hover:border-[#0078D4]/40 hover:text-[#0078D4]"
                                                                    title="Edit expense"
                                                                    aria-label="Edit expense"
                                                                >
                                                                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => void handleDeleteExpense(exp)}
                                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                                                                    title="Delete expense"
                                                                    aria-label="Delete expense"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                                                </button>
                                                            </>
                                                        ) : null}
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewExpense(exp)}
                                                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-gray-200 bg-white text-[#262626] transition hover:border-[#0078D4]/40 hover:text-[#0078D4]"
                                                            title="View expense"
                                                            aria-label="View expense"
                                                        >
                                                            <Eye className="h-4 w-4" aria-hidden />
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

                {monthClaim.canSubmit ? (
                    <div className="border-t border-gray-100 bg-[#0078D4]/[0.04] px-4 py-4 sm:px-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#04163b]">Ready to submit?</p>
                                <p className="mt-0.5 text-xs text-[#616161]">
                                    {monthClaim.submitCount} expense
                                    {monthClaim.submitCount === 1 ? "" : "s"}
                                    {monthClaim.reworkCount > 0
                                        ? ` (${monthClaim.reworkCount} rework)`
                                        : monthClaim.draftCount > 0
                                          ? ` (${monthClaim.draftCount} draft)`
                                          : ""}{" "}
                                    · {formatCurrencyWhole(monthClaim.submitAmount)} will be sent to admin for
                                    approval
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => void handleSubmitBatch()}
                                disabled={isSubmittingBatch}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 sm:min-w-[12rem] cursor-pointer"
                            >
                                {isSubmittingBatch ? (
                                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                ) : (
                                    <Send className="h-4 w-4" aria-hidden />
                                )}
                                {isSubmittingBatch ? "Submitting…" : "Submit for approval"}
                            </button>
                        </div>
                    </div>
                ) : null}
            </section>

            {monthClaim.canAdd ? (
                <button
                    type="button"
                    onClick={openAddModal}
                    className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] right-4 z-40 inline-flex h-13 w-13 items-center justify-center rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-white shadow-lg touch-manipulation transition active:scale-95 sm:hidden cursor-pointer"
                    aria-label="Add expense"
                >
                    <Plus className="h-6 w-6" aria-hidden />
                </button>
            ) : null}

            <AddExpenseFormModal
                open={addModalOpen}
                categories={categories}
                paymentModes={paymentModes}
                month={month}
                initialValues={editingExpense ? expenseRowToFormValues(editingExpense) : null}
                onClose={() => {
                    setAddModalOpen(false);
                    setEditingExpense(null);
                }}
                onSubmit={handleAddExpense}
            />

            <ExpenseViewModal
                expense={viewExpense}
                onClose={() => setViewExpense(null)}
                onEdit={openEditModal}
                onDelete={handleDeleteExpense}
            />

            <ExpenseSuccessAlert
                open={successAlert.open}
                message={successAlert.message}
                onClose={() => setSuccessAlert({ open: false, message: "" })}
            />
        </div>
    );
}

function parseExpenseSuccessMessage(message: string) {
    const match = message.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (match) {
        return { title: match[1].trim(), subtitle: match[2].trim() };
    }
    return { title: message, subtitle: "" };
}

export default function AddExpensePage() {
    return (
        <Suspense fallback={null}>
            <AddExpensePageInner />
        </Suspense>
    );
}

function ExpenseSuccessAlert({
    open,
    message,
    onClose,
}: {
    open: boolean;
    message: string;
    onClose: () => void;
}) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    if (!open || !message) return null;

    const { title, subtitle } = parseExpenseSuccessMessage(message);

    return (
        <div
            className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="expense-success-title"
            onClick={onClose}
        >
            <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
            <div
                className="relative w-full max-w-md overflow-hidden rounded-t-[12px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[10px]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
                    <div className="flex items-start gap-3 rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800">
                        <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                            aria-hidden
                        />
                        <div className="min-w-0 flex-1">
                            <p id="expense-success-title" className="font-semibold leading-snug">
                                {title}
                            </p>
                            {subtitle ? (
                                <p className="mt-1 font-medium leading-snug text-emerald-900">
                                    {subtitle}
                                </p>
                            ) : null}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="mt-4 flex min-h-10 w-full items-center justify-center rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold text-white shadow-xs touch-manipulation transition cursor-pointer"
                    >
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
}

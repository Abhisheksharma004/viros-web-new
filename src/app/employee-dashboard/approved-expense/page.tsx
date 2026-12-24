"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Eye,
    Loader2,
    RefreshCw,
    Wallet,
} from "lucide-react";
import ExpenseViewModal from "@/components/employee-dashboard/ExpenseViewModal";
import type { EmployeeExpenseRow } from "@/lib/employeeExpenses";
import {
    formatCurrencyWhole,
    formatExpenseDate,
    getExpenseStatusLabel,
    getExpenseStatusStyles,
    isPartialExpenseApproval,
    resolveExpenseApprovedAmount,
} from "@/lib/employeeExpenseUi";

type ApprovedSummary = {
    totalAmount: number;
    expenseCount: number;
};

type ExpensesPayload = {
    expenses: EmployeeExpenseRow[];
    summary: ApprovedSummary & { pendingCount?: number };
    month: string;
    status?: string | null;
};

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

function getApprovedAmount(exp: EmployeeExpenseRow) {
    return resolveExpenseApprovedAmount(exp) ?? exp.amount;
}

function filterApprovedExpenses(expenses: EmployeeExpenseRow[]) {
    return expenses.filter((exp) => exp.status === "approved");
}

function ApprovedAmountBlock({
    exp,
    align = "right",
}: {
    exp: EmployeeExpenseRow;
    align?: "left" | "right";
}) {
    const approved = getApprovedAmount(exp);
    const partial = isPartialExpenseApproval(exp);
    const alignClass = align === "right" ? "text-right" : "text-left";

    return (
        <div className={alignClass}>
            <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Approved</p>
            <p className="text-sm font-bold tabular-nums text-emerald-900 sm:text-base">
                {formatCurrencyWhole(approved)}
            </p>
            {partial ? (
                <p className="mt-0.5 text-[11px] tabular-nums text-gray-500">
                    Claimed {formatCurrencyWhole(exp.amount)}
                </p>
            ) : null}
        </div>
    );
}

export default function ApprovedExpensePage() {
    const [month, setMonth] = useState(() => getTodayIso().slice(0, 7));
    const [expenses, setExpenses] = useState<EmployeeExpenseRow[]>([]);
    const [summary, setSummary] = useState<ApprovedSummary>({ totalAmount: 0, expenseCount: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [viewExpense, setViewExpense] = useState<EmployeeExpenseRow | null>(null);

    const loadApproved = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        try {
            const response = await fetch(
                `/api/employee/expenses?month=${encodeURIComponent(month)}&status=approved&limit=100`,
                { cache: "no-store" },
            );
            const data = (await response.json().catch(() => ({}))) as ExpensesPayload & {
                message?: string;
            };
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load expenses");
            }

            const approvedExpenses = filterApprovedExpenses(
                Array.isArray(data.expenses) ? data.expenses : [],
            );

            setExpenses(approvedExpenses);
            setSummary({
                totalAmount: Number(data.summary?.totalAmount) || 0,
                expenseCount: Number(data.summary?.expenseCount) || approvedExpenses.length,
            });
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Failed to load approved expenses");
            setExpenses([]);
            setSummary({ totalAmount: 0, expenseCount: 0 });
        } finally {
            setIsLoading(false);
        }
    }, [month]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadApproved();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadApproved]);

    const monthLabel = useMemo(() => formatMonthLabel(month), [month]);
    const monthShortLabel = useMemo(() => formatMonthShort(month), [month]);

    const stats = [
        {
            label: "Approved total",
            value: formatCurrencyWhole(summary.totalAmount),
            tone: "text-[#0078D4]",
            dot: "bg-[#0078D4]",
        },
        {
            label: "Approved entries",
            value: String(summary.expenseCount),
            tone: "text-emerald-700",
            dot: "bg-emerald-500",
        },
    ];

    return (
        <div className="w-full space-y-2.5 sm:space-y-3">
            {/* Fluent Dark Navy Hero */}
            <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-3.5 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                    aria-hidden
                />
                <div className="relative z-10 min-w-0">
                    <span className="inline-flex items-center rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                        Approved Claims
                    </span>
                    <h2 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                        Approved Expenses
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                        Claimed vs approved amounts finalized by admin for each month.
                    </p>
                </div>
            </div>

            {loadError ? (
                <div className="flex flex-col gap-3 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
                    <span>{loadError}</span>
                    <button
                        type="button"
                        onClick={() => void loadApproved()}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[6px] bg-red-100 px-4 py-2 text-xs font-semibold text-red-800 touch-manipulation cursor-pointer"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                        Retry
                    </button>
                </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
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
                            className={`mt-1.5 max-w-full text-[clamp(1rem,3.5vw,1.5rem)] font-bold leading-tight tabular-nums sm:text-2xl ${item.tone}`}
                        >
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>

            <section className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                <div className="border-b border-gray-100 px-3 py-2.5 sm:px-4 sm:py-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-emerald-50 text-emerald-700">
                                <CheckCircle2 className="h-4 w-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold text-[#1a1a1a] sm:text-base">
                                    Approved records ({expenses.length})
                                </h2>
                                <p className="truncate text-xs text-[#616161]">
                                    Claimed vs approved amount for each expense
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
                            Loading approved expenses…
                        </div>
                    ) : expenses.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-3 px-2 py-12 text-center">
                            <Wallet className="h-10 w-10 text-gray-300" aria-hidden />
                            <p className="text-sm font-medium text-[#1a1a1a]">
                                No approved expenses for {monthLabel}
                            </p>
                            <p className="max-w-sm text-xs text-[#616161]">
                                Once admin approves your submitted expenses, they will show up here.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2.5 lg:hidden">
                                {expenses.map((exp) => (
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
                                        <div className="flex items-end justify-between gap-2 border-t border-gray-100 px-3.5 pb-3 pt-2.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getExpenseStatusStyles(exp.status)}`}
                                            >
                                                {getExpenseStatusLabel(exp.status)}
                                            </span>
                                            <ApprovedAmountBlock exp={exp} />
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
                                            <th className="px-4 py-3">Claimed</th>
                                            <th className="px-4 py-3">Approved</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-5 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {expenses.map((exp) => (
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
                                                <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-[#616161]">
                                                    {formatCurrencyWhole(exp.amount)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5">
                                                    <p className="font-semibold tabular-nums text-emerald-700">
                                                        {formatCurrencyWhole(getApprovedAmount(exp))}
                                                    </p>
                                                    {isPartialExpenseApproval(exp) ? (
                                                        <p className="text-[11px] font-medium text-amber-700">
                                                            Partial approval
                                                        </p>
                                                    ) : null}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getExpenseStatusStyles(exp.status)}`}
                                                    >
                                                        {getExpenseStatusLabel(exp.status)}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setViewExpense(exp)}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-gray-200 bg-white text-[#262626] transition hover:border-[#0078D4]/40 hover:text-[#0078D4]"
                                                        title="View expense"
                                                        aria-label="View expense"
                                                    >
                                                        <Eye className="h-4 w-4" aria-hidden />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </section>

            <ExpenseViewModal expense={viewExpense} onClose={() => setViewExpense(null)} />
        </div>
    );
}

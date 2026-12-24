"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Loader2, RefreshCw } from "lucide-react";
import type { EmployeeExpenseMonthlySummary } from "@/lib/employeeExpenses";
import { formatCurrencyWhole } from "@/lib/employeeExpenseUi";

type MonthlyPayload = {
    months: EmployeeExpenseMonthlySummary[];
};

function formatMonthLabel(month: string) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export default function MonthlyHistoryPage() {
    const [months, setMonths] = useState<EmployeeExpenseMonthlySummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const loadMonthlyHistory = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        try {
            const response = await fetch("/api/employee/expenses/monthly?limit=24", {
                cache: "no-store",
            });
            const data = (await response.json().catch(() => ({}))) as MonthlyPayload & {
                message?: string;
            };
            if (!response.ok) {
                throw new Error(
                    typeof data.message === "string" ? data.message : "Failed to load monthly history",
                );
            }
            setMonths(Array.isArray(data.months) ? data.months : []);
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Failed to load monthly history");
            setMonths([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadMonthlyHistory();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadMonthlyHistory]);

    const totals = useMemo(
        () =>
            months.reduce(
                (acc, row) => ({
                    totalCount: acc.totalCount + row.totalCount,
                    totalAmount: acc.totalAmount + row.totalAmount,
                    approvedCount: acc.approvedCount + row.approvedCount,
                    approvedAmount: acc.approvedAmount + row.approvedAmount,
                    rejectedCount: acc.rejectedCount + row.rejectedCount,
                    rejectedAmount: acc.rejectedAmount + row.rejectedAmount,
                    pendingCount: acc.pendingCount + row.pendingCount,
                }),
                {
                    totalCount: 0,
                    totalAmount: 0,
                    approvedCount: 0,
                    approvedAmount: 0,
                    rejectedCount: 0,
                    rejectedAmount: 0,
                    pendingCount: 0,
                },
            ),
        [months],
    );

    const stats = [
        {
            label: "Total expenses",
            value: String(totals.totalCount),
            tone: "text-[#0078D4]",
            dot: "bg-[#0078D4]",
        },
        {
            label: "Approved",
            value: String(totals.approvedCount),
            tone: "text-emerald-700",
            dot: "bg-emerald-500",
        },
        {
            label: "Rejected",
            value: String(totals.rejectedCount),
            tone: "text-red-600",
            dot: "bg-red-500",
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
                        Expense Summary
                    </span>
                    <h2 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                        Monthly Expense History
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                        Month-by-month breakdown of total claimed, approved, rejected, and pending amounts.
                    </p>
                </div>
            </div>

            {loadError ? (
                <div className="flex flex-col gap-3 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
                    <span>{loadError}</span>
                    <button
                        type="button"
                        onClick={() => void loadMonthlyHistory()}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[6px] bg-red-100 px-4 py-2 text-xs font-semibold text-red-800 touch-manipulation cursor-pointer"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                        Retry
                    </button>
                </div>
            ) : null}

            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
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
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                <CalendarDays className="h-4 w-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold text-[#1a1a1a] sm:text-base">Monthly breakdown</h2>
                                <p className="truncate text-xs text-[#616161]">
                                    Month-wise total, approved &amp; rejected
                                </p>
                            </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#F5F5F7] border border-gray-200/70 px-2.5 py-0.5 text-xs font-semibold text-[#616161]">
                            {months.length}
                        </span>
                    </div>
                </div>

                <div className="p-3 sm:p-4">
                    {isLoading ? (
                        <div className="flex min-h-[12rem] flex-col items-center justify-center gap-2 py-10 text-sm text-[#616161]">
                            <Loader2 className="h-7 w-7 animate-spin text-[#0078D4]" aria-hidden />
                            Loading monthly history…
                        </div>
                    ) : months.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-3 px-2 py-12 text-center">
                            <CalendarDays className="h-10 w-10 text-gray-300" aria-hidden />
                            <p className="text-sm font-medium text-[#1a1a1a]">No expense records yet</p>
                            <p className="max-w-sm text-xs text-[#616161]">
                                Your submitted monthly batches will appear here.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2.5 lg:hidden">
                                {months.map((row) => (
                                    <div
                                        key={row.month}
                                        className="rounded-[8px] border border-gray-200/80 bg-white p-3.5 shadow-2xs"
                                    >
                                        <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-2.5">
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-[#1a1a1a]">
                                                    {formatMonthLabel(row.month)}
                                                </p>
                                                <p className="mt-0.5 text-xs text-[#616161]">
                                                    {row.totalCount} expense{row.totalCount === 1 ? "" : "s"}
                                                </p>
                                            </div>
                                            <p className="shrink-0 text-sm font-bold tabular-nums text-[#0078D4]">
                                                {formatCurrencyWhole(row.totalAmount)}
                                            </p>
                                        </div>
                                        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                                            <div className="rounded-[6px] bg-emerald-50 px-2 py-2">
                                                <p className="text-[10px] font-semibold uppercase text-emerald-800">
                                                    Approved
                                                </p>
                                                <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-900">
                                                    {row.approvedCount}
                                                </p>
                                                <p className="text-[11px] font-medium tabular-nums text-emerald-700">
                                                    {formatCurrencyWhole(row.approvedAmount)}
                                                </p>
                                            </div>
                                            <div className="rounded-[6px] bg-red-50 px-2 py-2">
                                                <p className="text-[10px] font-semibold uppercase text-red-800">
                                                    Rejected
                                                </p>
                                                <p className="mt-0.5 text-sm font-bold tabular-nums text-red-900">
                                                    {row.rejectedCount}
                                                </p>
                                                <p className="text-[11px] font-medium tabular-nums text-red-700">
                                                    {formatCurrencyWhole(row.rejectedAmount)}
                                                </p>
                                            </div>
                                            <div className="rounded-[6px] bg-amber-50 px-2 py-2">
                                                <p className="text-[10px] font-semibold uppercase text-amber-800">
                                                    Pending
                                                </p>
                                                <p className="mt-0.5 text-sm font-bold tabular-nums text-amber-900">
                                                    {row.pendingCount}
                                                </p>
                                                <p className="text-[11px] font-medium tabular-nums text-amber-700">
                                                    {formatCurrencyWhole(row.pendingAmount)}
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
                                            <th className="px-5 py-3">Month</th>
                                            <th className="px-4 py-3">Total</th>
                                            <th className="px-4 py-3">Total amount</th>
                                            <th className="px-4 py-3">Approved</th>
                                            <th className="px-4 py-3">Approved amount</th>
                                            <th className="px-4 py-3">Rejected</th>
                                            <th className="px-4 py-3">Rejected amount</th>
                                            <th className="px-5 py-3">Pending</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {months.map((row) => (
                                            <tr key={row.month} className="transition-colors hover:bg-[#0078D4]/[0.04]">
                                                <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-[#1a1a1a]">
                                                    {formatMonthLabel(row.month)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-[#262626]">
                                                    {row.totalCount}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 font-semibold tabular-nums text-[#0078D4]">
                                                    {formatCurrencyWhole(row.totalAmount)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-emerald-700">
                                                    {row.approvedCount}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 font-medium tabular-nums text-emerald-700">
                                                    {formatCurrencyWhole(row.approvedAmount)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-red-600">
                                                    {row.rejectedCount}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 font-medium tabular-nums text-red-600">
                                                    {formatCurrencyWhole(row.rejectedAmount)}
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-3.5 text-amber-700">
                                                    {row.pendingCount}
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
        </div>
    );
}

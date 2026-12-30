"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    CreditCard,
    Download,
    FileText,
    Loader2,
    RefreshCw,
} from "lucide-react";
import { formatPayrollMonthDisplay } from "@/lib/payrollCalculation";
import { downloadPayslipPdf, type PayslipPaymentRecord } from "@/lib/payrollPayslipExport";

type PayrollSummary = {
    slipsCount: number;
    totalNetPaid: number;
    totalGrossEarned: number;
    totalDeductions: number;
};

function formatInr(amount: number): string {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export default function EmployeePayrollHistoryPage() {
    const [payments, setPayments] = useState<PayslipPaymentRecord[]>([]);
    const [summary, setSummary] = useState<PayrollSummary>({
        slipsCount: 0,
        totalNetPaid: 0,
        totalGrossEarned: 0,
        totalDeductions: 0,
    });
    const [loading, setLoading] = useState(true);
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [error, setError] = useState("");

    const loadHistory = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/employee/payroll", { cache: "no-store" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load payment history");
            }
            setPayments(Array.isArray(data.payments) ? (data.payments as PayslipPaymentRecord[]) : []);
            if (data.summary) setSummary(data.summary as PayrollSummary);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load payment history");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadHistory();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadHistory]);

    const handleDownload = async (payment: PayslipPaymentRecord) => {
        if (downloadingId) return;
        setDownloadingId(payment.payslip_number);
        try {
            await downloadPayslipPdf(payment);
        } finally {
            setDownloadingId(null);
        }
    };

    return (
        <div className="space-y-3">
            {/* Header */}
            <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-4 py-4 text-white shadow-xs">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_10%,rgba(0,120,212,0.34),transparent_55%)]" />
                <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            Payroll History
                        </span>
                        <h1 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                            Salary Payment History
                        </h1>
                        <p className="text-xs text-white/75">
                            View all processed salary payouts and download monthly payslips.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            href="/employee-dashboard/payroll/slip"
                            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-3.5 text-xs font-semibold text-white transition-colors"
                        >
                            <FileText className="h-3.5 w-3.5" aria-hidden />
                            Latest Salary Slip
                        </Link>
                    </div>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Total Net Received</p>
                    <p className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">{formatInr(summary.totalNetPaid)}</p>
                </div>
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Total Earned Gross</p>
                    <p className="mt-1 text-lg font-bold text-[#1a1a1a] tabular-nums">{formatInr(summary.totalGrossEarned)}</p>
                </div>
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Total Deductions</p>
                    <p className="mt-1 text-lg font-bold text-rose-600 tabular-nums">{formatInr(summary.totalDeductions)}</p>
                </div>
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Payslips Issued</p>
                    <p className="mt-1 text-lg font-bold text-[#0078D4] tabular-nums">{summary.slipsCount}</p>
                </div>
            </div>

            {loading ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center rounded-[10px] border border-gray-200/80 bg-white shadow-xs">
                    <Loader2 className="h-7 w-7 animate-spin text-[#0078D4]" aria-hidden />
                    <p className="mt-2.5 text-xs font-medium text-[#616161]">Loading payment history…</p>
                </div>
            ) : error ? (
                <div className="rounded-[10px] border border-red-200 bg-white p-6 text-center space-y-3 shadow-xs">
                    <p className="text-sm font-medium text-red-700">{error}</p>
                    <button
                        type="button"
                        onClick={() => void loadHistory()}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0078D4] px-4 py-2 text-xs font-medium text-white cursor-pointer"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                        Retry
                    </button>
                </div>
            ) : payments.length === 0 ? (
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-8 text-center space-y-2 shadow-xs">
                    <CreditCard className="h-10 w-10 text-gray-300 mx-auto" aria-hidden />
                    <p className="text-sm font-semibold text-[#1a1a1a]">No salary payments recorded yet</p>
                    <p className="text-xs text-[#616161]">Processed monthly payouts will appear here.</p>
                </div>
            ) : (
                <div className="rounded-[10px] border border-gray-200/80 bg-white shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[#F5F5F7] border-b border-gray-200/80 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                <tr>
                                    <th className="px-4 py-3">Month</th>
                                    <th className="px-4 py-3">Payslip #</th>
                                    <th className="px-4 py-3">Paid Days</th>
                                    <th className="px-4 py-3">Earned Gross</th>
                                    <th className="px-4 py-3">Deductions</th>
                                    <th className="px-4 py-3">Net Paid</th>
                                    <th className="px-4 py-3">Mode</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {payments.map((p) => {
                                    const deductions =
                                        (Number(p.pf) || 0) +
                                        (Number(p.esi) || 0) +
                                        (Number(p.tds) || 0) +
                                        (Number(p.leave_deduction) || 0) +
                                        (Number(p.absent_deduction) || 0) +
                                        (Number(p.advance_deduction) || 0);
                                    const busy = downloadingId === p.payslip_number;

                                    return (
                                        <tr key={p.payslip_number} className="hover:bg-[#F5F5F7]/60 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-[#1a1a1a] whitespace-nowrap">
                                                {formatPayrollMonthDisplay(p.payroll_month)}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-[#0078D4] font-medium whitespace-nowrap">
                                                {p.payslip_number}
                                            </td>
                                            <td className="px-4 py-3 tabular-nums text-[#262626]">
                                                {p.paid_days}/{p.working_days_in_month}
                                            </td>
                                            <td className="px-4 py-3 tabular-nums text-[#1a1a1a] font-medium">
                                                {formatInr(p.earned_gross)}
                                            </td>
                                            <td className="px-4 py-3 tabular-nums text-rose-600 font-medium">
                                                {formatInr(deductions)}
                                            </td>
                                            <td className="px-4 py-3 tabular-nums text-emerald-700 font-bold">
                                                {formatInr(p.net_payable)}
                                            </td>
                                            <td className="px-4 py-3 uppercase text-[11px] text-[#616161]">
                                                {p.payment_mode.replace(/_/g, " ")}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => void handleDownload(p)}
                                                    className="inline-flex items-center gap-1 rounded-[6px] border border-gray-200/80 bg-[#F5F5F7] hover:bg-gray-200/70 px-2.5 py-1.5 text-[11px] font-medium text-[#1a1a1a] transition-colors cursor-pointer disabled:opacity-50"
                                                >
                                                    {busy ? (
                                                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                                                    ) : (
                                                        <Download className="h-3 w-3 text-[#0078D4]" aria-hidden />
                                                    )}
                                                    PDF
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

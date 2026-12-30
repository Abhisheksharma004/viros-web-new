"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    Banknote,
    Calendar,
    Download,
    FileText,
    Loader2,
    RefreshCw,
} from "lucide-react";
import { formatPayrollMonthDisplay } from "@/lib/payrollCalculation";
import { downloadPayslipPdf, type PayslipPaymentRecord } from "@/lib/payrollPayslipExport";

function formatInr(amount: number): string {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export default function EmployeeSalarySlipPage() {
    const [payments, setPayments] = useState<PayslipPaymentRecord[]>([]);
    const [selectedPayslipNo, setSelectedPayslipNo] = useState<string>("");
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [error, setError] = useState("");

    const loadSlips = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/employee/payroll", { cache: "no-store" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load salary slips");
            }
            const list = Array.isArray(data.payments) ? (data.payments as PayslipPaymentRecord[]) : [];
            setPayments(list);
            if (list.length > 0) {
                setSelectedPayslipNo((prev) =>
                    list.some((item) => item.payslip_number === prev) ? prev : list[0].payslip_number,
                );
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load salary slips");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadSlips();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadSlips]);

    const activeSlip = useMemo(
        () => payments.find((p) => p.payslip_number === selectedPayslipNo) ?? payments[0] ?? null,
        [payments, selectedPayslipNo],
    );

    const handleDownloadPdf = async () => {
        if (!activeSlip || downloading) return;
        setDownloading(true);
        try {
            await downloadPayslipPdf(activeSlip);
        } finally {
            setDownloading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[10px] border border-gray-200/80 bg-white shadow-xs">
                <Loader2 className="h-7 w-7 animate-spin text-[#0078D4]" aria-hidden />
                <p className="mt-2.5 text-xs font-medium text-[#616161]">Loading your salary slips…</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-[10px] border border-red-200 bg-white p-6 text-center space-y-3 shadow-xs">
                <p className="text-sm font-medium text-red-700">{error}</p>
                <button
                    type="button"
                    onClick={() => void loadSlips()}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0078D4] px-4 py-2 text-xs font-medium text-white hover:bg-[#106ebe] cursor-pointer"
                >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                    Retry
                </button>
            </div>
        );
    }

    if (!activeSlip) {
        return (
            <div className="rounded-[10px] border border-gray-200/80 bg-white p-8 text-center space-y-2.5 shadow-xs">
                <FileText className="h-10 w-10 text-gray-300 mx-auto" aria-hidden />
                <h2 className="text-base font-semibold text-[#1a1a1a]">No Salary Slips Available Yet</h2>
                <p className="text-xs text-[#616161] max-w-md mx-auto">
                    Your monthly payslips will appear here once payroll is processed and marked as paid by HR/Accounts.
                </p>
            </div>
        );
    }

    const earnings = activeSlip.snapshot?.earnings;
    const totalDeductions =
        (Number(activeSlip.pf) || 0) +
        (Number(activeSlip.esi) || 0) +
        (Number(activeSlip.tds) || 0) +
        (Number(activeSlip.leave_deduction) || 0) +
        (Number(activeSlip.absent_deduction) || 0) +
        (Number(activeSlip.advance_deduction) || 0);

    return (
        <div className="space-y-3">
            {/* Hero Header */}
            <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-4 py-4 text-white shadow-xs">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_10%,rgba(0,120,212,0.34),transparent_55%)]" />
                <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            Payroll Self-Service
                        </span>
                        <h1 className="mt-1.5 text-lg sm:text-xl font-semibold tracking-tight text-white">
                            Monthly Salary Slip
                        </h1>
                        <p className="text-xs text-white/75">
                            Payslip #{activeSlip.payslip_number} · {formatPayrollMonthDisplay(activeSlip.payroll_month)}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={activeSlip.payslip_number}
                            onChange={(e) => setSelectedPayslipNo(e.target.value)}
                            aria-label="Select payroll month"
                            className="h-9 rounded-[6px] border border-white/20 bg-white/10 px-3 text-xs font-medium text-white outline-none focus:border-[#38bdf8]"
                        >
                            {payments.map((item) => (
                                <option key={item.payslip_number} value={item.payslip_number} className="text-[#1a1a1a]">
                                    {formatPayrollMonthDisplay(item.payroll_month)} ({item.payslip_number})
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            disabled={downloading}
                            onClick={() => void handleDownloadPdf()}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-3.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
                        >
                            {downloading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            ) : (
                                <Download className="h-3.5 w-3.5" aria-hidden />
                            )}
                            Download PDF
                        </button>

                        <Link
                            href="/employee-dashboard/payroll/history"
                            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 hover:bg-white/20 px-3 text-xs font-medium text-white transition-colors"
                        >
                            History
                        </Link>
                    </div>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Net Payable</p>
                    <p className="mt-1 text-lg sm:text-xl font-bold text-emerald-700 tabular-nums">
                        {formatInr(activeSlip.net_payable)}
                    </p>
                </div>
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Earned Gross</p>
                    <p className="mt-1 text-lg sm:text-xl font-bold text-[#1a1a1a] tabular-nums">
                        {formatInr(activeSlip.earned_gross)}
                    </p>
                </div>
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Total Deductions</p>
                    <p className="mt-1 text-lg sm:text-xl font-bold text-rose-600 tabular-nums">
                        {formatInr(totalDeductions)}
                    </p>
                </div>
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Paid Days</p>
                    <p className="mt-1 text-lg sm:text-xl font-bold text-[#0078D4] tabular-nums">
                        {activeSlip.paid_days} / {activeSlip.working_days_in_month}
                    </p>
                </div>
            </div>

            {/* Earnings & Deductions Breakup */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="rounded-[10px] border border-gray-200/80 bg-white p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                        <h2 className="text-sm font-semibold text-[#1a1a1a] flex items-center gap-2">
                            <Banknote className="h-4 w-4 text-emerald-600" aria-hidden />
                            Earnings
                        </h2>
                        <span className="text-xs font-semibold text-[#616161]">
                            CTC Gross: {formatInr(activeSlip.gross_salary)}
                        </span>
                    </div>

                    <div className="space-y-2 text-xs">
                        {earnings ? (
                            <>
                                <div className="flex justify-between py-1 border-b border-gray-100">
                                    <span className="text-[#616161]">Basic Salary</span>
                                    <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(earnings.basic_salary)}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-gray-100">
                                    <span className="text-[#616161]">HRA</span>
                                    <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(earnings.hra)}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-gray-100">
                                    <span className="text-[#616161]">Conveyance Allowance</span>
                                    <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(earnings.conveyance)}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-gray-100">
                                    <span className="text-[#616161]">Special Allowance</span>
                                    <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(earnings.special_allowance)}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-gray-100">
                                    <span className="text-[#616161]">Performance / Bonus</span>
                                    <span className="font-semibold text-[#1a1a1a] tabular-nums">
                                        {formatInr((earnings.performance_allowance || 0) + (earnings.bonus || 0))}
                                    </span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-gray-100">
                                    <span className="text-[#616161]">Other Allowance</span>
                                    <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(earnings.other_allowance)}</span>
                                </div>
                            </>
                        ) : null}
                        <div className="flex justify-between pt-1 text-sm font-semibold">
                            <span className="text-[#1a1a1a]">Earned Gross (Prorated)</span>
                            <span className="text-emerald-700 tabular-nums">{formatInr(activeSlip.earned_gross)}</span>
                        </div>
                    </div>
                </div>

                <div className="rounded-[10px] border border-gray-200/80 bg-white p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                        <h2 className="text-sm font-semibold text-[#1a1a1a] flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-[#0078D4]" aria-hidden />
                            Deductions &amp; Attendance
                        </h2>
                        <span className="text-xs font-medium text-[#616161] uppercase">
                            {activeSlip.payment_mode.replace(/_/g, " ")}
                        </span>
                    </div>

                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-gray-100">
                            <span className="text-[#616161]">Provident Fund (PF)</span>
                            <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(activeSlip.pf)}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-100">
                            <span className="text-[#616161]">ESIC</span>
                            <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(activeSlip.esi)}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-100">
                            <span className="text-[#616161]">TDS</span>
                            <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(activeSlip.tds)}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-100">
                            <span className="text-[#616161]">Unpaid Leave / Absent Deduction</span>
                            <span className="font-semibold text-[#1a1a1a] tabular-nums">
                                {formatInr((Number(activeSlip.leave_deduction) || 0) + (Number(activeSlip.absent_deduction) || 0))}
                            </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-100">
                            <span className="text-[#616161]">Advance Recovery</span>
                            <span className="font-semibold text-[#1a1a1a] tabular-nums">{formatInr(activeSlip.advance_deduction)}</span>
                        </div>
                        <div className="flex justify-between pt-1 text-sm font-semibold">
                            <span className="text-[#1a1a1a]">Total Deductions</span>
                            <span className="text-rose-600 tabular-nums">{formatInr(totalDeductions)}</span>
                        </div>
                    </div>

                    <div className="mt-2 rounded-[8px] bg-[#F5F5F7]/70 border border-gray-200/70 px-3 py-2 text-[11px] text-[#616161] flex flex-wrap gap-x-4 gap-y-1">
                        <span>Present: <strong className="text-[#1a1a1a]">{activeSlip.total_present}</strong></span>
                        <span>Paid Leave: <strong className="text-[#1a1a1a]">{activeSlip.paid_leave}</strong></span>
                        <span>Unpaid Leave: <strong className="text-[#1a1a1a]">{activeSlip.unpaid_leave}</strong></span>
                        <span>Absent: <strong className="text-[#1a1a1a]">{activeSlip.total_absent}</strong></span>
                    </div>
                </div>
            </div>
        </div>
    );
}

"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatPayrollMonthDisplay } from "@/lib/payrollCalculation";
import { downloadPayslipPdf, type PayslipPaymentRecord } from "@/lib/payrollPayslipExport";
import Toast from "@/components/Toast";
import {
    ArrowLeft,
    Banknote,
    CheckCircle2,
    Download,
    Loader2,
    Mail,
    Search,
    X,
} from "lucide-react";

type PayrollPaymentApi = PayslipPaymentRecord & {
    id: number;
    payment_status: string;
};

function formatInr(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);
}

function formatPaidAt(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function PayrollHistoryPage() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-6 w-6 animate-spin text-[#0078D4]" />
                </div>
            }
        >
            <PayrollHistoryContent />
        </Suspense>
    );
}

function PayrollHistoryContent() {
    const searchParams = useSearchParams();
    const initialMonth = searchParams.get("month") ?? new Date().toISOString().slice(0, 7);

    const [payrollMonth, setPayrollMonth] = useState(initialMonth);
    const [search, setSearch] = useState("");
    const [payments, setPayments] = useState<PayrollPaymentApi[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [downloadingId, setDownloadingId] = useState<number | null>(null);
    const [sendingEmailId, setSendingEmailId] = useState<number | null>(null);
    const [feedback, setFeedback] = useState("");

    const [selectedPaymentIds, setSelectedPaymentIds] = useState<number[]>([]);
    const [showBulkEmailConfirmModal, setShowBulkEmailConfirmModal] = useState(false);
    const [isBulkSendingEmail, setIsBulkSendingEmail] = useState(false);
    const [bulkEmailProgress, setBulkEmailProgress] = useState<{ current: number; total: number } | null>(null);

    const fetchPayments = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const params = new URLSearchParams({ limit: "500" });
            if (payrollMonth) params.set("payroll_month", payrollMonth);

            const resp = await fetch(`/api/admin/payroll/payments?${params}`, {
                cache: "no-store",
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string"
                        ? data.message
                        : "Failed to load payment history",
                );
            }
            setPayments(
                Array.isArray(data.payments) ? (data.payments as PayrollPaymentApi[]) : [],
            );
        } catch (error) {
            console.error("Payment history load failed:", error);
            setLoadError(error instanceof Error ? error.message : "Failed to load history");
            setPayments([]);
        } finally {
            setIsLoading(false);
        }
    }, [payrollMonth]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchPayments();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchPayments]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return payments;
        return payments.filter(
            (p) =>
                p.employee_name.toLowerCase().includes(q) ||
                p.employee_id.toLowerCase().includes(q) ||
                p.payslip_number.toLowerCase().includes(q) ||
                p.department.toLowerCase().includes(q),
        );
    }, [payments, search]);

    const totalPaid = useMemo(
        () => filtered.reduce((sum, p) => sum + p.net_payable, 0),
        [filtered],
    );

    const isAllSelected = useMemo(
        () => filtered.length > 0 && filtered.every((p) => selectedPaymentIds.includes(p.id)),
        [filtered, selectedPaymentIds],
    );

    const isSomeSelected = useMemo(
        () =>
            selectedPaymentIds.length > 0 &&
            !isAllSelected &&
            filtered.some((p) => selectedPaymentIds.includes(p.id)),
        [selectedPaymentIds, isAllSelected, filtered],
    );

    const selectedPayments = useMemo(
        () => filtered.filter((p) => selectedPaymentIds.includes(p.id)),
        [filtered, selectedPaymentIds],
    );

    const handleToggleSelectAll = useCallback(() => {
        if (isAllSelected) {
            setSelectedPaymentIds([]);
        } else {
            setSelectedPaymentIds(filtered.map((p) => p.id));
        }
    }, [isAllSelected, filtered]);

    const handleToggleSelectPayment = useCallback((id: number) => {
        setSelectedPaymentIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    }, []);

    const executeBulkSendEmail = useCallback(async () => {
        if (selectedPayments.length === 0 || isBulkSendingEmail) return;

        setIsBulkSendingEmail(true);
        setBulkEmailProgress({ current: 0, total: selectedPayments.length });

        let successCount = 0;
        let failedCount = 0;

        for (let i = 0; i < selectedPayments.length; i++) {
            const payment = selectedPayments[i];
            setBulkEmailProgress({ current: i + 1, total: selectedPayments.length });

            try {
                const resp = await fetch(`/api/admin/payroll/payments/${payment.id}/email`, {
                    method: "POST",
                });
                if (resp.ok) {
                    successCount++;
                } else {
                    failedCount++;
                }
            } catch (error) {
                console.error(`Bulk email error for ${payment.employee_name}:`, error);
                failedCount++;
            }
        }

        setIsBulkSendingEmail(false);
        setBulkEmailProgress(null);
        setShowBulkEmailConfirmModal(false);
        setSelectedPaymentIds([]);
        setFeedback(
            `Bulk email dispatch completed: ${successCount} payslip email(s) sent successfully${
                failedCount > 0 ? `, ${failedCount} failed` : ""
            }.`,
        );
    }, [selectedPayments, isBulkSendingEmail]);

    const handleDownload = async (payment: PayrollPaymentApi) => {
        setDownloadingId(payment.id);
        try {
            const resp = await fetch(
                `/api/admin/payroll/payments/${payment.id}?payslip=1`,
                { cache: "no-store" },
            );
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string"
                        ? data.message
                        : "Failed to load payslip data",
                );
            }
            await downloadPayslipPdf(data.payment as PayrollPaymentApi);
        } catch (error) {
            console.error("Payslip download failed:", error);
        } finally {
            setDownloadingId(null);
        }
    };

    const handleSendEmail = async (payment: PayrollPaymentApi) => {
        setSendingEmailId(payment.id);
        setFeedback("");
        try {
            const resp = await fetch(`/api/admin/payroll/payments/${payment.id}/email`, {
                method: "POST",
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string"
                        ? data.message
                        : "Failed to send payslip email",
                );
            }
            setFeedback(
                typeof data.message === "string"
                    ? data.message
                    : `Payslip ${payment.payslip_number} emailed to ${payment.employee_name}.`,
            );
        } catch (error) {
            console.error("Payslip email failed:", error);
            setFeedback(
                error instanceof Error ? error.message : "Failed to send email",
            );
        } finally {
            setSendingEmailId(null);
        }
    };

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Hero Header Banner */}
            <div className="relative overflow-hidden rounded-[14px] bg-[#04163b] px-4 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute inset-0 opacity-60"
                    style={{
                        background:
                            "radial-gradient(650px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                    }}
                />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            HRMS · Payroll
                        </span>
                        <h1 className="mt-1 text-xl font-light tracking-tight text-white sm:text-2xl">
                            Payment History
                        </h1>
                        <p className="mt-0.5 text-xs text-white/75">
                            Browse disbursed salary payments, download payslip PDFs, and email receipts.
                        </p>
                    </div>
                    <Link
                        href="/admin-dashboard/payroll"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                    >
                        <ArrowLeft className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                        Back to payroll
                    </Link>
                </div>
            </div>

            {feedback ? (
                <Toast
                    message={feedback}
                    type={
                        feedback.toLowerCase().includes("fail") || feedback.toLowerCase().includes("error")
                            ? "error"
                            : "success"
                    }
                    onClose={() => setFeedback("")}
                    duration={4500}
                />
            ) : null}

            {loadError ? (
                <p className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-amber-800">
                    {loadError}
                </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Payments recorded
                        </p>
                        <p className="mt-1 text-2xl font-light tabular-nums text-[#04163b]">
                            {isLoading ? "—" : filtered.length}
                        </p>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#0078D4]/10 text-[#0078D4]">
                        <CheckCircle2 className="h-4.5 w-4.5" aria-hidden />
                    </div>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Total paid
                        </p>
                        <p className="mt-1 text-2xl font-light tabular-nums text-emerald-700">
                            {isLoading ? "—" : formatInr(totalPaid)}
                        </p>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-emerald-50 text-emerald-700">
                        <Banknote className="h-4.5 w-4.5" aria-hidden />
                    </div>
                </div>
            </div>

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between sm:px-5">
                    <div>
                        <p className="text-sm font-semibold text-[#242424]">Payment history</p>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            Salary payments with payslip numbers and receipts.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <input
                            type="month"
                            value={payrollMonth}
                            onChange={(e) => setPayrollMonth(e.target.value)}
                            aria-label="Payroll month"
                            className="h-9 rounded-[10px] border border-gray-300 bg-white px-3 text-xs sm:text-sm font-semibold text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 cursor-pointer"
                        />
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search employee or payslip…"
                                className="h-9 w-full rounded-[10px] border border-gray-300 bg-white pl-8 pr-3 text-xs sm:text-sm text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                            />
                        </div>
                        {selectedPayments.length > 0 ? (
                            <button
                                type="button"
                                onClick={() => setShowBulkEmailConfirmModal(true)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                            >
                                <Mail className="h-3.5 w-3.5" />
                                Send Selected Emails ({selectedPayments.length})
                            </button>
                        ) : null}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200/80">
                        <thead className="bg-[#F5F5F7]/80">
                            <tr>
                                <th className="w-10 px-4 py-2.5 text-center sm:px-5">
                                    <input
                                        type="checkbox"
                                        checked={isAllSelected}
                                        ref={(el) => {
                                            if (el) el.indeterminate = isSomeSelected;
                                        }}
                                        onChange={handleToggleSelectAll}
                                        disabled={filtered.length === 0}
                                        aria-label="Select all payments for email dispatch"
                                        title={
                                            filtered.length === 0
                                                ? "No payments available"
                                                : "Select all payments"
                                        }
                                        className="h-4 w-4 rounded border-gray-300 text-[#0078D4] focus:ring-[#0078D4] cursor-pointer disabled:opacity-40"
                                    />
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Payslip
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Employee
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Month
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Net paid
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Advance recovered
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Paid at
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                    Receipt
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200/70">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-xs sm:text-sm text-[#616161]">
                                        <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#0078D4]" />
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-10 text-center text-xs sm:text-sm text-[#616161]">
                                        No payments found for this period.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((payment) => (
                                    <tr
                                        key={payment.id}
                                        className={`transition-colors hover:bg-[#F5F5F7]/70 ${
                                            selectedPaymentIds.includes(payment.id)
                                                ? "bg-[#0078D4]/5"
                                                : "bg-white"
                                        }`}
                                    >
                                        <td className="w-10 px-4 py-3 text-center sm:px-5">
                                            <input
                                                type="checkbox"
                                                checked={selectedPaymentIds.includes(payment.id)}
                                                onChange={() => handleToggleSelectPayment(payment.id)}
                                                aria-label={`Select ${payment.employee_name} for bulk email`}
                                                className="h-4 w-4 rounded border-gray-300 text-[#0078D4] focus:ring-[#0078D4] cursor-pointer"
                                            />
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm font-semibold text-[#04163b]">
                                            {payment.payslip_number}
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="text-xs sm:text-sm font-semibold text-[#242424]">
                                                {payment.employee_name}
                                            </p>
                                            <p className="text-xs text-[#616161]">{payment.employee_id}</p>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm text-[#616161]">
                                            {formatPayrollMonthDisplay(payment.payroll_month)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-semibold tabular-nums text-emerald-700">
                                            {formatInr(payment.net_payable)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm tabular-nums text-[#0078D4]">
                                            {formatInr(payment.advance_deduction)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm text-[#616161]">
                                            {formatPaidAt(payment.paid_at)}
                                        </td>
                                        <td className="px-4 py-3 text-right sm:px-5">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => void handleDownload(payment)}
                                                    disabled={downloadingId === payment.id}
                                                    className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-gray-200 bg-white px-2.5 text-xs font-semibold text-[#242424] transition-colors hover:border-[#0078D4]/40 hover:bg-[#F5F5F7] disabled:opacity-60"
                                                >
                                                    {downloadingId === payment.id ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    ) : (
                                                        <Download className="h-3.5 w-3.5 text-[#0078D4]" />
                                                    )}
                                                    PDF
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => void handleSendEmail(payment)}
                                                    disabled={sendingEmailId === payment.id}
                                                    className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-emerald-200/80 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:opacity-60"
                                                    title={`Send payslip email to ${payment.employee_name}`}
                                                >
                                                    {sendingEmailId === payment.id ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    ) : (
                                                        <Mail className="h-3.5 w-3.5" />
                                                    )}
                                                    Send Email
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Custom Bulk Email Confirmation Popup Modal */}
            {showBulkEmailConfirmModal ? (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity"
                        onClick={() => !isBulkSendingEmail && setShowBulkEmailConfirmModal(false)}
                    />
                    <div className="relative w-full max-w-lg overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl">
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(16,185,129,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                                        Email Dispatch
                                    </p>
                                    <h3 className="text-lg font-light text-white">Confirm Bulk Payslip Email</h3>
                                    <p className="text-xs text-white/75">
                                        {selectedPayments.length} employee(s) selected for PDF email dispatch
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowBulkEmailConfirmModal(false)}
                                    disabled={isBulkSendingEmail}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5">
                            <div className="max-h-48 overflow-y-auto rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] p-3 space-y-2">
                                {selectedPayments.map((p) => (
                                    <div
                                        key={p.id}
                                        className="flex items-center justify-between text-xs py-1 border-b border-gray-200/70 last:border-0"
                                    >
                                        <div>
                                            <span className="font-semibold text-[#242424]">{p.employee_name}</span>
                                            <span className="ml-1.5 text-[#616161]">({p.payslip_number})</span>
                                        </div>
                                        <span className="font-semibold tabular-nums text-emerald-700">
                                            {formatInr(p.net_payable)}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <p className="mt-3 text-xs text-[#616161] leading-relaxed">
                                Official payslip PDF documents (with logo) will be emailed directly to each selected employee&apos;s registered email address(es).
                            </p>

                            <div className="mt-5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowBulkEmailConfirmModal(false)}
                                    disabled={isBulkSendingEmail}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void executeBulkSendEmail()}
                                    disabled={isBulkSendingEmail}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                                >
                                    {isBulkSendingEmail ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Sending ({bulkEmailProgress?.current ?? 0}/{bulkEmailProgress?.total ?? 0})…
                                        </>
                                    ) : (
                                        <>
                                            <Mail className="h-4 w-4" />
                                            Confirm & Send All ({selectedPayments.length})
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

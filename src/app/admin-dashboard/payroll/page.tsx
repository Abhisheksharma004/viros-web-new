"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import EmployeeAvatar from "@/components/common/EmployeeAvatar";
import { useEmployeePhotoMap } from "@/hooks/useEmployeePhotoMap";
import {
    computeAdvanceDeductionForPayrollMonth,
    type AdvancePaymentStatus,
} from "@/lib/advanceDeductionPreview";
import {
    computePayrollBreakdown,
    formatPayrollMonthDisplay,
    grossFromComponents,
    isCurrentPayrollMonth,
    normalizeAttendanceForPayroll,
    statutoryFromComponents,
} from "@/lib/payrollCalculation";
import { downloadPayslipPdf, type PayslipPaymentRecord } from "@/lib/payrollPayslipExport";
import Toast from "@/components/Toast";
import {
    Banknote,
    Calculator,
    CalendarDays,
    CheckCircle2,
    Download,
    ExternalLink,
    Eye,
    History,
    IndianRupee,
    Loader2,
    Lock,
    Pencil,
    Unlock,
    Wallet,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type SalaryApiRow = {
    id: number;
    employee_id: string;
    full_name: string;
    department: string;
    is_active: boolean;
    basic_salary: number;
    hra: number;
    conveyance: number;
    special_allowance: number;
    performance_allowance: number;
    bonus: number;
    other_allowance: number;
    pf: number;
    esi: number;
    tds: number;
    advance_deduction: number;
    leave_deduction: number;
};

type AdvanceApiRow = {
    employee_id: string;
    amount: number;
    recovered_amount: number;
    recovery_start_month: string;
    monthly_deduction: number;
    emi_months: number;
    status: AdvancePaymentStatus;
};

type AttendanceMonthlyRow = {
    employeeId: string;
    fullName: string;
    present: number;
    late: number;
    absent: number;
    leave: number;
    halfDay: number;
    totalPresent: number;
    totalWorkingDaysInMonth: number;
    totalWorkingDaysToDate: number;
    weekOff?: number;
    holiday?: number;
};

type PayrollPaymentApi = PayslipPaymentRecord & {
    id: number;
    payment_status: string;
};

type PayrollTableRow = {
    salaryId: number;
    employeeId: string;
    employeeName: string;
    department: string;
    grossSalary: number;
    statutoryDeductions: number;
    totalPresent: number;
    totalAbsent: number;
    paidLeave: number;
    unpaidLeave: number;
    netSalary: number;
    leaveDeduction: number;
    absentDeduction: number;
    advanceDeduction: number;
    totalPayable: number;
    payment: PayrollPaymentApi | null;
};

function formatInr(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);
}

function payrollMonthParts(ym: string): { year: number; month: number } | null {
    const [y, m] = ym.split("-").map(Number);
    if (!y || !m || m < 1 || m > 12) return null;
    return { year: y, month: m };
}

export default function PayrollPage() {
    const { write: canWrite, admin: isAdmin } = useModulePermission();
    const employeePhotoMap = useEmployeePhotoMap();
    const [payrollMonth, setPayrollMonth] = useState(() => new Date().toISOString().slice(0, 7));
    const [salaries, setSalaries] = useState<SalaryApiRow[]>([]);
    const [advances, setAdvances] = useState<AdvanceApiRow[]>([]);
    const [attendanceRows, setAttendanceRows] = useState<AttendanceMonthlyRow[]>([]);
    const [payments, setPayments] = useState<PayrollPaymentApi[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [feedback, setFeedback] = useState("");
    const [isMonthLocked, setIsMonthLocked] = useState(false);
    const [lockBusy, setLockBusy] = useState(false);

    useEffect(() => {
        let active = true;
        const checkLock = async () => {
            try {
                const res = await fetch(
                    `/api/admin/payroll/lock?payroll_month=${encodeURIComponent(payrollMonth)}`,
                    { cache: "no-store" },
                );
                const data = await res.json().catch(() => ({}));
                if (active && res.ok) {
                    setIsMonthLocked(Boolean(data.locked));
                }
            } catch {
                // ignore
            }
        };
        void checkLock();
        return () => {
            active = false;
        };
    }, [payrollMonth]);

    const handleToggleMonthLock = async () => {
        if (lockBusy) return;
        setLockBusy(true);
        try {
            const res = await fetch("/api/admin/payroll/lock", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ payroll_month: payrollMonth, locked: !isMonthLocked }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to update lock");
            }
            setIsMonthLocked(Boolean(data.locked));
            setFeedback(typeof data.message === "string" ? data.message : "Updated payroll lock");
        } catch (err) {
            setFeedback(err instanceof Error ? err.message : "Failed to update lock");
        } finally {
            setLockBusy(false);
        }
    };

    const handleExportPayoutCsv = () => {
        const rowsToExport =
            selectedEmployeeIds.length > 0
                ? payrollTableRows.filter((r) => selectedEmployeeIds.includes(r.employeeId))
                : payrollTableRows;
        if (rowsToExport.length === 0) {
            setFeedback("No payroll rows to export.");
            return;
        }
        const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const header = [
            "Employee ID",
            "Employee Name",
            "Department",
            "Payroll Month",
            "Gross Salary",
            "Statutory Deductions",
            "Leave & Absent Deduction",
            "Advance Deduction",
            "Net Payable",
            "Payment Status",
            "Payslip Number",
        ];
        const lines = [
            header.map(esc).join(","),
            ...rowsToExport.map((r) =>
                [
                    r.employeeId,
                    r.employeeName,
                    r.department || "",
                    payrollMonth,
                    r.grossSalary.toFixed(2),
                    r.statutoryDeductions.toFixed(2),
                    (r.leaveDeduction + r.absentDeduction).toFixed(2),
                    r.advanceDeduction.toFixed(2),
                    r.totalPayable.toFixed(2),
                    r.payment ? "Paid" : "Pending",
                    r.payment?.payslip_number ?? "",
                ]
                    .map(esc)
                    .join(","),
            ),
        ];
        const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `payroll-payout-${payrollMonth}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setFeedback(`Exported ${rowsToExport.length} payroll row(s) to CSV.`);
    };
    const [payingEmployeeId, setPayingEmployeeId] = useState<string | null>(null);
    const [downloadingPaymentId, setDownloadingPaymentId] = useState<number | null>(null);
    const [viewDetail, setViewDetail] = useState<PayrollTableRow | null>(null);
    const [payConfirmTarget, setPayConfirmTarget] = useState<PayrollTableRow | null>(null);

    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
    const [showBulkConfirmModal, setShowBulkConfirmModal] = useState(false);
    const [isBulkPaying, setIsBulkPaying] = useState(false);
    const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);

    const fetchPayrollData = useCallback(async () => {
        const parts = payrollMonthParts(payrollMonth);
        if (!parts) return;

        try {
            setLoadError("");
            setIsLoading(true);

            const [salaryResp, advanceResp, attendanceResp, paymentsResp] = await Promise.all([
                fetch("/api/admin/salaries", { cache: "no-store" }),
                fetch("/api/admin/advance-payments", { cache: "no-store" }),
                fetch(
                    `/api/admin/attendance?view=monthly&year=${parts.year}&month=${parts.month}`,
                    { cache: "no-store" },
                ),
                fetch(
                    `/api/admin/payroll/payments?payroll_month=${encodeURIComponent(payrollMonth)}`,
                    { cache: "no-store" },
                ),
            ]);

            const salaryData = await salaryResp.json().catch(() => ({}));
            const advanceData = await advanceResp.json().catch(() => ({}));
            const attendanceData = await attendanceResp.json().catch(() => ({}));
            const paymentsData = await paymentsResp.json().catch(() => ({}));

            if (!salaryResp.ok) {
                throw new Error(
                    typeof salaryData.message === "string"
                        ? salaryData.message
                        : "Failed to load salaries",
                );
            }
            if (!advanceResp.ok) {
                throw new Error(
                    typeof advanceData.message === "string"
                        ? advanceData.message
                        : "Failed to load advances",
                );
            }
            if (!attendanceResp.ok) {
                throw new Error(
                    typeof attendanceData.message === "string"
                        ? attendanceData.message
                        : "Failed to load attendance",
                );
            }

            setSalaries(Array.isArray(salaryData) ? salaryData : []);
            setAdvances(
                Array.isArray(advanceData) ? (advanceData as AdvanceApiRow[]) : [],
            );
            setAttendanceRows(Array.isArray(attendanceData.rows) ? attendanceData.rows : []);
            setPayments(
                Array.isArray(paymentsData.payments)
                    ? (paymentsData.payments as PayrollPaymentApi[])
                    : [],
            );
        } catch (error) {
            console.error("Payroll data load failed:", error);
            setLoadError(error instanceof Error ? error.message : "Failed to load payroll data");
            setSalaries([]);
            setAdvances([]);
            setAttendanceRows([]);
            setPayments([]);
        } finally {
            setIsLoading(false);
        }
    }, [payrollMonth]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchPayrollData();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchPayrollData]);

    const activeSalaries = useMemo(
        () => salaries.filter((s) => s.is_active),
        [salaries],
    );

    const advanceStats = useMemo(() => {
        const active = advances.filter((a) => a.status !== "cancelled");
        const outstanding = active.reduce(
            (sum, a) => sum + Math.max(0, a.amount - a.recovered_amount),
            0,
        );
        const recovering = advances.filter(
            (a) => a.status === "recovering" || a.status === "pending",
        ).length;
        return { outstanding, recovering };
    }, [advances]);

    const paymentsByEmployee = useMemo(
        () => new Map(payments.map((p) => [p.employee_id.toUpperCase(), p])),
        [payments],
    );

    const payrollTableRows = useMemo((): PayrollTableRow[] => {
        const attendanceByEmployee = new Map(
            attendanceRows.map((r) => [r.employeeId.toUpperCase(), r]),
        );

        return activeSalaries.map((salary) => {
            const empKey = salary.employee_id.toUpperCase();
            const att = attendanceByEmployee.get(empKey);
            const payment = paymentsByEmployee.get(empKey) ?? null;
            const gross = grossFromComponents(salary);
            const advanceDeduction = computeAdvanceDeductionForPayrollMonth(
                advances,
                salary.employee_id,
                payrollMonth,
            );
            const breakdown = computePayrollBreakdown(
                gross,
                normalizeAttendanceForPayroll(att),
                advanceDeduction,
                statutoryFromComponents(salary),
            );

            return {
                salaryId: salary.id,
                employeeId: salary.employee_id,
                employeeName: salary.full_name,
                department: salary.department,
                grossSalary: breakdown.grossSalary,
                statutoryDeductions: breakdown.statutoryDeductions,
                totalPresent: breakdown.totalPresent,
                totalAbsent: breakdown.totalAbsent,
                paidLeave: breakdown.paidLeave,
                unpaidLeave: breakdown.unpaidLeave,
                netSalary: breakdown.netSalary,
                leaveDeduction: breakdown.leaveDeduction,
                absentDeduction: breakdown.absentDeduction,
                advanceDeduction: breakdown.advanceDeduction,
                totalPayable: payment ? payment.net_payable : breakdown.totalPayable,
                payment,
            };
        });
    }, [activeSalaries, attendanceRows, advances, payrollMonth, paymentsByEmployee]);

    const executePaySalary = useCallback(
        async (row: PayrollTableRow) => {
            if (row.payment || payingEmployeeId) return;

            setFeedback("");
            setPayingEmployeeId(row.employeeId);
            try {
                const resp = await fetch("/api/admin/payroll/payments", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        employee_id: row.employeeId,
                        payroll_month: payrollMonth,
                        payment_mode: "bank_transfer",
                    }),
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok) {
                    throw new Error(
                        typeof data.message === "string"
                            ? data.message
                            : "Failed to record payment",
                    );
                }
                const payment = data.payment as PayrollPaymentApi | undefined;
                setFeedback(
                    payment
                        ? `Payment successfully recorded for ${row.employeeName} (${formatInr(payment.net_payable)}). Payslip ID: ${payment.payslip_number}`
                        : `Payment recorded for ${row.employeeName}.`,
                );
                setPayConfirmTarget(null);
                await fetchPayrollData();
            } catch (error) {
                console.error("Payroll payment failed:", error);
                setFeedback(
                    error instanceof Error ? error.message : "Failed to record payment",
                );
            } finally {
                setPayingEmployeeId(null);
            }
        },
        [fetchPayrollData, payingEmployeeId, payrollMonth],
    );

    const payableUnpaidRows = useMemo(
        () => payrollTableRows.filter((r) => !r.payment && r.totalPayable > 0),
        [payrollTableRows],
    );

    const selectedRows = useMemo(
        () =>
            payrollTableRows.filter(
                (r) => selectedEmployeeIds.includes(r.employeeId) && !r.payment && r.totalPayable > 0,
            ),
        [payrollTableRows, selectedEmployeeIds],
    );

    const isAllSelected = useMemo(
        () =>
            payableUnpaidRows.length > 0 &&
            payableUnpaidRows.every((r) => selectedEmployeeIds.includes(r.employeeId)),
        [payableUnpaidRows, selectedEmployeeIds],
    );

    const isSomeSelected = useMemo(
        () =>
            selectedEmployeeIds.length > 0 &&
            !isAllSelected &&
            payableUnpaidRows.some((r) => selectedEmployeeIds.includes(r.employeeId)),
        [selectedEmployeeIds, isAllSelected, payableUnpaidRows],
    );

    const selectedTotalPayable = useMemo(
        () => selectedRows.reduce((sum, r) => sum + r.totalPayable, 0),
        [selectedRows],
    );

    const handleToggleSelectAll = useCallback(() => {
        if (isAllSelected) {
            setSelectedEmployeeIds([]);
        } else {
            setSelectedEmployeeIds(payableUnpaidRows.map((r) => r.employeeId));
        }
    }, [isAllSelected, payableUnpaidRows]);

    const handleToggleSelectRow = useCallback((employeeId: string) => {
        setSelectedEmployeeIds((prev) =>
            prev.includes(employeeId)
                ? prev.filter((id) => id !== employeeId)
                : [...prev, employeeId],
        );
    }, []);

    const executeBulkPay = useCallback(async () => {
        if (selectedRows.length === 0 || isBulkPaying) return;

        setIsBulkPaying(true);
        setBulkProgress({ current: 0, total: selectedRows.length });

        let successCount = 0;
        let totalPaidSum = 0;

        for (let i = 0; i < selectedRows.length; i++) {
            const row = selectedRows[i];
            setBulkProgress({ current: i + 1, total: selectedRows.length });

            try {
                const resp = await fetch("/api/admin/payroll/payments", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        employee_id: row.employeeId,
                        payroll_month: payrollMonth,
                        payment_mode: "bank_transfer",
                    }),
                });

                if (resp.ok) {
                    const data = await resp.json().catch(() => ({}));
                    const payment = data.payment as PayrollPaymentApi | undefined;
                    successCount++;
                    totalPaidSum += payment?.net_payable ?? row.totalPayable;
                }
            } catch (error) {
                console.error(`Bulk payment error for ${row.employeeName}:`, error);
            }
        }

        setIsBulkPaying(false);
        setBulkProgress(null);
        setShowBulkConfirmModal(false);
        setSelectedEmployeeIds([]);
        setFeedback(
            `Bulk payment successfully recorded for ${successCount} employee(s) (Total: ${formatInr(totalPaidSum)}).`,
        );
        await fetchPayrollData();
    }, [selectedRows, isBulkPaying, payrollMonth, fetchPayrollData]);

    const handleDownloadPayslip = useCallback(async (payment: PayrollPaymentApi) => {
        setDownloadingPaymentId(payment.id);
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
            setFeedback(error instanceof Error ? error.message : "Failed to generate payslip");
        } finally {
            setDownloadingPaymentId(null);
        }
    }, []);

    const salaryStats = useMemo(() => {
        const totalNet = payrollTableRows.reduce((sum, r) => sum + r.totalPayable, 0);
        const totalAdvanceDeduction = payrollTableRows.reduce(
            (sum, r) => sum + r.advanceDeduction,
            0,
        );
        const avg =
            payrollTableRows.length > 0 ? Math.round(totalNet / payrollTableRows.length) : 0;
        return {
            total: salaries.length,
            active: activeSalaries.length,
            totalNet,
            totalAdvanceDeduction,
            avg,
        };
    }, [payrollTableRows, salaries.length, activeSalaries.length]);

    const tableTotals = useMemo(() => {
        return payrollTableRows.reduce(
            (acc, row) => ({
                totalPresent: acc.totalPresent + row.totalPresent,
                totalAbsent: acc.totalAbsent + row.totalAbsent,
                paidLeave: acc.paidLeave + row.paidLeave,
                unpaidLeave: acc.unpaidLeave + row.unpaidLeave,
                netSalary: acc.netSalary + row.netSalary,
                leaveDeduction: acc.leaveDeduction + row.leaveDeduction,
                absentDeduction: acc.absentDeduction + row.absentDeduction,
                advanceDeduction: acc.advanceDeduction + row.advanceDeduction,
                totalPayable: acc.totalPayable + row.totalPayable,
            }),
            {
                totalPresent: 0,
                totalAbsent: 0,
                paidLeave: 0,
                unpaidLeave: 0,
                netSalary: 0,
                leaveDeduction: 0,
                absentDeduction: 0,
                advanceDeduction: 0,
                totalPayable: 0,
            },
        );
    }, [payrollTableRows]);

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
                            HRMS
                        </span>
                        <h1 className="mt-1 text-xl font-light tracking-tight text-white sm:text-2xl">
                            Payroll
                        </h1>
                        <p className="mt-0.5 text-xs text-white/75">
                            Compute monthly payouts from attendance, leave balances, statutory rules, and advance recovery.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {(canWrite || isAdmin) && (
                            <button
                                type="button"
                                onClick={() => void handleToggleMonthLock()}
                                disabled={lockBusy || isLoading}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                                    isMonthLocked
                                        ? "border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                                        : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                                }`}
                            >
                                {lockBusy ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                ) : isMonthLocked ? (
                                    <Unlock className="h-3.5 w-3.5" aria-hidden />
                                ) : (
                                    <Lock className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                                )}
                                {isMonthLocked ? "Unlock Month" : "Lock Month"}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleExportPayoutCsv}
                            disabled={isLoading || payrollTableRows.length === 0}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-50 cursor-pointer"
                        >
                            <Download className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                            Export Payout CSV
                        </button>
                        <Link
                            href={`/admin-dashboard/payroll/history?month=${encodeURIComponent(payrollMonth)}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#106ebe]"
                        >
                            <History className="h-3.5 w-3.5" aria-hidden />
                            Payment history
                        </Link>
                        <Link
                            href="/admin-dashboard/salary"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                        >
                            Salary setup
                            <ExternalLink className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                        </Link>
                        <Link
                            href="/admin-dashboard/advance-payment"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                        >
                            Advance payment
                            <ExternalLink className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                        </Link>
                    </div>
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

            {isMonthLocked ? (
                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
                    <span className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-amber-700 shrink-0" aria-hidden />
                        Payroll for <strong>{formatPayrollMonthDisplay(payrollMonth)}</strong> is locked. New payments are disabled until unlocked.
                    </span>
                </div>
            ) : null}

            {loadError ? (
                <p className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-amber-800">
                    {loadError}
                </p>
            ) : null}

            {/* KPI cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    {
                        label: "Employees on payroll",
                        value: isLoading ? "—" : String(salaryStats.active),
                        sub: `${salaryStats.total} salary setup(s)`,
                        tone: "text-[#04163b]",
                        iconWrap: "bg-[#0078D4]/10 text-[#0078D4]",
                        icon: Banknote,
                    },
                    {
                        label: isCurrentPayrollMonth(payrollMonth)
                            ? "Payout till date"
                            : "Monthly payout",
                        value: isLoading ? "—" : formatInr(salaryStats.totalNet),
                        sub: isCurrentPayrollMonth(payrollMonth)
                            ? `Month start to today · avg ${formatInr(salaryStats.avg)}`
                            : `Avg ${formatInr(salaryStats.avg)} / employee`,
                        tone: "text-[#0078D4]",
                        iconWrap: "bg-sky-50 text-[#0078D4]",
                        icon: IndianRupee,
                    },
                    {
                        label: "Advance outstanding",
                        value: isLoading ? "—" : formatInr(advanceStats.outstanding),
                        sub: `${advanceStats.recovering} active recovery`,
                        tone: "text-amber-700",
                        iconWrap: "bg-amber-50 text-amber-700",
                        icon: Wallet,
                    },
                    {
                        label: "Advance deductions",
                        value: isLoading ? "—" : formatInr(salaryStats.totalAdvanceDeduction),
                        sub: "From recovery start month",
                        tone: "text-emerald-700",
                        iconWrap: "bg-emerald-50 text-emerald-700",
                        icon: Calculator,
                    },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="flex items-start justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                {item.label}
                            </p>
                            <p
                                className={`mt-1 text-xl sm:text-2xl font-light tracking-tight tabular-nums truncate ${item.tone}`}
                                title={item.value}
                            >
                                {item.value}
                            </p>
                            <p className="mt-1 text-[11px] text-[#616161] truncate">{item.sub}</p>
                        </div>
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${item.iconWrap}`}>
                            <item.icon className="h-4.5 w-4.5" aria-hidden />
                        </span>
                    </div>
                ))}
            </div>

            {/* Payroll table */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div>
                        <p className="text-sm font-semibold text-[#242424]">Payroll breakdown</p>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading
                                ? "Loading…"
                                : `Showing ${payrollTableRows.length} employee(s) · ${formatPayrollMonthDisplay(payrollMonth)}${
                                      isCurrentPayrollMonth(payrollMonth)
                                          ? " · salary till today (present + paid leave × per day)"
                                          : ""
                                  }`}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-2">
                            <label htmlFor="payroll-month-picker" className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                Month
                            </label>
                            <input
                                id="payroll-month-picker"
                                type="month"
                                value={payrollMonth}
                                onChange={(e) => setPayrollMonth(e.target.value)}
                                className="h-9 rounded-[10px] border border-gray-300 bg-white px-3 text-xs sm:text-sm font-semibold text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 cursor-pointer"
                            />
                        </div>
                        {(canWrite || isAdmin) && selectedRows.length > 0 ? (
                            <button
                                type="button"
                                onClick={() => setShowBulkConfirmModal(true)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                            >
                                <Banknote className="h-3.5 w-3.5" />
                                Pay Selected ({selectedRows.length}) · {formatInr(selectedTotalPayable)}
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
                                        disabled={payableUnpaidRows.length === 0}
                                        aria-label="Select all unpaid employees for bulk payment"
                                        title={
                                            payableUnpaidRows.length === 0
                                                ? "No unpaid employees available"
                                                : "Select all unpaid employees"
                                        }
                                        className="h-4 w-4 rounded border-gray-300 text-[#0078D4] focus:ring-[#0078D4] cursor-pointer disabled:opacity-40"
                                    />
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Employee
                                </th>
                                <th className="px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Total present
                                </th>
                                <th className="px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Total absent
                                </th>
                                <th className="px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Paid leave
                                </th>
                                <th className="px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Unpaid leave
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Net salary
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Leave deduction
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Absent deduction
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Advance deduction
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Total payable
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200/70">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={12} className="px-6 py-12 text-center text-xs sm:text-sm text-[#616161]">
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" aria-hidden />
                                            Loading payroll data…
                                        </span>
                                    </td>
                                </tr>
                            ) : payrollTableRows.length === 0 ? (
                                <tr>
                                    <td colSpan={12} className="px-6 py-10 text-center text-xs sm:text-sm text-[#616161]">
                                        No active salary setups.{" "}
                                        <Link
                                            href="/admin-dashboard/salary"
                                            className="font-semibold text-[#0078D4] hover:underline"
                                        >
                                            Setup salary first
                                        </Link>
                                    </td>
                                </tr>
                            ) : (
                                <>
                                    {payrollTableRows.map((row) => (
                                        <tr
                                            key={row.employeeId}
                                            className={`transition-colors hover:bg-[#F5F5F7]/70 ${
                                                selectedEmployeeIds.includes(row.employeeId)
                                                    ? "bg-[#0078D4]/5"
                                                    : "bg-white"
                                            }`}
                                        >
                                            <td className="w-10 px-4 py-3 text-center sm:px-5">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedEmployeeIds.includes(row.employeeId)}
                                                    onChange={() => handleToggleSelectRow(row.employeeId)}
                                                    disabled={!!row.payment || row.totalPayable <= 0}
                                                    aria-label={`Select ${row.employeeName} for bulk payment`}
                                                    className="h-4 w-4 rounded border-gray-300 text-[#0078D4] focus:ring-[#0078D4] cursor-pointer disabled:opacity-30"
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-start gap-2.5">
                                                    <EmployeeAvatar
                                                        name={row.employeeName}
                                                        employeeId={row.employeeId}
                                                        photoUrl={employeePhotoMap[row.employeeId]}
                                                        size="sm"
                                                        className="mt-0.5"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-xs sm:text-sm font-semibold text-[#242424]">
                                                            {row.employeeName}
                                                        </p>
                                                        <p className="text-xs text-[#616161]">{row.employeeId}</p>
                                                        <p className="text-xs text-[#616161]">
                                                            {row.department || "—"}
                                                        </p>
                                                    </div>
                                                </div>
                                                {row.payment ? (
                                                    <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                                                        Paid · {row.payment.payslip_number}
                                                    </p>
                                                ) : null}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm font-medium tabular-nums text-[#242424]">
                                                {row.totalPresent}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm font-medium tabular-nums text-[#616161]">
                                                {row.totalAbsent}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm font-medium tabular-nums text-[#616161]">
                                                {row.paidLeave}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm font-medium tabular-nums text-[#616161]">
                                                {row.unpaidLeave}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-medium tabular-nums text-[#242424]">
                                                {formatInr(row.netSalary)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-medium tabular-nums text-amber-700">
                                                {formatInr(row.leaveDeduction)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-medium tabular-nums text-rose-700">
                                                {formatInr(row.absentDeduction)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-medium tabular-nums text-[#0078D4]">
                                                {formatInr(row.advanceDeduction)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-semibold tabular-nums text-[#04163b]">
                                                {formatInr(row.totalPayable)}
                                            </td>
                                            <td className="px-4 py-3 text-right sm:px-5">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setViewDetail(row)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#0078D4]/20 bg-[#0078D4]/5 text-[#0078D4] transition-colors hover:bg-[#0078D4] hover:text-white"
                                                        aria-label={`View payroll for ${row.employeeName}`}
                                                    >
                                                        <Eye className="h-3.5 w-3.5" />
                                                    </button>
                                                    {row.payment ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void handleDownloadPayslip(row.payment!)
                                                            }
                                                            disabled={downloadingPaymentId === row.payment.id}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200 bg-white text-[#04163b] transition-colors hover:bg-[#F5F5F7] disabled:opacity-60"
                                                            aria-label={`Download payslip for ${row.employeeName}`}
                                                            title="Download payslip"
                                                        >
                                                            {downloadingPaymentId === row.payment.id ? (
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                            ) : (
                                                                <Download className="h-3.5 w-3.5" />
                                                            )}
                                                        </button>
                                                    ) : (canWrite || isAdmin) ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setPayConfirmTarget(row)}
                                                            disabled={
                                                                isMonthLocked ||
                                                                payingEmployeeId === row.employeeId ||
                                                                row.totalPayable <= 0
                                                            }
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-emerald-200/80 bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                                            aria-label={`Pay salary for ${row.employeeName}`}
                                                            title={
                                                                isMonthLocked
                                                                    ? "Payroll month is locked"
                                                                    : row.totalPayable <= 0
                                                                    ? "Nothing payable"
                                                                    : "Pay salary"
                                                            }
                                                        >
                                                            {payingEmployeeId === row.employeeId ? (
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                            ) : (
                                                                <Banknote className="h-3.5 w-3.5" />
                                                            )}
                                                        </button>
                                                    ) : null}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    <tr className="bg-[#F5F5F7]/80 font-semibold">
                                        <td className="w-10 px-4 py-3 sm:px-5" />
                                        <td className="px-4 py-3 text-xs sm:text-sm text-[#04163b]">
                                            Total ({payrollTableRows.length})
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm tabular-nums text-[#242424]">
                                            {tableTotals.totalPresent}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm tabular-nums text-[#242424]">
                                            {tableTotals.totalAbsent}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm tabular-nums text-[#242424]">
                                            {tableTotals.paidLeave}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-center text-xs sm:text-sm tabular-nums text-[#242424]">
                                            {tableTotals.unpaidLeave}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm tabular-nums text-[#242424]">
                                            {formatInr(tableTotals.netSalary)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm tabular-nums text-amber-800">
                                            {formatInr(tableTotals.leaveDeduction)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm tabular-nums text-rose-800">
                                            {formatInr(tableTotals.absentDeduction)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm tabular-nums text-[#0078D4]">
                                            {formatInr(tableTotals.advanceDeduction)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-semibold tabular-nums text-[#04163b]">
                                            {formatInr(tableTotals.totalPayable)}
                                        </td>
                                        <td className="px-4 py-3 sm:px-5" />
                                    </tr>
                                </>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {viewDetail ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setViewDetail(null)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(90vh,660px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative shrink-0 overflow-hidden bg-[#04163b] px-5 py-4 text-white sm:px-6">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Payroll Breakdown
                                    </p>
                                    <h3 className="text-lg font-light text-white">Payroll details</h3>
                                    <p className="mt-0.5 text-xs text-white/75">
                                        {formatPayrollMonthDisplay(payrollMonth)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewDetail(null)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                                    aria-label="Close"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                            <div className="mb-4 rounded-[12px] border border-[#0078D4]/15 bg-[#0078D4]/5 p-3.5">
                                <p className="text-sm font-semibold text-[#242424]">
                                    {viewDetail.employeeName}
                                </p>
                                <p className="text-xs text-[#616161]">
                                    {viewDetail.employeeId} · {viewDetail.department || "—"}
                                </p>
                                {viewDetail.payment ? (
                                    <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                                        Paid · {viewDetail.payment.payslip_number}
                                    </p>
                                ) : null}
                            </div>
                            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                                {[
                                    { label: "Total present", value: String(viewDetail.totalPresent) },
                                    { label: "Total absent", value: String(viewDetail.totalAbsent) },
                                    { label: "Paid leave", value: String(viewDetail.paidLeave) },
                                    { label: "Unpaid leave", value: String(viewDetail.unpaidLeave) },
                                    { label: "Gross salary", value: formatInr(viewDetail.grossSalary) },
                                    {
                                        label: "Statutory (PF/ESI/TDS)",
                                        value: formatInr(viewDetail.statutoryDeductions),
                                    },
                                    { label: "Net salary (monthly)", value: formatInr(viewDetail.netSalary) },
                                    {
                                        label: "Leave deduction",
                                        value: formatInr(viewDetail.leaveDeduction),
                                    },
                                    {
                                        label: "Absent deduction",
                                        value: formatInr(viewDetail.absentDeduction),
                                    },
                                    {
                                        label: "Advance deduction",
                                        value: formatInr(viewDetail.advanceDeduction),
                                    },
                                    {
                                        label: "Earned (till date)",
                                        value: formatInr(
                                            Math.max(
                                                0,
                                                viewDetail.totalPayable + viewDetail.advanceDeduction,
                                            ),
                                        ),
                                    },
                                ].map((item) => (
                                    <div key={item.label}>
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">{item.label}</p>
                                        <p className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-[#242424]">
                                            {item.value}
                                        </p>
                                    </div>
                                ))}
                                <div className="col-span-2 sm:col-span-3 rounded-[12px] border border-emerald-200/80 bg-emerald-50/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                                        Total payable salary
                                    </p>
                                    <p className="mt-0.5 text-xl font-light tabular-nums text-emerald-900">
                                        {formatInr(viewDetail.totalPayable)}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            {!viewDetail.payment && viewDetail.totalPayable > 0 ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const target = viewDetail;
                                        setViewDetail(null);
                                        setPayConfirmTarget(target);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                                >
                                    <Banknote className="h-4 w-4" />
                                    Pay salary
                                </button>
                            ) : null}
                            {viewDetail.payment ? (
                                <button
                                    type="button"
                                    onClick={() => void handleDownloadPayslip(viewDetail.payment!)}
                                    disabled={downloadingPaymentId === viewDetail.payment.id}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#0078D4]/25 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#0078D4] hover:bg-[#0078D4]/5 disabled:opacity-60 transition-colors"
                                >
                                    {downloadingPaymentId === viewDetail.payment.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Download className="h-4 w-4" />
                                    )}
                                    Download payslip
                                </button>
                            ) : null}
                            <Link
                                href={`/admin-dashboard/attendance?tab=employee&employeeId=${encodeURIComponent(viewDetail.employeeId)}&month=${payrollMonth}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] transition-colors"
                            >
                                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                                Attendance
                            </Link>
                            <Link
                                href="/admin-dashboard/salary"
                                className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] transition-colors"
                            >
                                <Pencil className="h-3.5 w-3.5" aria-hidden />
                                Salary setup
                            </Link>
                            <button
                                type="button"
                                onClick={() => setViewDetail(null)}
                                className="rounded-full bg-[#0078D4] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Custom Payment Confirmation Popup Modal */}
            {payConfirmTarget ? (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity"
                        onClick={() => !payingEmployeeId && setPayConfirmTarget(null)}
                    />
                    <div className="relative w-full max-w-md overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl">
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
                                        Payroll Disbursement
                                    </p>
                                    <h3 className="text-lg font-light text-white">Confirm Salary Payment</h3>
                                    <p className="text-xs text-white/75">
                                        {formatPayrollMonthDisplay(payrollMonth)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPayConfirmTarget(null)}
                                    disabled={!!payingEmployeeId}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5">
                            <div className="rounded-[12px] border border-emerald-200/80 bg-emerald-50/70 p-4 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Employee</span>
                                    <span className="font-semibold text-[#242424]">
                                        {payConfirmTarget.employeeName} ({payConfirmTarget.employeeId})
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Department</span>
                                    <span className="font-semibold text-[#242424]">
                                        {payConfirmTarget.department || "—"}
                                    </span>
                                </div>
                                <div className="pt-2 border-t border-emerald-200/70 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#242424]">Total Payable Amount</span>
                                    <span className="text-xl font-semibold tabular-nums text-emerald-700">
                                        {formatInr(payConfirmTarget.totalPayable)}
                                    </span>
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-[#616161] leading-relaxed">
                                Advance recovery and tax/statutory deductions will be applied automatically and recorded on the payslip.
                            </p>

                            <div className="mt-5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setPayConfirmTarget(null)}
                                    disabled={!!payingEmployeeId}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void executePaySalary(payConfirmTarget)}
                                    disabled={!!payingEmployeeId}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                                >
                                    {payingEmployeeId === payConfirmTarget.employeeId ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Processing…
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="h-4 w-4" />
                                            Confirm & Pay
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Custom Bulk Payment Confirmation Popup Modal */}
            {showBulkConfirmModal ? (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity"
                        onClick={() => !isBulkPaying && setShowBulkConfirmModal(false)}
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
                                        Batch Payroll Run
                                    </p>
                                    <h3 className="text-lg font-light text-white">Confirm Bulk Salary Payment</h3>
                                    <p className="text-xs text-white/75">
                                        {formatPayrollMonthDisplay(payrollMonth)} · {selectedRows.length} employee(s) selected
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowBulkConfirmModal(false)}
                                    disabled={isBulkPaying}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5">
                            <div className="max-h-48 overflow-y-auto rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] p-3 space-y-2">
                                {selectedRows.map((r) => (
                                    <div
                                        key={r.employeeId}
                                        className="flex items-center justify-between text-xs py-1 border-b border-gray-200/70 last:border-0"
                                    >
                                        <div>
                                            <span className="font-semibold text-[#242424]">{r.employeeName}</span>
                                            <span className="ml-1.5 text-[#616161]">({r.employeeId})</span>
                                        </div>
                                        <span className="font-semibold tabular-nums text-emerald-700">
                                            {formatInr(r.totalPayable)}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-3 flex items-center justify-between rounded-[12px] border border-emerald-200/80 bg-emerald-50/70 p-3.5">
                                <span className="text-xs font-semibold text-[#242424]">Total Bulk Payout Amount</span>
                                <span className="text-xl font-semibold tabular-nums text-emerald-700">
                                    {formatInr(selectedTotalPayable)}
                                </span>
                            </div>

                            <p className="mt-3 text-xs text-[#616161] leading-relaxed">
                                Advance recovery and statutory tax deductions will be recorded automatically for each selected employee.
                            </p>

                            <div className="mt-5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowBulkConfirmModal(false)}
                                    disabled={isBulkPaying}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void executeBulkPay()}
                                    disabled={isBulkPaying}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                                >
                                    {isBulkPaying ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Processing ({bulkProgress?.current ?? 0}/{bulkProgress?.total ?? 0})…
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="h-4 w-4" />
                                            Confirm & Pay ({selectedRows.length})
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

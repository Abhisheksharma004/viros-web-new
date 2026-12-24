"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import EmployeeAvatar from "@/components/common/EmployeeAvatar";
import { useEmployeePhotoMap } from "@/hooks/useEmployeePhotoMap";
import {
    Check,
    CheckCheck,
    CreditCard,
    Download,
    Eye,
    FileSpreadsheet,
    FileText,
    Inbox,
    IndianRupee,
    LayoutList,
    Loader2,
    Mail,
    RefreshCw,
    RotateCcw,
    Search,
    Trash2,
    X,
    XCircle,
} from "lucide-react";
import Toast from "@/components/Toast";
import { useModulePermission } from "@/context/ModulePermissionContext";
import type {
    AdminExpenseBatchSummary,
    AdminExpenseEmployeeSummary,
    EmployeeExpenseRow,
    ExpenseStatus,
} from "@/lib/employeeExpenses";
import {
    exportAdminExpenseEmployeeSummaryToExcel,
    exportAdminExpenseEmployeeSummaryToPdf,
    exportAdminExpensesToExcel,
    exportAdminExpensesToPdf,
    exportEmployeeWiseExpensesToPdf,
    mapEmployeeSummariesToExportRows,
    mapExpensesToExportRows,
} from "@/lib/adminExpenseExport";
import {
    formatCurrency,
    formatExpenseDate,
    getAdminBatchPaymentStatusLabel,
    getAdminBatchPaymentStatusStyles,
    getAdminBatchReviewStatusLabel,
    getAdminBatchReviewStatusStyles,
    getExpensePaymentStatusLabel,
    getExpensePaymentStatusStyles,
    getExpenseStatusLabel,
    getExpenseStatusStyles,
    resolveExpenseApprovedAmount,
} from "@/lib/employeeExpenseUi";

type StatusFilter = "pending" | "approved" | "rejected" | "all";
type TabId = "batches" | "lines";

type ExpensesPayload = {
    expenses: EmployeeExpenseRow[];
};

type EmployeeSummariesPayload = {
    employees: AdminExpenseEmployeeSummary[];
    batches: AdminExpenseBatchSummary[];
};

function currentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(month: string) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export default function ExpenseManagementPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const employeePhotoMap = useEmployeePhotoMap();
    const [tab, setTab] = useState<TabId>("batches");
    const [status, setStatus] = useState<StatusFilter>("all");
    const [month, setMonth] = useState(() => currentMonth());
    const [query, setQuery] = useState("");
    const [employeeFilter, setEmployeeFilter] = useState("");
    const [expenses, setExpenses] = useState<EmployeeExpenseRow[]>([]);
    const [batchSummaries, setBatchSummaries] = useState<AdminExpenseBatchSummary[]>([]);
    const [employeeSummaries, setEmployeeSummaries] = useState<AdminExpenseEmployeeSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [viewExpense, setViewExpense] = useState<EmployeeExpenseRow | null>(null);
    const [updatingId, setUpdatingId] = useState<number | null>(null);
    const [batchUpdatingId, setBatchUpdatingId] = useState<string | null>(null);
    const [rejectModal, setRejectModal] = useState<EmployeeExpenseRow | null>(null);
    const [approveModal, setApproveModal] = useState<EmployeeExpenseRow | null>(null);
    const [approveAmount, setApproveAmount] = useState("");
    const [approveError, setApproveError] = useState("");
    const [batchRejectModal, setBatchRejectModal] = useState<AdminExpenseBatchSummary | null>(null);
    const [rejectReason, setRejectReason] = useState("");
    const [rejectError, setRejectError] = useState("");
    const [reworkModal, setReworkModal] = useState<EmployeeExpenseRow | null>(null);
    const [reworkReason, setReworkReason] = useState("");
    const [reworkError, setReworkError] = useState("");
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [exportBusy, setExportBusy] = useState<"excel" | "pdf" | null>(null);
    const [pdfDownloadingId, setPdfDownloadingId] = useState<string | null>(null);
    const [emailSendingId, setEmailSendingId] = useState<string | null>(null);
    const [toastState, setToastState] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [emailConfirmTarget, setEmailConfirmTarget] = useState<AdminExpenseBatchSummary | null>(null);
    const [payConfirmTarget, setPayConfirmTarget] = useState<{ batch: AdminExpenseBatchSummary; paymentStatus: "paid" | "hold" | "unpaid" } | null>(null);
    const [approveAllConfirmTarget, setApproveAllConfirmTarget] = useState<AdminExpenseBatchSummary | null>(null);
    const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<EmployeeExpenseRow | null>(null);
    const [ccEmails, setCcEmails] = useState<string>("");
    const [showCcSettingsModal, setShowCcSettingsModal] = useState<boolean>(false);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const timer = setTimeout(() => {
            const saved = localStorage.getItem("expense_cc_emails");
            if (saved) setCcEmails(saved);
        }, 0);
        return () => clearTimeout(timer);
    }, []);

    const monthLabel = useMemo(() => formatMonthLabel(month), [month]);

    const loadExpenses = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const params = new URLSearchParams();
            params.set("status", status);
            params.set("month", month);
            if (query.trim()) params.set("q", query.trim());
            if (employeeFilter.trim()) params.set("employeeId", employeeFilter.trim());
            params.set("limit", "300");

            const resp = await fetch(`/api/admin/expenses?${params.toString()}`, { cache: "no-store" });
            const data = (await resp.json().catch(() => ({}))) as ExpensesPayload & { message?: string };
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load expenses");
            }
            setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to load expenses");
            setExpenses([]);
        } finally {
            setLoading(false);
        }
    }, [status, month, query, employeeFilter]);

    const loadBatchSummaries = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const params = new URLSearchParams();
            params.set("view", "monthly-batches");
            params.set("status", status);
            params.set("month", month);
            if (query.trim()) params.set("q", query.trim());

            const resp = await fetch(`/api/admin/expenses?${params.toString()}`, { cache: "no-store" });
            const data = (await resp.json().catch(() => ({}))) as EmployeeSummariesPayload & {
                message?: string;
            };
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load batches");
            }
            setBatchSummaries(Array.isArray(data.batches) ? data.batches : []);
            setEmployeeSummaries(Array.isArray(data.employees) ? data.employees : []);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to load batches");
            setBatchSummaries([]);
            setEmployeeSummaries([]);
        } finally {
            setLoading(false);
        }
    }, [status, month, query]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (tab === "lines") {
                void loadExpenses();
            } else {
                void loadBatchSummaries();
            }
        }, 0);
        return () => clearTimeout(timer);
    }, [tab, loadExpenses, loadBatchSummaries]);

    const stats = useMemo(() => {
        if (tab === "batches") {
            const total = batchSummaries.reduce((sum, e) => sum + e.totalCount, 0);
            const totalAmount = batchSummaries.reduce((sum, e) => sum + e.totalAmount, 0);
            const pending = batchSummaries.reduce((sum, e) => sum + e.pendingCount, 0);
            const approved = batchSummaries.reduce((sum, e) => sum + e.approvedCount, 0);
            const rejected = batchSummaries.reduce((sum, e) => sum + e.rejectedCount, 0);
            const batchesAwaitingReview = batchSummaries.filter(
                (b) => b.batchStatus === "pending_review" || b.batchStatus === "partial",
            ).length;
            return { total, totalAmount, pending, approved, rejected, batchesAwaitingReview };
        }

        const total = expenses.length;
        const totalAmount = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        const pending = expenses.filter((e) => e.status === "pending").length;
        const approved = expenses.filter((e) => e.status === "approved").length;
        const rejected = expenses.filter((e) => e.status === "rejected").length;
        return { total, totalAmount, pending, approved, rejected, batchesAwaitingReview: 0 };
    }, [tab, expenses, batchSummaries]);

    const selectedEmployeeLabel = useMemo(() => {
        if (!employeeFilter.trim()) return "";
        const match =
            expenses.find((e) => e.employee_id === employeeFilter) ??
            batchSummaries.find((e) => e.employeeId === employeeFilter) ??
            employeeSummaries.find((e) => e.employeeId === employeeFilter);
        if (!match) return employeeFilter;
        return "employee_name" in match
            ? `${match.employee_name || "Employee"} (${match.employee_id})`
            : `${match.employeeName || "Employee"} (${match.employeeId})`;
    }, [employeeFilter, expenses, batchSummaries, employeeSummaries]);

    const refreshAfterUpdate = () => {
        if (tab === "lines") void loadExpenses();
        else void loadBatchSummaries();
    };

    const setExpenseStatus = async (
        row: EmployeeExpenseRow,
        next: ExpenseStatus,
        options?: { rejectionReason?: string; approvedAmount?: number },
    ) => {
        setUpdatingId(row.id);
        try {
            const payload: Record<string, string | number> = { status: next };
            if (next === "rejected" && options?.rejectionReason) {
                payload.reject_reason = options.rejectionReason;
            }
            if (next === "approved" && options?.approvedAmount !== undefined) {
                payload.approved_amount = options.approvedAmount;
            }

            const resp = await fetch(`/api/admin/expenses/${row.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to update expense");
            }
            const updated = data as EmployeeExpenseRow;
            setExpenses((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
            if (viewExpense?.id === updated.id) setViewExpense(updated);
            if (rejectModal?.id === updated.id) {
                setRejectModal(null);
                setRejectReason("");
                setRejectError("");
            }
            if (approveModal?.id === updated.id) {
                setApproveModal(null);
                setApproveAmount("");
                setApproveError("");
            }
            refreshAfterUpdate();
        } catch (e) {
            const message = e instanceof Error ? e.message : "Failed to update expense";
            if (rejectModal) {
                setRejectError(message);
            } else if (approveModal) {
                setApproveError(message);
            } else {
                setError(message);
            }
        } finally {
            setUpdatingId(null);
        }
    };

    const openRejectModal = (row: EmployeeExpenseRow) => {
        setRejectModal(row);
        setRejectReason("");
        setRejectError("");
    };

    const openApproveModal = (row: EmployeeExpenseRow) => {
        setApproveModal(row);
        setApproveAmount(String(row.amount));
        setApproveError("");
    };

    const closeApproveModal = () => {
        if (updatingId === approveModal?.id) return;
        setApproveModal(null);
        setApproveAmount("");
        setApproveError("");
    };

    const confirmApprove = () => {
        if (!approveModal) return;
        const claimed = Number(approveModal.amount) || 0;
        const approved = Number.parseFloat(approveAmount);
        if (!Number.isFinite(approved) || approved <= 0) {
            setApproveError("Enter a valid approved amount greater than zero.");
            return;
        }
        if (approved > claimed) {
            setApproveError("Approved amount cannot exceed the claimed amount.");
            return;
        }
        void setExpenseStatus(approveModal, "approved", {
            approvedAmount: Math.round(approved * 100) / 100,
        });
    };

    const closeRejectModal = () => {
        if (updatingId === rejectModal?.id) return;
        setRejectModal(null);
        setRejectReason("");
        setRejectError("");
    };

    const confirmReject = () => {
        if (!rejectModal) return;
        const reason = rejectReason.trim();
        if (!reason) {
            setRejectError("Please enter a rejection reason.");
            return;
        }
        void setExpenseStatus(rejectModal, "rejected", { rejectionReason: reason });
    };

    const executeDeleteExpense = async (row: EmployeeExpenseRow) => {
        setDeletingId(row.id);
        setError("");
        try {
            const resp = await fetch(`/api/admin/expenses/${row.id}`, { method: "DELETE" });
            const data = (await resp.json().catch(() => ({}))) as { message?: string };
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to delete expense");
            }
            setExpenses((prev) => prev.filter((e) => e.id !== row.id));
            if (viewExpense?.id === row.id) setViewExpense(null);
            setDeleteConfirmTarget(null);
            refreshAfterUpdate();
            setToastState({ message: `Expense claim ${row.expense_id} permanently deleted.`, type: "success" });
        } catch (e) {
            const msg = e instanceof Error ? e.message : "Failed to delete expense";
            setError(msg);
            setToastState({ message: msg, type: "error" });
        } finally {
            setDeletingId(null);
        }
    };

    const openReworkModal = (row: EmployeeExpenseRow) => {
        setReworkModal(row);
        setReworkReason("");
        setReworkError("");
    };

    const closeReworkModal = () => {
        if (updatingId === reworkModal?.id) return;
        setReworkModal(null);
        setReworkReason("");
        setReworkError("");
    };

    const confirmRework = async () => {
        if (!reworkModal) return;
        setUpdatingId(reworkModal.id);
        setReworkError("");
        try {
            const payload: Record<string, string> = { action: "rework" };
            const reason = reworkReason.trim();
            if (reason) payload.rework_reason = reason;

            const resp = await fetch(`/api/admin/expenses/${reworkModal.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to send for rework");
            }

            setExpenses((prev) => prev.filter((e) => e.id !== reworkModal.id));
            if (viewExpense?.id === reworkModal.id) setViewExpense(null);
            setReworkModal(null);
            setReworkReason("");
            refreshAfterUpdate();
        } catch (e) {
            setReworkError(e instanceof Error ? e.message : "Failed to send for rework");
        } finally {
            setUpdatingId(null);
        }
    };

    const reviewBatch = async (
        batch: AdminExpenseBatchSummary,
        action: "approve" | "reject",
        rejectionReason?: string,
    ) => {
        const batchKey = `${batch.employeeId}-${batch.month}`;
        setBatchUpdatingId(batchKey);
        setError("");
        try {
            const payload: Record<string, string> = {
                action,
                employee_id: batch.employeeId,
                month: batch.month || month,
            };
            if (action === "reject" && rejectionReason) {
                payload.reject_reason = rejectionReason;
            }

            const resp = await fetch("/api/admin/expenses/batch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to update batch");
            }

            if (batchRejectModal?.employeeId === batch.employeeId) {
                setBatchRejectModal(null);
                setRejectReason("");
                setRejectError("");
            }
            setApproveAllConfirmTarget(null);
            refreshAfterUpdate();
            setToastState({
                message: action === "approve"
                    ? `All pending claims approved for ${batch.employeeName || batch.employeeId}.`
                    : `Batch rejected for ${batch.employeeName || batch.employeeId}.`,
                type: "success",
            });
        } catch (e) {
            const message = e instanceof Error ? e.message : "Failed to update batch";
            if (batchRejectModal) setRejectError(message);
            else setError(message);
            setToastState({ message, type: "error" });
        } finally {
            setBatchUpdatingId(null);
        }
    };

    const markBatchPayment = async (
        batch: AdminExpenseBatchSummary,
        paymentStatus: "paid" | "hold" | "unpaid",
    ) => {
        const batchKey = `${batch.employeeId}-${batch.month || month}`;
        setBatchUpdatingId(batchKey);
        setError("");
        try {
            const resp = await fetch("/api/admin/expenses/batch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: paymentStatus === "paid" ? "mark_paid" : "mark_unpaid",
                    employee_id: batch.employeeId,
                    month: batch.month || month,
                }),
            });
            const data = (await resp.json().catch(() => ({}))) as { message?: string };
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to update payment status");
            }
            setPayConfirmTarget(null);
            refreshAfterUpdate();
            setToastState({
                message: `Payment status updated to ${paymentStatus === "paid" ? "Paid" : "Hold"} for ${batch.employeeName || batch.employeeId}.`,
                type: "success",
            });
        } catch (e) {
            const msg = e instanceof Error ? e.message : "Failed to update payment status";
            setError(msg);
            setToastState({ message: msg, type: "error" });
        } finally {
            setBatchUpdatingId(null);
        }
    };

    const sendBatchEmail = async (batch: AdminExpenseBatchSummary) => {
        const batchKey = `${batch.employeeId}-${batch.month || month}`;
        setEmailSendingId(batchKey);
        setError("");
        try {
            const resp = await fetch("/api/admin/expenses/email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    employee_id: batch.employeeId,
                    month: batch.month || month,
                    cc_emails: ccEmails,
                }),
            });
            const data = (await resp.json().catch(() => ({}))) as { message?: string };
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to send email");
            }
            setEmailConfirmTarget(null);
            setToastState({
                message: data.message || `Expense Reimbursement Statement PDF emailed successfully to ${batch.employeeName || batch.employeeId}.`,
                type: "success",
            });
        } catch (e) {
            const msg = e instanceof Error ? e.message : "Failed to send email";
            setError(msg);
            setToastState({ message: msg, type: "error" });
        } finally {
            setEmailSendingId(null);
        }
    };

    const markExpensePayment = async (
        row: EmployeeExpenseRow,
        paymentStatus: "paid" | "hold" | "unpaid",
    ) => {
        setUpdatingId(row.id);
        setError("");
        try {
            const resp = await fetch(`/api/admin/expenses/${row.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ payment_status: paymentStatus }),
            });
            const data = (await resp.json().catch(() => ({}))) as { message?: string };
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to update payment status");
            }
            setExpenses((prev) =>
                prev.map((e) => (e.id === row.id ? { ...e, payment_status: paymentStatus } : e)),
            );
            if (viewExpense?.id === row.id) {
                setViewExpense((prev) => (prev ? { ...prev, payment_status: paymentStatus } : null));
            }
            refreshAfterUpdate();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to update payment status");
        } finally {
            setUpdatingId(null);
        }
    };

    const openBatchRejectModal = (batch: AdminExpenseBatchSummary) => {
        setBatchRejectModal(batch);
        setRejectReason("");
        setRejectError("");
    };

    const closeBatchRejectModal = () => {
        if (batchUpdatingId) return;
        setBatchRejectModal(null);
        setRejectReason("");
        setRejectError("");
    };

    const confirmBatchReject = () => {
        if (!batchRejectModal) return;
        const reason = rejectReason.trim();
        if (!reason) {
            setRejectError("Please enter a rejection reason.");
            return;
        }
        void reviewBatch(batchRejectModal, "reject", reason);
    };

    const openEmployeeExpenses = (employeeId: string) => {
        setEmployeeFilter(employeeId);
        setTab("lines");
    };

    const downloadEmployeePdf = async (row: AdminExpenseBatchSummary) => {
        const key = `${row.employeeId}-${row.month || month}`;
        setPdfDownloadingId(key);
        try {
            const params = new URLSearchParams();
            params.set("employeeId", row.employeeId);
            params.set("month", row.month || month);
            params.set("limit", "500");

            const resp = await fetch(`/api/admin/expenses?${params.toString()}`, { cache: "no-store" });
            const data = (await resp.json().catch(() => ({}))) as {
                expenses?: EmployeeExpenseRow[];
                message?: string;
            };

            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load employee expenses");
            }

            const empExpenses = Array.isArray(data.expenses) ? data.expenses : [];
            if (empExpenses.length === 0) {
                window.alert(`No submitted expenses found for ${row.employeeName || row.employeeId}.`);
                return;
            }

            await exportEmployeeWiseExpensesToPdf(
                empExpenses,
                {
                    employeeId: row.employeeId,
                    employeeName: row.employeeName || row.employeeId,
                },
                formatMonthLabel(row.month || month),
            );
        } catch (e) {
            window.alert(e instanceof Error ? e.message : "Failed to download PDF");
        } finally {
            setPdfDownloadingId(null);
        }
    };

    const downloadSingleExpensePdf = async (row: EmployeeExpenseRow) => {
        setPdfDownloadingId(`single-${row.id}`);
        try {
            await exportEmployeeWiseExpensesToPdf(
                [row],
                {
                    employeeId: row.employee_id,
                    employeeName: row.employee_name || row.employee_id,
                },
                formatExpenseDate(row.expense_date),
            );
        } catch (e) {
            window.alert(e instanceof Error ? e.message : "Failed to download PDF");
        } finally {
            setPdfDownloadingId(null);
        }
    };

    const clearEmployeeFilter = () => setEmployeeFilter("");

    const refreshCurrentTab = () => {
        if (tab === "lines") void loadExpenses();
        else void loadBatchSummaries();
    };

    const expenseExportRows = useMemo(() => mapExpensesToExportRows(expenses), [expenses]);
    const employeeSummaryExportRows = useMemo(
        () => mapEmployeeSummariesToExportRows(batchSummaries.length ? batchSummaries : employeeSummaries),
        [batchSummaries, employeeSummaries],
    );

    const exportCount = tab === "lines" ? expenseExportRows.length : employeeSummaryExportRows.length;
    const canExport = !loading && exportCount > 0;

    const runExportExcel = async () => {
        if (!canExport) return;
        setExportBusy("excel");
        try {
            if (tab === "lines") {
                await exportAdminExpensesToExcel(expenseExportRows, monthLabel);
            } else {
                await exportAdminExpenseEmployeeSummaryToExcel(employeeSummaryExportRows, monthLabel);
            }
        } catch (err) {
            window.alert(err instanceof Error ? err.message : "Failed to export Excel file.");
        } finally {
            setExportBusy(null);
        }
    };

    const runExportPdf = async () => {
        if (!canExport) return;
        setExportBusy("pdf");
        try {
            if (tab === "lines") {
                await exportAdminExpensesToPdf(expenseExportRows, monthLabel);
            } else {
                await exportAdminExpenseEmployeeSummaryToPdf(employeeSummaryExportRows, monthLabel);
            }
        } catch (err) {
            window.alert(err instanceof Error ? err.message : "Failed to export PDF.");
        } finally {
            setExportBusy(null);
        }
    };

    const tabs: { id: TabId; label: string; icon: typeof Inbox }[] = [
        { id: "batches", label: "Monthly batches", icon: Inbox },
        { id: "lines", label: "Expense lines", icon: LayoutList },
    ];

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
                            Expense Management
                        </h1>
                        <p className="mt-0.5 text-xs text-white/75">
                            Review monthly reimbursement batches, verify line claims, approve payouts, and email PDF statements.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowCcSettingsModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                        title="Configure default CC email addresses"
                    >
                        <Mail className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                        CC Emails
                        {ccEmails.trim() ? (
                            <span className="rounded-full bg-[#0078D4] px-2 py-0.5 text-[10px] font-semibold text-white">
                                Set
                            </span>
                        ) : null}
                    </button>
                </div>
            </div>

            {error ? (
                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-rose-700">
                    <span className="min-w-0 break-words">{error}</span>
                    <button
                        type="button"
                        onClick={refreshCurrentTab}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-200 transition-colors"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                        Retry
                    </button>
                </div>
            ) : null}

            {/* View Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-gray-200/80 bg-white p-1 shadow-xs">
                    {tabs.map((t) => {
                        const Icon = t.icon;
                        const active = tab === t.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setTab(t.id)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    active
                                        ? "bg-[#0078D4] text-white shadow-xs"
                                        : "text-[#616161] hover:bg-[#F5F5F7] hover:text-[#242424]"
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" aria-hidden />
                                {t.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Month</p>
                    <p className="mt-1 text-sm sm:text-base font-semibold text-[#04163b] truncate">{monthLabel}</p>
                </div>
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                        {tab === "batches" ? "Batches" : "Expense lines"}
                    </p>
                    <p className="mt-1 text-xl sm:text-2xl font-light tabular-nums text-[#242424]">
                        {tab === "batches" ? batchSummaries.length : stats.total}
                    </p>
                </div>
                <div className="rounded-[12px] border border-amber-200/80 bg-amber-50/70 p-3.5 shadow-xs sm:p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">Pending</p>
                    <p className="mt-1 text-xl sm:text-2xl font-light tabular-nums text-amber-900">{stats.pending}</p>
                </div>
                <div className="rounded-[12px] border border-emerald-200/80 bg-emerald-50/70 p-3.5 shadow-xs sm:p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">Approved</p>
                    <p className="mt-1 text-xl sm:text-2xl font-light tabular-nums text-emerald-900">{stats.approved}</p>
                </div>
                <div className="rounded-[12px] border border-rose-200/80 bg-rose-50/70 p-3.5 shadow-xs sm:p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-800">Rejected</p>
                    <p className="mt-1 text-xl sm:text-2xl font-light tabular-nums text-rose-900">{stats.rejected}</p>
                </div>
            </div>

            {/* Filters & Export Bar */}
            <div className="rounded-[14px] border border-gray-200/80 bg-white p-3.5 shadow-xs">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value as StatusFilter)}
                                className="h-9 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                            >
                                <option value="all">All</option>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                Month
                            </label>
                            <input
                                type="month"
                                value={month}
                                onChange={(e) => setMonth(e.target.value)}
                                className="h-9 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                Search
                            </label>
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]" />
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder={tab === "batches" ? "Employee name or ID…" : "Expense ID, employee, title…"}
                                    className="h-9 w-full rounded-[10px] border border-gray-300 bg-white pl-8 pr-3 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void runExportExcel()}
                            disabled={!canExport || exportBusy !== null}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 text-xs font-semibold text-[#242424] transition-colors hover:border-[#0078D4]/40 hover:bg-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-60"
                            title={
                                canExport
                                    ? `Export ${exportCount} row(s) from current tab to Excel`
                                    : "No data to export"
                            }
                        >
                            {exportBusy === "excel" ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            ) : (
                                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" aria-hidden />
                            )}
                            Export Excel
                        </button>
                        <button
                            type="button"
                            onClick={() => void runExportPdf()}
                            disabled={!canExport || exportBusy !== null}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 text-xs font-semibold text-[#242424] transition-colors hover:border-[#0078D4]/40 hover:bg-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-60"
                            title={
                                canExport
                                    ? `Export ${exportCount} row(s) from current tab to PDF`
                                    : "No data to export"
                            }
                        >
                            {exportBusy === "pdf" ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            ) : (
                                <FileText className="h-3.5 w-3.5 text-rose-700" aria-hidden />
                            )}
                            Export PDF
                        </button>
                        <button
                            type="button"
                            onClick={refreshCurrentTab}
                            disabled={loading || exportBusy !== null}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#106ebe] disabled:opacity-60"
                        >
                            {loading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            ) : (
                                <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                            )}
                            Refresh
                        </button>
                    </div>
                </div>

                {tab === "lines" && employeeFilter ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] border border-[#0078D4]/20 bg-[#0078D4]/5 px-3 py-2">
                        <span className="text-xs font-semibold text-[#04163b]">
                            Filtered by employee: {selectedEmployeeLabel}
                        </span>
                        <button
                            type="button"
                            onClick={clearEmployeeFilter}
                            className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#0078D4] shadow-2xs ring-1 ring-[#0078D4]/20 hover:bg-[#F5F5F7]"
                        >
                            Clear
                        </button>
                    </div>
                ) : null}
            </div>

            {tab === "lines" ? (
                <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-gray-200/80 px-4 py-3.5 sm:px-5">
                        <h2 className="text-sm font-semibold text-[#242424]">Expense lines</h2>
                        <p className="shrink-0 text-xs text-[#616161]">{expenses.length} submitted records</p>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center gap-2 px-4 py-12 text-xs sm:text-sm text-[#616161]">
                            <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" aria-hidden />
                            Loading expenses…
                        </div>
                    ) : expenses.length === 0 ? (
                        <p className="px-4 py-12 text-center text-xs sm:text-sm text-[#616161]">
                            No submitted expenses found for {monthLabel}.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200/80 text-xs sm:text-sm">
                                <thead className="bg-[#F5F5F7]/80">
                                    <tr className="text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        <th className="px-4 py-2.5 sm:px-5">Expense ID / Date</th>
                                        <th className="px-4 py-2.5">Employee</th>
                                        <th className="px-4 py-2.5">Category / Title</th>
                                        <th className="px-4 py-2.5">Amount</th>
                                        <th className="px-4 py-2.5">Approved amt.</th>
                                        <th className="px-4 py-2.5">Status</th>
                                        <th className="px-4 py-2.5">Payment status</th>
                                        <th className="px-4 py-2.5 text-right sm:px-5">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200/70">
                                    {expenses.map((row) => (
                                        <tr key={row.id} className="bg-white transition-colors hover:bg-[#F5F5F7]/70">
                                            <td className="whitespace-nowrap px-4 py-3 sm:px-5">
                                                <p className="font-mono text-xs font-semibold text-[#04163b]">
                                                    {row.expense_id}
                                                </p>
                                                <p className="mt-0.5 text-xs text-[#616161]">
                                                    {formatExpenseDate(row.expense_date)}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <EmployeeAvatar
                                                        name={row.employee_name}
                                                        employeeId={row.employee_id}
                                                        photoUrl={employeePhotoMap[row.employee_id]}
                                                        size="sm"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-[#242424]">
                                                            {row.employee_name || "—"}
                                                        </p>
                                                        <p className="text-xs text-[#616161]">{row.employee_id}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="max-w-[260px] px-4 py-3">
                                                <p className="truncate font-medium text-[#242424]">{row.category}</p>
                                                <p className="mt-0.5 truncate text-xs text-[#616161]">{row.title}</p>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#242424]">
                                                {formatCurrency(row.amount)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-emerald-700">
                                                {row.status === "approved" ? (
                                                    (() => {
                                                        const approved = resolveExpenseApprovedAmount(row);
                                                        const partial =
                                                            approved !== null && approved < row.amount;
                                                        return (
                                                            <span className={partial ? "text-amber-700" : ""}>
                                                                {formatCurrency(approved ?? row.amount)}
                                                                {partial ? (
                                                                    <span className="ml-1 text-[10px] font-semibold uppercase text-amber-700">
                                                                        Partial
                                                                    </span>
                                                                ) : null}
                                                            </span>
                                                        );
                                                    })()
                                                ) : (
                                                    <span className="text-[#616161]">—</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getExpenseStatusStyles(row.status)}`}>
                                                    {getExpenseStatusLabel(row.status)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getExpensePaymentStatusStyles(row.payment_status)}`}>
                                                    {getExpensePaymentStatusLabel(row.payment_status)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right sm:px-5">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setViewExpense(row)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#0078D4]/20 bg-[#0078D4]/5 text-[#0078D4] transition-colors hover:bg-[#0078D4] hover:text-white"
                                                        title="View"
                                                        aria-label="View"
                                                    >
                                                        <Eye className="h-3.5 w-3.5" aria-hidden />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={pdfDownloadingId === `single-${row.id}`}
                                                        onClick={() => void downloadSingleExpensePdf(row)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200 bg-white text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60"
                                                        title="Download PDF"
                                                        aria-label="Download PDF"
                                                    >
                                                        {pdfDownloadingId === `single-${row.id}` ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                        ) : (
                                                            <Download className="h-3.5 w-3.5" aria-hidden />
                                                        )}
                                                    </button>
                                                    {(canWrite || isAdmin) && row.status === "approved" ? (
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === row.id}
                                                            onClick={() => void markExpensePayment(row, row.payment_status === "paid" ? "hold" : "paid")}
                                                            className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors disabled:opacity-60 ${
                                                                row.payment_status === "paid"
                                                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                                                    : "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                                            }`}
                                                            title={row.payment_status === "paid" ? "Paid (Click to mark Hold)" : "Click to mark Paid"}
                                                            aria-label={row.payment_status === "paid" ? "Paid" : "Pay"}
                                                        >
                                                            {updatingId === row.id ? (
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                            ) : row.payment_status === "paid" ? (
                                                                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                                                            ) : (
                                                                <CreditCard className="h-3.5 w-3.5 text-white" aria-hidden />
                                                            )}
                                                        </button>
                                                    ) : null}
                                                    {(canWrite || isAdmin) && row.status === "pending" ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                disabled={updatingId === row.id || deletingId === row.id}
                                                                onClick={() => openApproveModal(row)}
                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-emerald-600 text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                                                title="Approve"
                                                                aria-label="Approve"
                                                            >
                                                                {updatingId === row.id ? (
                                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                                ) : (
                                                                    <CheckCheck className="h-3.5 w-3.5" aria-hidden />
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={updatingId === row.id || deletingId === row.id}
                                                                onClick={() => openRejectModal(row)}
                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-rose-600 text-white shadow-xs transition-colors hover:bg-rose-700 disabled:opacity-60"
                                                                title="Reject"
                                                                aria-label="Reject"
                                                            >
                                                                <XCircle className="h-3.5 w-3.5" aria-hidden />
                                                            </button>
                                                        </>
                                                    ) : null}
                                                    {(canWrite || isAdmin) && (
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === row.id || deletingId === row.id}
                                                            onClick={() => openReworkModal(row)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-amber-200 bg-amber-50 text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-60"
                                                            title="Send back to employee for rework"
                                                            aria-label="Rework"
                                                        >
                                                            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                                                        </button>
                                                    )}
                                                    {(canDelete || isAdmin) && (
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === row.id || deletingId === row.id}
                                                            onClick={() => setDeleteConfirmTarget(row)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-rose-200/80 bg-rose-50/70 text-rose-600 transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-60"
                                                            title="Delete expense"
                                                            aria-label="Delete expense"
                                                        >
                                                            {deletingId === row.id ? (
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                            ) : (
                                                                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            ) : (
                <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-gray-200/80 px-4 py-3.5 sm:px-5">
                        <h2 className="text-sm font-semibold text-[#242424]">Monthly batches</h2>
                        <p className="shrink-0 text-xs text-[#616161]">{batchSummaries.length} employees</p>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center gap-2 px-4 py-12 text-xs sm:text-sm text-[#616161]">
                            <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" aria-hidden />
                            Loading monthly batches…
                        </div>
                    ) : batchSummaries.length === 0 ? (
                        <p className="px-4 py-12 text-center text-xs sm:text-sm text-[#616161]">
                            No submitted expense batches for {monthLabel}.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200/80 text-xs sm:text-sm">
                                <thead className="bg-[#F5F5F7]/80">
                                    <tr className="text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        <th className="px-4 py-2.5 sm:px-5">Employee</th>
                                        <th className="px-4 py-2.5 text-center">Expenses</th>
                                        <th className="px-4 py-2.5 text-right">Batch total</th>
                                        <th className="px-4 py-2.5">Batch status</th>
                                        <th className="px-4 py-2.5">Payment status</th>
                                        <th className="px-4 py-2.5 text-center">Pending</th>
                                        <th className="px-4 py-2.5 text-right sm:px-5">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200/70">
                                    {batchSummaries.map((row) => {
                                        const batchKey = `${row.employeeId}-${row.month || month}`;
                                        const isUpdating = batchUpdatingId === batchKey;
                                        const canReviewBatch = row.pendingCount > 0;

                                        return (
                                            <tr key={row.employeeId} className="bg-white transition-colors hover:bg-[#F5F5F7]/70">
                                                <td className="px-4 py-3 sm:px-5">
                                                    <div className="flex items-center gap-2.5">
                                                        <EmployeeAvatar
                                                            name={row.employeeName}
                                                            employeeId={row.employeeId}
                                                            photoUrl={employeePhotoMap[row.employeeId]}
                                                            size="sm"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="font-semibold text-[#242424]">
                                                                {row.employeeName || "—"}
                                                            </p>
                                                            <p className="text-xs text-[#616161]">{row.employeeId}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-center font-semibold tabular-nums text-[#242424]">
                                                    {row.totalCount}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-[#04163b]">
                                                    {formatCurrency(row.totalAmount)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getAdminBatchReviewStatusStyles(row.batchStatus)}`}
                                                    >
                                                        {getAdminBatchReviewStatusLabel(row.batchStatus)}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getAdminBatchPaymentStatusStyles(row.paymentStatus)}`}
                                                    >
                                                        {getAdminBatchPaymentStatusLabel(row.paymentStatus)}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <p className="font-semibold tabular-nums text-amber-800">{row.pendingCount}</p>
                                                    <p className="text-xs tabular-nums text-amber-700/80">
                                                        {formatCurrency(row.pendingAmount)}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-right sm:px-5">
                                                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEmployeeExpenses(row.employeeId)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#0078D4]/20 bg-[#0078D4]/5 text-[#0078D4] transition-colors hover:bg-[#0078D4] hover:text-white"
                                                            title="View lines"
                                                            aria-label="View lines"
                                                        >
                                                            <Eye className="h-3.5 w-3.5" aria-hidden />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={pdfDownloadingId === `${row.employeeId}-${row.month || month}`}
                                                            onClick={() => void downloadEmployeePdf(row)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200 bg-white text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60"
                                                            title="Download PDF"
                                                            aria-label="Download PDF"
                                                        >
                                                            {pdfDownloadingId === `${row.employeeId}-${row.month || month}` ? (
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                            ) : (
                                                                <Download className="h-3.5 w-3.5" aria-hidden />
                                                            )}
                                                        </button>
                                                        {row.approvedCount > 0 ? (
                                                            <button
                                                                type="button"
                                                                disabled={isUpdating}
                                                                onClick={() => setPayConfirmTarget({ batch: row, paymentStatus: row.paymentStatus === "paid" ? "hold" : "paid" })}
                                                                className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors disabled:opacity-60 ${
                                                                    row.paymentStatus === "paid"
                                                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                                                        : "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                                                }`}
                                                                title={row.paymentStatus === "paid" ? "Paid (Click to mark Hold)" : "Pay approved reimbursement"}
                                                                aria-label={row.paymentStatus === "paid" ? "Paid" : "Pay"}
                                                            >
                                                                {isUpdating ? (
                                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                                ) : row.paymentStatus === "paid" ? (
                                                                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                                                                ) : (
                                                                    <CreditCard className="h-3.5 w-3.5 text-white" aria-hidden />
                                                                )}
                                                            </button>
                                                        ) : null}
                                                        {row.paymentStatus === "paid" ? (
                                                            <button
                                                                type="button"
                                                                disabled={emailSendingId === `${row.employeeId}-${row.month || month}`}
                                                                onClick={() => setEmailConfirmTarget(row)}
                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#0078D4]/25 bg-sky-50 text-[#0078D4] transition-colors hover:bg-[#0078D4] hover:text-white disabled:opacity-60"
                                                                title="Send Expense Statement PDF via Email"
                                                                aria-label="Send Expense Statement PDF via Email"
                                                            >
                                                                {emailSendingId === `${row.employeeId}-${row.month || month}` ? (
                                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                                ) : (
                                                                    <Mail className="h-3.5 w-3.5" aria-hidden />
                                                                )}
                                                            </button>
                                                        ) : null}
                                                        {canReviewBatch ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    disabled={isUpdating}
                                                                    onClick={() => setApproveAllConfirmTarget(row)}
                                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-emerald-600 text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                                                    title="Approve all pending claims"
                                                                    aria-label="Approve all pending claims"
                                                                >
                                                                    {isUpdating ? (
                                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                                    ) : (
                                                                        <CheckCheck className="h-3.5 w-3.5" aria-hidden />
                                                                    )}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    disabled={isUpdating}
                                                                    onClick={() => openBatchRejectModal(row)}
                                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-rose-600 text-white shadow-xs transition-colors hover:bg-rose-700 disabled:opacity-60"
                                                                    title="Reject all pending claims"
                                                                    aria-label="Reject all pending claims"
                                                                >
                                                                    <XCircle className="h-3.5 w-3.5" aria-hidden />
                                                                </button>
                                                            </>
                                                        ) : null}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {!loading && batchSummaries.length > 0 ? (
                        <p className="border-t border-gray-200/80 bg-[#F5F5F7]/50 px-4 py-2.5 text-xs text-[#616161] sm:px-5">
                            Approve or reject an employee&apos;s entire pending batch, or open expense lines for
                            individual review.
                        </p>
                    ) : null}
                </div>
            )}

            {viewExpense ? (
                <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4 sm:py-6">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={() => setViewExpense(null)} />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-[min(90vh,720px)] sm:rounded-[16px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative shrink-0 overflow-hidden bg-[#04163b] px-5 py-4 text-white sm:px-6">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(600px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Expense Claim
                                    </p>
                                    <h3 className="text-lg font-light text-white">Expense details</h3>
                                    <p className="mt-0.5 font-mono text-xs text-white/75">{viewExpense.expense_id}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewExpense(null)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                                    aria-label="Close"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Employee</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">{viewExpense.employee_name || "—"}</p>
                                    <p className="text-xs text-[#616161]">{viewExpense.employee_id}</p>
                                </div>
                                <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Status</p>
                                    <p className="mt-1">
                                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getExpenseStatusStyles(viewExpense.status)}`}>
                                            {getExpenseStatusLabel(viewExpense.status)}
                                        </span>
                                    </p>
                                </div>
                                <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Date</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">{formatExpenseDate(viewExpense.expense_date)}</p>
                                </div>
                                <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Claimed amount</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-[#242424]">{formatCurrency(viewExpense.amount)}</p>
                                </div>
                                {viewExpense.status === "approved" ? (
                                    <div className="rounded-[12px] border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">Approved amount</p>
                                        <p className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-emerald-900">
                                            {formatCurrency(resolveExpenseApprovedAmount(viewExpense) ?? viewExpense.amount)}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Approved amount</p>
                                        <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#616161]">—</p>
                                    </div>
                                )}
                                <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5 sm:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Title</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">{viewExpense.title}</p>
                                </div>
                                {viewExpense.from_address?.trim() ? (
                                    <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5 sm:col-span-2">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">From address</p>
                                        <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#242424] whitespace-pre-wrap break-words">{viewExpense.from_address}</p>
                                    </div>
                                ) : null}
                                {viewExpense.to_address?.trim() ? (
                                    <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-3.5 py-2.5 sm:col-span-2">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">To address</p>
                                        <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#242424] whitespace-pre-wrap break-words">{viewExpense.to_address}</p>
                                    </div>
                                ) : null}
                                {viewExpense.status === "rejected" && viewExpense.reject_reason?.trim() ? (
                                    <div className="rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 sm:col-span-2">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-800">Rejection reason</p>
                                        <p className="mt-0.5 text-xs sm:text-sm font-medium text-rose-900 whitespace-pre-wrap break-words">
                                            {viewExpense.reject_reason}
                                        </p>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-col gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5 sm:flex-row sm:flex-wrap sm:justify-end sm:px-6">
                            {viewExpense.status === "pending" ? (
                                <>
                                    <button
                                        type="button"
                                        disabled={updatingId === viewExpense.id || deletingId === viewExpense.id}
                                        onClick={() => openApproveModal(viewExpense)}
                                        className="h-9 w-full rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 sm:w-auto transition-colors"
                                    >
                                        Approve
                                    </button>
                                    <button
                                        type="button"
                                        disabled={updatingId === viewExpense.id || deletingId === viewExpense.id}
                                        onClick={() => openRejectModal(viewExpense)}
                                        className="h-9 w-full rounded-full bg-rose-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 sm:w-auto transition-colors"
                                    >
                                        Reject
                                    </button>
                                </>
                            ) : null}
                            <button
                                type="button"
                                disabled={updatingId === viewExpense.id || deletingId === viewExpense.id}
                                onClick={() => openReworkModal(viewExpense)}
                                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 sm:w-auto transition-colors"
                            >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                                Send for rework
                            </button>
                            <button
                                type="button"
                                disabled={updatingId === viewExpense.id || deletingId === viewExpense.id}
                                onClick={() => setDeleteConfirmTarget(viewExpense)}
                                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 sm:w-auto transition-colors"
                            >
                                {deletingId === viewExpense.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                ) : (
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                )}
                                Delete
                            </button>
                            <button
                                type="button"
                                disabled={pdfDownloadingId === `single-${viewExpense.id}`}
                                onClick={() => void downloadSingleExpensePdf(viewExpense)}
                                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 text-xs font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-60 sm:w-auto transition-colors"
                            >
                                {pdfDownloadingId === `single-${viewExpense.id}` ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                ) : (
                                    <Download className="h-3.5 w-3.5 text-rose-700" aria-hidden />
                                )}
                                Download PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewExpense(null)}
                                className="h-9 w-full rounded-full bg-[#0078D4] px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#106ebe] sm:w-auto transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {approveModal ? (
                <div
                    className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="expense-approve-modal-title"
                    onClick={closeApproveModal}
                >
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
                    <div
                        className="relative w-full max-w-md overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[16px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(16,185,129,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                                        Claim Review
                                    </p>
                                    <h2 id="expense-approve-modal-title" className="text-lg font-light text-white">
                                        Approve expense
                                    </h2>
                                    <p className="mt-0.5 font-mono text-xs text-white/75">{approveModal.expense_id}</p>
                                    <p className="mt-0.5 text-xs text-white/80">
                                        {approveModal.employee_name || "Employee"} · Claimed{" "}
                                        {formatCurrency(approveModal.amount)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeApproveModal}
                                    disabled={updatingId === approveModal.id}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="space-y-4 p-5">
                            <p className="text-xs sm:text-sm text-[#616161]">
                                Enter the amount you are approving. You can approve the full claimed amount or a
                                lower partial amount.
                            </p>
                            <div>
                                <label
                                    htmlFor="expense-approve-amount"
                                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]"
                                >
                                    Approved amount (₹) <span className="text-rose-600">*</span>
                                </label>
                                <div className="relative">
                                    <IndianRupee
                                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]"
                                        aria-hidden
                                    />
                                    <input
                                        id="expense-approve-amount"
                                        type="number"
                                        min="0.01"
                                        max={approveModal.amount}
                                        step="0.01"
                                        value={approveAmount}
                                        onChange={(e) => {
                                            setApproveAmount(e.target.value);
                                            setApproveError("");
                                        }}
                                        className="h-9 w-full rounded-[10px] border border-gray-300 bg-white pl-8 pr-3 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                                    />
                                </div>
                                <p className="mt-1.5 text-xs text-[#616161]">
                                    Maximum: {formatCurrency(approveModal.amount)}
                                </p>
                            </div>
                            {approveError ? (
                                <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs sm:text-sm font-medium text-rose-700">
                                    {approveError}
                                </p>
                            ) : null}
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeApproveModal}
                                    disabled={updatingId === approveModal.id}
                                    className="inline-flex h-9 items-center justify-center rounded-full border border-gray-300 bg-white px-4 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-60 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmApprove}
                                    disabled={updatingId === approveModal.id}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                                >
                                    {updatingId === approveModal.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                    ) : (
                                        <CheckCheck className="h-4 w-4" aria-hidden />
                                    )}
                                    Confirm approve
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {rejectModal ? (
                <div
                    className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="expense-reject-modal-title"
                    onClick={closeRejectModal}
                >
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
                    <div
                        className="relative w-full max-w-md overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[16px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(225,29,72,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                                        Claim Review
                                    </p>
                                    <h2 id="expense-reject-modal-title" className="text-lg font-light text-white">
                                        Reject expense
                                    </h2>
                                    <p className="mt-0.5 font-mono text-xs text-white/75">{rejectModal.expense_id}</p>
                                    <p className="mt-0.5 text-xs text-white/80">
                                        {rejectModal.employee_name || "Employee"} · {rejectModal.employee_id}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeRejectModal}
                                    disabled={updatingId === rejectModal.id}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="space-y-4 p-5">
                            <p className="text-xs sm:text-sm text-[#616161]">
                                Enter why this expense claim is being rejected. The employee will see this reason.
                            </p>
                            <div>
                                <label htmlFor="expense-reject-reason" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Rejection reason <span className="text-rose-600">*</span>
                                </label>
                                <textarea
                                    id="expense-reject-reason"
                                    value={rejectReason}
                                    onChange={(e) => {
                                        setRejectReason(e.target.value);
                                        setRejectError("");
                                    }}
                                    rows={4}
                                    placeholder="Reason for rejection…"
                                    className="w-full resize-none rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                                />
                            </div>
                            {rejectError ? (
                                <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs sm:text-sm font-medium text-rose-700">
                                    {rejectError}
                                </p>
                            ) : null}
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeRejectModal}
                                    disabled={updatingId === rejectModal.id}
                                    className="inline-flex h-9 items-center justify-center rounded-full border border-gray-300 bg-white px-4 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-60 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmReject}
                                    disabled={updatingId === rejectModal.id}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 transition-colors"
                                >
                                    {updatingId === rejectModal.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                    ) : (
                                        <XCircle className="h-4 w-4" aria-hidden />
                                    )}
                                    Confirm reject
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {reworkModal ? (
                <div
                    className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="expense-rework-modal-title"
                    onClick={closeReworkModal}
                >
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
                    <div
                        className="relative w-full max-w-md overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[16px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(245,158,11,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                                        Claim Rework
                                    </p>
                                    <h2 id="expense-rework-modal-title" className="text-lg font-light text-white">
                                        Send for rework
                                    </h2>
                                    <p className="mt-0.5 font-mono text-xs text-white/75">{reworkModal.expense_id}</p>
                                    <p className="mt-0.5 text-xs text-white/80">
                                        {reworkModal.employee_name || "Employee"} · {formatCurrency(reworkModal.amount)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeReworkModal}
                                    disabled={updatingId === reworkModal.id}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="space-y-4 p-5">
                            <p className="text-xs sm:text-sm text-[#616161]">
                                This expense will return to the employee as a draft. They can edit it and
                                resubmit for approval. Optionally add a note explaining what needs to be fixed.
                            </p>
                            <div>
                                <label
                                    htmlFor="expense-rework-reason"
                                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]"
                                >
                                    Rework note (optional)
                                </label>
                                <textarea
                                    id="expense-rework-reason"
                                    value={reworkReason}
                                    onChange={(e) => {
                                        setReworkReason(e.target.value);
                                        setReworkError("");
                                    }}
                                    rows={4}
                                    placeholder="What should the employee update?"
                                    className="w-full resize-none rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                                />
                            </div>
                            {reworkError ? (
                                <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs sm:text-sm font-medium text-rose-700">
                                    {reworkError}
                                </p>
                            ) : null}
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeReworkModal}
                                    disabled={updatingId === reworkModal.id}
                                    className="inline-flex h-9 items-center justify-center rounded-full border border-gray-300 bg-white px-4 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-60 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void confirmRework()}
                                    disabled={updatingId === reworkModal.id}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-amber-600 px-5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-amber-700 disabled:opacity-60 transition-colors"
                                >
                                    {updatingId === reworkModal.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                    ) : (
                                        <RotateCcw className="h-4 w-4" aria-hidden />
                                    )}
                                    Confirm rework
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {batchRejectModal ? (
                <div
                    className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="batch-reject-modal-title"
                    onClick={closeBatchRejectModal}
                >
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden />
                    <div
                        className="relative w-full max-w-md overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[16px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(225,29,72,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                                        Batch Review
                                    </p>
                                    <h2 id="batch-reject-modal-title" className="text-lg font-light text-white">
                                        Reject entire batch
                                    </h2>
                                    <p className="mt-0.5 text-xs text-white/80">
                                        {batchRejectModal.employeeName || "Employee"} · {batchRejectModal.employeeId}
                                    </p>
                                    <p className="mt-0.5 text-xs text-white/75">
                                        {batchRejectModal.pendingCount} pending expense
                                        {batchRejectModal.pendingCount === 1 ? "" : "s"} · {monthLabel}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeBatchRejectModal}
                                    disabled={Boolean(batchUpdatingId)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="space-y-4 p-5">
                            <p className="text-xs sm:text-sm text-[#616161]">
                                All pending expenses in this employee&apos;s monthly batch will be rejected with the
                                same reason.
                            </p>
                            <div>
                                <label
                                    htmlFor="batch-reject-reason"
                                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]"
                                >
                                    Rejection reason <span className="text-rose-600">*</span>
                                </label>
                                <textarea
                                    id="batch-reject-reason"
                                    value={rejectReason}
                                    onChange={(e) => {
                                        setRejectReason(e.target.value);
                                        setRejectError("");
                                    }}
                                    rows={4}
                                    placeholder="Reason for rejection…"
                                    className="w-full resize-none rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                                />
                            </div>
                            {rejectError ? (
                                <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs sm:text-sm font-medium text-rose-700">
                                    {rejectError}
                                </p>
                            ) : null}
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeBatchRejectModal}
                                    disabled={Boolean(batchUpdatingId)}
                                    className="inline-flex h-9 items-center justify-center rounded-full border border-gray-300 bg-white px-4 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-60 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmBatchReject}
                                    disabled={Boolean(batchUpdatingId)}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 transition-colors"
                                >
                                    {batchUpdatingId ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                    ) : (
                                        <XCircle className="h-4 w-4" aria-hidden />
                                    )}
                                    Reject batch
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Email Confirmation Popup Modal */}
            {emailConfirmTarget ? (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity" onClick={() => !emailSendingId && setEmailConfirmTarget(null)} />
                    <div className="relative w-full max-w-md overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl">
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Email Statement
                                    </p>
                                    <h3 className="text-lg font-light text-white">Confirm Expense Email</h3>
                                    <p className="text-xs text-white/75">{monthLabel}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setEmailConfirmTarget(null)}
                                    disabled={Boolean(emailSendingId)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5">
                            <div className="rounded-[12px] border border-[#0078D4]/20 bg-[#0078D4]/5 p-4 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Employee</span>
                                    <span className="font-semibold text-[#242424]">{emailConfirmTarget.employeeName || emailConfirmTarget.employeeId} ({emailConfirmTarget.employeeId})</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Approved Claims</span>
                                    <span className="font-semibold text-[#242424]">{emailConfirmTarget.approvedCount} record(s)</span>
                                </div>
                                <div className="pt-2 border-t border-[#0078D4]/15 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#242424]">Reimbursement Paid</span>
                                    <span className="text-xl font-semibold tabular-nums text-[#0078D4]">{formatCurrency(emailConfirmTarget.approvedAmount)}</span>
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-[#616161] leading-relaxed">
                                Official Expense Reimbursement Statement PDF document will be emailed directly to the employee&apos;s registered email address(es).
                            </p>

                            <div className="mt-3.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161] mb-1">
                                    CC Email Addresses <span className="font-normal normal-case text-[#616161]">(Optional, comma separated)</span>
                                </label>
                                <input
                                    type="text"
                                    value={ccEmails}
                                    onChange={(e) => {
                                        setCcEmails(e.target.value);
                                        if (typeof window !== "undefined") {
                                            localStorage.setItem("expense_cc_emails", e.target.value);
                                        }
                                    }}
                                    placeholder="e.g. accounts@viros.com, hr@viros.com"
                                    className="w-full h-9 rounded-[10px] border border-gray-300 bg-white px-3 text-xs font-medium text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                                />
                            </div>

                            <div className="mt-5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setEmailConfirmTarget(null)}
                                    disabled={Boolean(emailSendingId)}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void sendBatchEmail(emailConfirmTarget)}
                                    disabled={Boolean(emailSendingId)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] disabled:opacity-60 transition-colors"
                                >
                                    {emailSendingId ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Sending…
                                        </>
                                    ) : (
                                        <>
                                            <Mail className="h-4 w-4" />
                                            Confirm & Send Email
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Payment Confirmation Popup Modal */}
            {payConfirmTarget ? (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity" onClick={() => !batchUpdatingId && setPayConfirmTarget(null)} />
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
                                        Reimbursement Payout
                                    </p>
                                    <h3 className="text-lg font-light text-white">
                                        {payConfirmTarget.paymentStatus === "paid" ? "Confirm Payment" : "Revert to Hold"}
                                    </h3>
                                    <p className="text-xs text-white/75">{monthLabel}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPayConfirmTarget(null)}
                                    disabled={Boolean(batchUpdatingId)}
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
                                    <span className="font-semibold text-[#242424]">{payConfirmTarget.batch.employeeName || payConfirmTarget.batch.employeeId} ({payConfirmTarget.batch.employeeId})</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Approved Claims</span>
                                    <span className="font-semibold text-[#242424]">{payConfirmTarget.batch.approvedCount} record(s)</span>
                                </div>
                                <div className="pt-2 border-t border-emerald-200/70 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#242424]">Total Approved Amount</span>
                                    <span className="text-xl font-semibold tabular-nums text-emerald-700">{formatCurrency(payConfirmTarget.batch.approvedAmount)}</span>
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-[#616161] leading-relaxed">
                                {payConfirmTarget.paymentStatus === "paid"
                                    ? "This action will mark all approved reimbursement claims for this employee as Paid."
                                    : "This action will revert payment status to Hold."}
                            </p>

                            <div className="mt-5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setPayConfirmTarget(null)}
                                    disabled={Boolean(batchUpdatingId)}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void markBatchPayment(payConfirmTarget.batch, payConfirmTarget.paymentStatus)}
                                    disabled={Boolean(batchUpdatingId)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                                >
                                    {batchUpdatingId ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Updating…
                                        </>
                                    ) : (
                                        <>
                                            <Check className="h-4 w-4" />
                                            {payConfirmTarget.paymentStatus === "paid" ? "Confirm & Mark Paid" : "Confirm & Set Hold"}
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Approve All Confirmation Popup Modal */}
            {approveAllConfirmTarget ? (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity" onClick={() => !batchUpdatingId && setApproveAllConfirmTarget(null)} />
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
                                        Batch Approval
                                    </p>
                                    <h3 className="text-lg font-light text-white">Confirm Batch Approval</h3>
                                    <p className="text-xs text-white/75">{monthLabel}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setApproveAllConfirmTarget(null)}
                                    disabled={Boolean(batchUpdatingId)}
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
                                    <span className="font-semibold text-[#242424]">{approveAllConfirmTarget.employeeName || approveAllConfirmTarget.employeeId} ({approveAllConfirmTarget.employeeId})</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Pending Claims</span>
                                    <span className="font-semibold text-[#242424]">{approveAllConfirmTarget.pendingCount} record(s)</span>
                                </div>
                                <div className="pt-2 border-t border-emerald-200/70 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#242424]">Total Pending Amount</span>
                                    <span className="text-xl font-semibold tabular-nums text-emerald-700">{formatCurrency(approveAllConfirmTarget.pendingAmount)}</span>
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-[#616161] leading-relaxed">
                                All pending claims will be approved at full claimed value, and payment status will become Hold.
                            </p>

                            <div className="mt-5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setApproveAllConfirmTarget(null)}
                                    disabled={Boolean(batchUpdatingId)}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void reviewBatch(approveAllConfirmTarget, "approve")}
                                    disabled={Boolean(batchUpdatingId)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                                >
                                    {batchUpdatingId ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Approving…
                                        </>
                                    ) : (
                                        <>
                                            <CheckCheck className="h-4 w-4" />
                                            Confirm & Approve All
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Delete Expense Confirmation Popup Modal */}
            {deleteConfirmTarget ? (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity" onClick={() => !deletingId && setDeleteConfirmTarget(null)} />
                    <div className="relative w-full max-w-md overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl">
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(225,29,72,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                                        Permanent Action
                                    </p>
                                    <h3 className="text-lg font-light text-white">Delete Expense Claim</h3>
                                    <p className="text-xs font-mono text-white/75">{deleteConfirmTarget.expense_id}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDeleteConfirmTarget(null)}
                                    disabled={Boolean(deletingId)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5">
                            <div className="rounded-[12px] border border-rose-200/80 bg-rose-50/70 p-4 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Employee</span>
                                    <span className="font-semibold text-[#242424]">{deleteConfirmTarget.employee_name || deleteConfirmTarget.employee_id}</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#616161]">Title / Purpose</span>
                                    <span className="font-semibold text-[#242424]">{deleteConfirmTarget.title}</span>
                                </div>
                                <div className="pt-2 border-t border-rose-200/70 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#242424]">Claim Amount</span>
                                    <span className="text-xl font-semibold tabular-nums text-rose-700">{formatCurrency(deleteConfirmTarget.amount)}</span>
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-[#616161] leading-relaxed">
                                This will permanently delete this expense claim from the database. This action cannot be undone.
                            </p>

                            <div className="mt-5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setDeleteConfirmTarget(null)}
                                    disabled={Boolean(deletingId)}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] disabled:opacity-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void executeDeleteExpense(deleteConfirmTarget)}
                                    disabled={Boolean(deletingId)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 transition-colors"
                                >
                                    {deletingId ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Deleting…
                                        </>
                                    ) : (
                                        <>
                                            <Trash2 className="h-4 w-4" />
                                            Confirm & Delete
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Standalone CC Email Settings Modal */}
            {showCcSettingsModal ? (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs transition-opacity" onClick={() => setShowCcSettingsModal(false)} />
                    <div className="relative w-full max-w-md overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl">
                        <div className="relative overflow-hidden bg-[#04163b] px-5 py-4 text-white">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Email Preferences
                                    </p>
                                    <h3 className="text-lg font-light text-white">CC Email Settings</h3>
                                    <p className="text-xs text-white/75">Configure default CC recipients for expense emails</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowCcSettingsModal(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5 space-y-3">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161] mb-1">
                                    CC Email Addresses (Comma Separated)
                                </label>
                                <input
                                    type="text"
                                    value={ccEmails}
                                    onChange={(e) => {
                                        setCcEmails(e.target.value);
                                        if (typeof window !== "undefined") {
                                            localStorage.setItem("expense_cc_emails", e.target.value);
                                        }
                                    }}
                                    placeholder="e.g. accounts@viros.com, hr@viros.com"
                                    className="w-full h-9 rounded-[10px] border border-gray-300 bg-white px-3.5 text-xs sm:text-sm font-medium text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                                />
                                <p className="mt-1.5 text-xs text-[#616161] leading-relaxed">
                                    These CC email addresses will automatically receive copies of all Expense Reimbursement Statement PDFs sent via email.
                                </p>
                            </div>

                            <div className="pt-2 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowCcSettingsModal(false)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] transition-colors"
                                >
                                    <Check className="h-4 w-4" />
                                    Save & Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {toastState ? (
                <Toast
                    message={toastState.message}
                    type={toastState.type}
                    onClose={() => setToastState(null)}
                    duration={4500}
                />
            ) : null}
        </div>
    );
}

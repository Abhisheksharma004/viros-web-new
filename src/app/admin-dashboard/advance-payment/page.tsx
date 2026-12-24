"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    CheckCircle2,
    Clock,
    Eye,
    FileText,
    IndianRupee,
    Loader2,
    Pencil,
    Plus,
    Search,
    Trash2,
    User,
    Wallet,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type AdvanceStatus = "pending" | "recovering" | "recovered" | "cancelled";
type PaymentMode = "bank_transfer" | "cash" | "cheque";

type AdvanceApiRow = {
    id: number;
    advance_id: string;
    employee_id: string;
    full_name: string;
    department: string;
    designation: string;
    employee_status: string;
    amount: number;
    recovered_amount: number;
    advance_date: string;
    recovery_start_month: string;
    monthly_deduction: number;
    emi_months: number;
    payment_mode: PaymentMode;
    status: AdvanceStatus;
    purpose: string;
    notes: string;
    created_at: string;
};

type AdvanceRecord = {
    id: number;
    advanceId: string;
    employeeId: string;
    employeeName: string;
    department: string;
    designation: string;
    employeeStatus: string;
    amount: number;
    recoveredAmount: number;
    advanceDate: string;
    recoveryStartMonth: string;
    monthlyDeduction: number;
    emiMonths: number;
    paymentMode: PaymentMode;
    status: AdvanceStatus;
    purpose: string;
    notes: string;
    createdAt: string;
};

type EmployeeLookupRow = {
    employee_id: string;
    full_name: string;
    department: string;
    designation: string;
    employee_status: string;
};

const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
    bank_transfer: "Bank transfer",
    cash: "Cash",
    cheque: "Cheque",
};

const STATUS_CONFIG: Record<
    AdvanceStatus,
    { label: string; badge: string }
> = {
    pending: { label: "Pending", badge: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20" },
    recovering: { label: "Recovering", badge: "bg-sky-50 text-[#0078D4] ring-1 ring-inset ring-[#0078D4]/20" },
    recovered: { label: "Recovered", badge: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20" },
    cancelled: { label: "Cancelled", badge: "bg-gray-100 text-[#616161] ring-1 ring-inset ring-gray-300/60" },
};

function apiToAdvance(row: AdvanceApiRow): AdvanceRecord {
    return {
        id: row.id,
        advanceId: row.advance_id,
        employeeId: row.employee_id,
        employeeName: row.full_name,
        department: row.department,
        designation: row.designation,
        employeeStatus: row.employee_status,
        amount: row.amount,
        recoveredAmount: row.recovered_amount,
        advanceDate: row.advance_date,
        recoveryStartMonth: row.recovery_start_month,
        monthlyDeduction: row.monthly_deduction,
        emiMonths: row.emi_months,
        paymentMode: row.payment_mode,
        status: row.status,
        purpose: row.purpose,
        notes: row.notes,
        createdAt: row.created_at,
    };
}

function formToApiBody(form: ReturnType<typeof emptyForm>, status: AdvanceStatus) {
    return {
        employee_id: form.employeeId.trim().toUpperCase(),
        amount: parseAmount(form.amount),
        advance_date: form.advanceDate,
        recovery_start_month: form.recoveryStartMonth.trim(),
        monthly_deduction: parseAmount(form.monthlyDeduction),
        emi_months: parseEmiMonths(form.emiMonths),
        payment_mode: form.paymentMode,
        status,
        purpose: form.purpose.trim(),
        notes: form.notes.trim(),
    };
}

const emptyForm = () => ({
    employeeId: "",
    employeeName: "",
    department: "",
    designation: "",
    employeeStatus: "",
    amount: "",
    advanceDate: new Date().toISOString().slice(0, 10),
    recoveryStartMonth: "",
    monthlyDeduction: "",
    emiMonths: "",
    paymentMode: "bank_transfer" as PaymentMode,
    status: "pending" as AdvanceStatus,
    purpose: "",
    notes: "",
});

function parseAmount(value: string): number {
    const n = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(n) && n >= 0 ? n : 0;
}

function parseEmiMonths(value: string): number {
    const n = Number(value.trim());
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(120, n);
}

function roundToDecimals(value: number, decimals = 2): number {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}

function formatCalcNumber(value: number, decimals = 2): string {
    if (!Number.isFinite(value) || value <= 0) return "";
    return String(roundToDecimals(value, decimals));
}

function formatEmiMonthsDisplay(months: number): string {
    if (months <= 0) return "—";
    const rounded = roundToDecimals(months, 2);
    const label = rounded === 1 ? "month" : "months";
    const text = Number.isInteger(rounded)
        ? String(rounded)
        : rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
    return `${text} ${label}`;
}

function recoveryAmountFromForm(
    amount: string,
    editingId: number | null,
    records: AdvanceRecord[],
): number {
    const parsedAmount = parseAmount(amount);
    const existing = editingId !== null ? records.find((r) => r.id === editingId) : null;
    const recovered = existing?.recoveredAmount ?? 0;
    return Math.max(0, parsedAmount - recovered);
}

function calcEmiMonthsFromDeduction(recoveryAmount: number, monthlyDeduction: number): string {
    if (recoveryAmount <= 0 || monthlyDeduction <= 0) return "";
    return formatCalcNumber(Math.min(120, recoveryAmount / monthlyDeduction));
}

function calcMonthlyDeductionFromEmi(recoveryAmount: number, emiMonths: number): string {
    if (recoveryAmount <= 0 || emiMonths <= 0) return "";
    return formatCalcNumber(recoveryAmount / emiMonths);
}

function formatInr(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);
}

function formatDateDisplay(iso: string): string {
    if (!iso) return "—";
    const d = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatMonthDisplay(ym: string): string {
    if (!/^\d{4}-\d{2}$/.test(ym)) return ym || "—";
    const d = new Date(`${ym}-01T12:00:00`);
    return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function remainingBalance(row: Pick<AdvanceRecord, "amount" | "recoveredAmount">): number {
    return Math.max(0, row.amount - row.recoveredAmount);
}

function deriveStatus(
    amount: number,
    recovered: number,
    selected: AdvanceStatus,
): AdvanceStatus {
    if (selected === "cancelled") return "cancelled";
    if (amount > 0 && recovered >= amount) return "recovered";
    if (recovered > 0) return "recovering";
    return selected === "recovered" ? "recovered" : selected;
}

function EmployeeStatusBadge({ status }: { status: string }) {
    const trimmed = status.trim() || "—";
    const isActive = trimmed === "Active";
    const tone = isActive
        ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
        : "bg-gray-100 text-[#616161] ring-1 ring-inset ring-gray-300/60";
    return (
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone}`}>
            {trimmed}
        </span>
    );
}

function AdvanceStatusBadge({ status }: { status: AdvanceStatus }) {
    const cfg = STATUS_CONFIG[status];
    return (
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cfg.badge}`}>
            {cfg.label}
        </span>
    );
}

function EmployeeDetailsBlock({
    employeeName,
    department,
    designation,
    employeeStatus,
}: {
    employeeName: string;
    department: string;
    designation: string;
    employeeStatus: string;
}) {
    return (
        <div className="rounded-[12px] border border-[#0078D4]/15 bg-[#0078D4]/5 p-3.5 sm:p-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                <User className="h-3.5 w-3.5" aria-hidden />
                Employee details
            </p>
            <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                    <dt className="text-[11px] font-medium text-[#616161]">Name</dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">{employeeName || "—"}</dd>
                </div>
                <div>
                    <dt className="text-[11px] font-medium text-[#616161]">Status</dt>
                    <dd className="mt-0.5">
                        {employeeStatus ? (
                            <EmployeeStatusBadge status={employeeStatus} />
                        ) : (
                            <span className="text-xs sm:text-sm text-[#242424]">—</span>
                        )}
                    </dd>
                </div>
                <div>
                    <dt className="text-[11px] font-medium text-[#616161]">Department</dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">{department || "—"}</dd>
                </div>
                <div>
                    <dt className="text-[11px] font-medium text-[#616161]">Designation</dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">{designation || "—"}</dd>
                </div>
            </dl>
        </div>
    );
}

export default function AdvancePaymentPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [records, setRecords] = useState<AdvanceRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [viewDetail, setViewDetail] = useState<AdvanceRecord | null>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState("");
    const [isLookingUpEmployee, setIsLookingUpEmployee] = useState(false);
    const [showEmployeeDetails, setShowEmployeeDetails] = useState(false);
    const [employeeLookupHint, setEmployeeLookupHint] = useState("");
    const lookupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const fetchAdvancePayments = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const resp = await fetch("/api/admin/advance-payments", { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string"
                        ? data.message
                        : "Failed to load advance payments",
                );
            }
            const rows: AdvanceApiRow[] = Array.isArray(data) ? data : [];
            setRecords(rows.map(apiToAdvance));
        } catch (error) {
            console.error("Error loading advance payments:", error);
            setLoadError(
                error instanceof Error ? error.message : "Failed to load advance payments",
            );
            setRecords([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchAdvancePayments();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchAdvancePayments]);

    const inputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 disabled:bg-[#F5F5F7] disabled:text-[#616161]";
    const labelClass = "mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]";

    const lookupEmployeeById = useCallback(async (employeeId: string) => {
        const trimmed = employeeId.trim();
        if (!trimmed) {
            setShowEmployeeDetails(false);
            setEmployeeLookupHint("");
            setForm((prev) => ({
                ...prev,
                employeeName: "",
                department: "",
                designation: "",
                employeeStatus: "",
            }));
            return;
        }

        try {
            setIsLookingUpEmployee(true);
            setEmployeeLookupHint("");

            const resp = await fetch(
                `/api/admin/employees/lookup?employee_id=${encodeURIComponent(trimmed)}`,
                { cache: "no-store" },
            );

            if (!resp.ok) {
                if (resp.status === 404) {
                    setShowEmployeeDetails(false);
                    setEmployeeLookupHint("No employee found with this ID.");
                    setForm((prev) => ({
                        ...prev,
                        employeeName: "",
                        department: "",
                        designation: "",
                        employeeStatus: "",
                    }));
                    return;
                }
                const data = await resp.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Lookup failed");
            }

            const data: EmployeeLookupRow = await resp.json();
            setShowEmployeeDetails(true);
            setEmployeeLookupHint("Employee details loaded.");
            setForm((prev) => ({
                ...prev,
                employeeName: data.full_name ?? "",
                department: data.department ?? "",
                designation: data.designation ?? "",
                employeeStatus: data.employee_status ?? "Active",
            }));
        } catch (error) {
            console.error("Employee lookup failed:", error);
            setShowEmployeeDetails(false);
            setEmployeeLookupHint("Could not load employee details. Try again.");
            setForm((prev) => ({
                ...prev,
                employeeName: "",
                department: "",
                designation: "",
                employeeStatus: "",
            }));
        } finally {
            setIsLookingUpEmployee(false);
        }
    }, []);

    useEffect(() => {
        if (!modalOpen) return;
        const trimmed = form.employeeId.trim();
        if (!trimmed) {
            return;
        }
        if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
        lookupTimerRef.current = setTimeout(() => {
            void lookupEmployeeById(trimmed);
        }, 400);
        return () => {
            if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
        };
    }, [form.employeeId, modalOpen, lookupEmployeeById]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return records.filter((r) => {
            if (filterStatus && r.status !== filterStatus) return false;
            if (!q) return true;
            return (
                r.advanceId.toLowerCase().includes(q) ||
                r.employeeId.toLowerCase().includes(q) ||
                r.employeeName.toLowerCase().includes(q) ||
                r.department.toLowerCase().includes(q) ||
                r.purpose.toLowerCase().includes(q) ||
                STATUS_CONFIG[r.status].label.toLowerCase().includes(q)
            );
        });
    }, [records, search, filterStatus]);

    const stats = useMemo(() => {
        const active = records.filter((r) => r.status !== "cancelled");
        const outstanding = active.reduce((sum, r) => sum + remainingBalance(r), 0);
        const totalGiven = active.reduce((sum, r) => sum + r.amount, 0);
        const recovering = records.filter((r) => r.status === "recovering").length;
        const recovered = records.filter((r) => r.status === "recovered").length;
        return { total: records.length, outstanding, totalGiven, recovering, recovered };
    }, [records]);

    const resetEmployeeLookup = () => {
        setShowEmployeeDetails(false);
        setEmployeeLookupHint("");
        setIsLookingUpEmployee(false);
        if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingId(null);
        setForm(emptyForm());
        setFormError("");
        resetEmployeeLookup();
    };

    const closeViewModal = () => setViewDetail(null);

    const openAdd = () => {
        setForm(emptyForm());
        setEditingId(null);
        setFormError("");
        resetEmployeeLookup();
        setModalOpen(true);
    };

    const openEdit = (row: AdvanceRecord) => {
        setForm({
            employeeId: row.employeeId,
            employeeName: row.employeeName,
            department: row.department,
            designation: row.designation,
            employeeStatus: row.employeeStatus,
            amount: String(row.amount),
            advanceDate: row.advanceDate,
            recoveryStartMonth: row.recoveryStartMonth,
            monthlyDeduction: String(row.monthlyDeduction),
            emiMonths: row.emiMonths > 0 ? String(row.emiMonths) : "",
            paymentMode: row.paymentMode,
            status: row.status,
            purpose: row.purpose,
            notes: row.notes,
        });
        setEditingId(row.id);
        setShowEmployeeDetails(true);
        setEmployeeLookupHint("Employee details loaded.");
        setFormError("");
        setModalOpen(true);
    };

    const openView = (row: AdvanceRecord) => setViewDetail(row);

    const handleDelete = async (row: AdvanceRecord) => {
        if (!window.confirm(`Delete advance ${row.advanceId} for ${row.employeeName}?`)) return;
        try {
            const resp = await fetch(`/api/admin/advance-payments/${row.id}`, {
                method: "DELETE",
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setRecords((prev) => prev.filter((r) => r.id !== row.id));
            if (viewDetail?.id === row.id) closeViewModal();
        } catch (error) {
            console.error("Delete advance failed:", error);
            alert(error instanceof Error ? error.message : "Failed to delete advance");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;
        setFormError("");

        if (!form.employeeId.trim()) {
            setFormError("Employee ID is required.");
            return;
        }
        if (!showEmployeeDetails || !form.employeeName.trim()) {
            setFormError("Enter a valid Employee ID and wait for details to load.");
            return;
        }
        const amount = parseAmount(form.amount);
        if (amount <= 0) {
            setFormError("Advance amount must be greater than zero.");
            return;
        }
        if (!form.advanceDate) {
            setFormError("Advance date is required.");
            return;
        }

        const existing = editingId !== null ? records.find((r) => r.id === editingId) : null;
        const recoveredAmount = existing?.recoveredAmount ?? 0;
        const status = deriveStatus(amount, recoveredAmount, form.status);
        const isEdit = editingId !== null;
        const body = formToApiBody(form, status);

        try {
            setIsSubmitting(true);
            const resp = await fetch(
                isEdit ? `/api/admin/advance-payments/${editingId}` : "/api/admin/advance-payments",
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body),
                },
            );
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Save failed");
            }
            const saved = apiToAdvance(data as AdvanceApiRow);
            if (isEdit) {
                setRecords((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
            } else {
                setRecords((prev) => [saved, ...prev]);
            }
            closeModal();
        } catch (error) {
            console.error("Save advance failed:", error);
            setFormError(error instanceof Error ? error.message : "Failed to save advance");
        } finally {
            setIsSubmitting(false);
        }
    };

    const formRemaining = useMemo(() => {
        const amount = parseAmount(form.amount);
        const existing = editingId !== null ? records.find((r) => r.id === editingId) : null;
        const recovered = existing?.recoveredAmount ?? 0;
        return Math.max(0, amount - recovered);
    }, [form.amount, editingId, records]);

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
                            Advance Payment
                        </h1>
                        <p className="mt-0.5 text-xs text-white/75">
                            Manage employee salary advances, EMI recovery schedules, and balances.
                        </p>
                    </div>
                    {(canWrite || isAdmin) && (
                        <button
                            type="button"
                            onClick={openAdd}
                            disabled={isLoading}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#106ebe] disabled:opacity-60"
                        >
                            <Plus className="h-4 w-4" aria-hidden />
                            Add advance
                        </button>
                    )}
                </div>
            </div>

            {loadError ? (
                <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
                    {loadError}
                </div>
            ) : null}

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {[
                    {
                        label: "Total records",
                        value: String(stats.total),
                        tone: "text-[#242424]",
                        iconWrap: "bg-[#0078D4]/10 text-[#0078D4]",
                        Icon: FileText,
                    },
                    {
                        label: "Total given",
                        value: formatInr(stats.totalGiven),
                        tone: "text-[#0078D4]",
                        iconWrap: "bg-sky-50 text-[#0078D4]",
                        Icon: IndianRupee,
                    },
                    {
                        label: "Outstanding",
                        value: formatInr(stats.outstanding),
                        tone: "text-amber-700",
                        iconWrap: "bg-amber-50 text-amber-700",
                        Icon: Clock,
                    },
                    {
                        label: "Recovering",
                        value: String(stats.recovering),
                        tone: "text-[#04163b]",
                        iconWrap: "bg-indigo-50 text-[#04163b]",
                        Icon: Wallet,
                    },
                    {
                        label: "Recovered",
                        value: String(stats.recovered),
                        tone: "text-emerald-700",
                        iconWrap: "bg-emerald-50 text-emerald-700",
                        Icon: CheckCircle2,
                    },
                ].map((item) => {
                    const KpiIcon = item.Icon;
                    return (
                        <div
                            key={item.label}
                            className="flex items-center justify-between gap-2.5 rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4"
                        >
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    {item.label}
                                </p>
                                <p className={`mt-1 truncate text-xl sm:text-2xl font-light tabular-nums ${item.tone}`}>
                                    {item.value}
                                </p>
                            </div>
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${item.iconWrap}`}>
                                <KpiIcon className="h-4 w-4" aria-hidden />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Records Table Card */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div>
                        <p className="text-sm font-semibold text-[#242424]">Advance payment records</p>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading…" : `Showing ${filtered.length} record(s)`}
                        </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="relative min-w-0 sm:w-64">
                            <Search
                                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]"
                                aria-hidden
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search ID, employee, purpose…"
                                className={`${inputClass} pl-8`}
                            />
                        </div>
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className={`${inputClass} w-full sm:w-40 shrink-0`}
                        >
                            <option value="">All statuses</option>
                            {(Object.keys(STATUS_CONFIG) as AdvanceStatus[]).map((key) => (
                                <option key={key} value={key}>
                                    {STATUS_CONFIG[key].label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200/80">
                        <thead className="bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                    Advance ID
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Employee
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Advance date
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Amount
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Recovered
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Balance
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Recovery
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Status
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200/70">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-12 text-center text-xs sm:text-sm text-[#616161]">
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" aria-hidden />
                                            Loading advance records…
                                        </span>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-10 text-center text-xs sm:text-sm text-[#616161]">
                                        No advance records found.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((row) => (
                                    <tr key={row.id} className="bg-white transition-colors hover:bg-[#F5F5F7]/70">
                                        <td className="whitespace-nowrap px-4 py-3 sm:px-5">
                                            <p className="text-xs sm:text-sm font-semibold text-[#04163b]">
                                                {row.advanceId}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="text-xs sm:text-sm font-semibold text-[#242424]">
                                                {row.employeeName}
                                            </p>
                                            <p className="text-xs text-[#616161]">{row.employeeId}</p>
                                            {row.department ? (
                                                <p className="text-xs text-[#616161]">{row.department}</p>
                                            ) : null}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm text-[#616161]">
                                            {formatDateDisplay(row.advanceDate)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-semibold tabular-nums text-[#242424]">
                                            {formatInr(row.amount)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-medium tabular-nums text-emerald-700">
                                            {formatInr(row.recoveredAmount)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs sm:text-sm font-semibold tabular-nums text-amber-700">
                                            {formatInr(remainingBalance(row))}
                                        </td>
                                        <td className="px-4 py-3 text-xs sm:text-sm text-[#616161]">
                                            {row.monthlyDeduction > 0 || row.emiMonths > 0 ? (
                                                <>
                                                    {row.monthlyDeduction > 0 ? (
                                                        <p className="font-medium text-[#242424]">{formatInr(row.monthlyDeduction)}/mo</p>
                                                    ) : null}
                                                    {row.emiMonths > 0 ? (
                                                        <p className="text-xs text-[#616161]">
                                                            {formatEmiMonthsDisplay(row.emiMonths)} EMI
                                                        </p>
                                                    ) : null}
                                                    {row.recoveryStartMonth ? (
                                                        <p className="text-xs text-[#616161]">
                                                            from {formatMonthDisplay(row.recoveryStartMonth)}
                                                        </p>
                                                    ) : null}
                                                </>
                                            ) : (
                                                <span className="text-[#616161]">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <AdvanceStatusBadge status={row.status} />
                                        </td>
                                        <td className="px-4 py-3 text-right sm:px-5">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openView(row)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#0078D4]/20 bg-[#0078D4]/5 text-[#0078D4] transition-colors hover:bg-[#0078D4] hover:text-white"
                                                    aria-label="View advance"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                </button>
                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(row)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200 bg-white text-[#616161] transition-colors hover:border-[#0078D4]/40 hover:bg-[#F5F5F7] hover:text-[#242424]"
                                                        aria-label="Edit advance"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(row)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-rose-200/80 bg-rose-50/70 text-rose-600 transition-colors hover:bg-rose-600 hover:text-white"
                                                        aria-label="Delete advance"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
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
                        onClick={closeViewModal}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(90vh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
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
                                        Advance Overview
                                    </p>
                                    <h3 className="text-lg font-light text-white">Advance details</h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeViewModal}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                                    aria-label="Close"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Advance ID</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#04163b]">
                                        {viewDetail.advanceId}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Employee ID</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {viewDetail.employeeId}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Status</p>
                                    <div className="mt-1">
                                        <AdvanceStatusBadge status={viewDetail.status} />
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Employee</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {viewDetail.employeeName}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Department</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {viewDetail.department || "—"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Designation</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {viewDetail.designation || "—"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Advance amount</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-[#242424]">
                                        {formatInr(viewDetail.amount)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Balance</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-amber-700">
                                        {formatInr(remainingBalance(viewDetail))}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Advance date</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {formatDateDisplay(viewDetail.advanceDate)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Payment mode</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {PAYMENT_MODE_LABELS[viewDetail.paymentMode]}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Monthly deduction</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-[#242424]">
                                        {viewDetail.monthlyDeduction > 0
                                            ? formatInr(viewDetail.monthlyDeduction)
                                            : "—"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Recovery from</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {formatMonthDisplay(viewDetail.recoveryStartMonth)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Number of EMI months</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#242424]">
                                        {viewDetail.emiMonths > 0
                                            ? formatEmiMonthsDisplay(viewDetail.emiMonths)
                                            : "—"}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Purpose</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#242424] whitespace-pre-wrap">
                                        {viewDetail.purpose || "—"}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Notes</p>
                                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#242424] whitespace-pre-wrap">
                                        {viewDetail.notes || "—"}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex shrink-0 justify-end border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5 sm:px-6">
                            <button
                                type="button"
                                onClick={closeViewModal}
                                className="rounded-full bg-[#0078D4] px-6 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {modalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={closeModal}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(90vh,740px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative shrink-0 overflow-hidden bg-[#04163b] px-5 py-4 text-white sm:px-6">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(500px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Advance Disbursement
                                    </p>
                                    <h3 className="text-lg font-light text-white">
                                        {editingId !== null ? "Edit advance" : "Add advance"}
                                    </h3>
                                    <p className="mt-0.5 text-xs text-white/75">
                                        Record employee advance and salary recovery plan.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                                    aria-label="Close"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                            <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
                                {formError ? (
                                    <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-rose-700">
                                        {formError}
                                    </p>
                                ) : null}

                                <div>
                                    <label className={labelClass}>Employee ID</label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={form.employeeId}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                setForm((f) => ({
                                                    ...f,
                                                    employeeId: value,
                                                    employeeName: "",
                                                    department: "",
                                                    designation: "",
                                                    employeeStatus: "",
                                                }));
                                                setShowEmployeeDetails(false);
                                                setEmployeeLookupHint("");
                                            }}
                                            disabled={isLookingUpEmployee || editingId !== null}
                                            required
                                            placeholder="e.g. VIROS-001"
                                            className={`${inputClass} pr-10`}
                                        />
                                        {isLookingUpEmployee ? (
                                            <Loader2
                                                className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#0078D4]"
                                                aria-hidden
                                            />
                                        ) : null}
                                    </div>
                                    {employeeLookupHint ? (
                                        <p
                                            className={`mt-1.5 text-xs ${
                                                employeeLookupHint.includes("loaded")
                                                    ? "text-emerald-600"
                                                    : "text-amber-600"
                                            }`}
                                        >
                                            {employeeLookupHint}
                                        </p>
                                    ) : null}
                                </div>

                                {showEmployeeDetails ? (
                                    <EmployeeDetailsBlock
                                        employeeName={form.employeeName}
                                        department={form.department}
                                        designation={form.designation}
                                        employeeStatus={form.employeeStatus}
                                    />
                                ) : null}

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={labelClass}>Advance amount</label>
                                        <div className="relative">
                                            <IndianRupee
                                                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]"
                                                aria-hidden
                                            />
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                value={form.amount}
                                                onChange={(e) =>
                                                    setForm((f) => {
                                                        const amount = e.target.value;
                                                        const recoveryAmount = recoveryAmountFromForm(
                                                            amount,
                                                            editingId,
                                                            records,
                                                        );
                                                        const parsedMonths = parseEmiMonths(f.emiMonths);
                                                        const parsedMonthly = parseAmount(f.monthlyDeduction);
                                                        let monthlyDeduction = f.monthlyDeduction;
                                                        let emiMonths = f.emiMonths;
                                                        if (recoveryAmount > 0) {
                                                            if (parsedMonths > 0) {
                                                                monthlyDeduction = calcMonthlyDeductionFromEmi(
                                                                    recoveryAmount,
                                                                    parsedMonths,
                                                                );
                                                            } else if (parsedMonthly > 0) {
                                                                emiMonths = calcEmiMonthsFromDeduction(
                                                                    recoveryAmount,
                                                                    parsedMonthly,
                                                                );
                                                            }
                                                        }
                                                        return { ...f, amount, monthlyDeduction, emiMonths };
                                                    })
                                                }
                                                required
                                                placeholder="e.g. 15000"
                                                className={`${inputClass} pl-8`}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClass}>Advance date</label>
                                        <input
                                            type="date"
                                            value={form.advanceDate}
                                            onChange={(e) =>
                                                setForm((f) => ({ ...f, advanceDate: e.target.value }))
                                            }
                                            required
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={labelClass}>Payment mode</label>
                                        <select
                                            value={form.paymentMode}
                                            onChange={(e) =>
                                                setForm((f) => ({
                                                    ...f,
                                                    paymentMode: e.target.value as PaymentMode,
                                                }))
                                            }
                                            className={inputClass}
                                        >
                                            {(Object.keys(PAYMENT_MODE_LABELS) as PaymentMode[]).map(
                                                (key) => (
                                                    <option key={key} value={key}>
                                                        {PAYMENT_MODE_LABELS[key]}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={labelClass}>Status</label>
                                        <select
                                            value={form.status}
                                            onChange={(e) =>
                                                setForm((f) => ({
                                                    ...f,
                                                    status: e.target.value as AdvanceStatus,
                                                }))
                                            }
                                            className={inputClass}
                                        >
                                            {(Object.keys(STATUS_CONFIG) as AdvanceStatus[]).map(
                                                (key) => (
                                                    <option key={key} value={key}>
                                                        {STATUS_CONFIG[key].label}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </div>
                                </div>

                                <div className="rounded-[12px] border border-[#0078D4]/15 bg-[#0078D4]/5 p-4 space-y-3">
                                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                                        <Wallet className="h-3.5 w-3.5" aria-hidden />
                                        Salary recovery plan
                                    </p>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className={labelClass}>Monthly deduction</label>
                                            <div className="relative">
                                                <IndianRupee
                                                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]"
                                                    aria-hidden
                                                />
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={form.monthlyDeduction}
                                                    onChange={(e) =>
                                                        setForm((f) => {
                                                            const monthlyDeduction = e.target.value;
                                                            const recoveryAmount = recoveryAmountFromForm(
                                                                f.amount,
                                                                editingId,
                                                                records,
                                                            );
                                                            const parsedMonthly = parseAmount(monthlyDeduction);
                                                            return {
                                                                ...f,
                                                                monthlyDeduction,
                                                                emiMonths:
                                                                    parsedMonthly > 0 && recoveryAmount > 0
                                                                        ? calcEmiMonthsFromDeduction(
                                                                              recoveryAmount,
                                                                              parsedMonthly,
                                                                          )
                                                                        : f.emiMonths,
                                                            };
                                                        })
                                                    }
                                                    placeholder="e.g. 2500"
                                                    className={`${inputClass} pl-8`}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className={labelClass}>Number of EMI months</label>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                value={form.emiMonths}
                                                onChange={(e) =>
                                                    setForm((f) => {
                                                        const emiMonths = e.target.value;
                                                        const recoveryAmount = recoveryAmountFromForm(
                                                            f.amount,
                                                            editingId,
                                                            records,
                                                        );
                                                        const parsedMonths = parseEmiMonths(emiMonths);
                                                        return {
                                                            ...f,
                                                            emiMonths,
                                                            monthlyDeduction:
                                                                parsedMonths > 0 && recoveryAmount > 0
                                                                    ? calcMonthlyDeductionFromEmi(
                                                                          recoveryAmount,
                                                                          parsedMonths,
                                                                      )
                                                                    : f.monthlyDeduction,
                                                        };
                                                    })
                                                }
                                                placeholder="e.g. 6"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClass}>Recovery start month</label>
                                        <input
                                            type="month"
                                            value={form.recoveryStartMonth}
                                            onChange={(e) =>
                                                setForm((f) => ({
                                                    ...f,
                                                    recoveryStartMonth: e.target.value,
                                                }))
                                            }
                                            className={inputClass}
                                        />
                                    </div>
                                    {editingId !== null ? (
                                        <p className="text-xs text-[#616161]">
                                            Outstanding balance:{" "}
                                            <span className="font-semibold text-amber-700">
                                                {formatInr(formRemaining)}
                                            </span>
                                        </p>
                                    ) : null}
                                </div>

                                <div>
                                    <label className={labelClass}>Purpose</label>
                                    <input
                                        type="text"
                                        value={form.purpose}
                                        onChange={(e) =>
                                            setForm((f) => ({ ...f, purpose: e.target.value }))
                                        }
                                        placeholder="e.g. Medical emergency, travel advance"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Notes <span className="font-normal normal-case text-[#616161]">(optional)</span>
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={form.notes}
                                        onChange={(e) =>
                                            setForm((f) => ({ ...f, notes: e.target.value }))
                                        }
                                        placeholder="Recovery instructions, approval reference…"
                                        className={`${inputClass} resize-none`}
                                    />
                                </div>
                            </div>

                            <div className="flex shrink-0 justify-end gap-2.5 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-full border border-gray-300 bg-white px-5 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={
                                        isSubmitting ||
                                        !showEmployeeDetails ||
                                        !form.employeeName.trim()
                                    }
                                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                            Saving…
                                        </>
                                    ) : editingId !== null ? (
                                        "Save changes"
                                    ) : (
                                        "Create advance"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

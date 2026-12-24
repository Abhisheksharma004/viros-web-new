"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import EmployeeAvatar from "@/components/common/EmployeeAvatar";
import { useEmployeePhotoMap } from "@/hooks/useEmployeePhotoMap";
import {
    Banknote,
    CheckCircle2,
    Eye,
    Loader2,
    Pencil,
    Plus,
    Save,
    Search,
    Trash2,
    TrendingUp,
    User,
    Users,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type EmployeeLookupRow = {
    employee_id: string;
    full_name: string;
    department: string;
    designation: string;
    official_email: string;
    employee_status: string;
};

type SalaryRecord = {
    id: number;
    employeeId: string;
    employeeName: string;
    department: string;
    designation: string;
    employeeStatus: string;
    basicSalary: number;
    hra: number;
    conveyance: number;
    specialAllowance: number;
    performanceAllowance: number;
    bonus: number;
    otherAllowance: number;
    pf: number;
    pfPercent: number;
    esi: number;
    tds: number;
    advanceDeduction: number;
    leaveDeduction: number;
    active: boolean;
    notes: string;
};

type SalaryFormState = {
    employeeId: string;
    employeeName: string;
    department: string;
    designation: string;
    employeeStatus: string;
    basicSalary: string;
    hra: string;
    conveyance: string;
    specialAllowance: string;
    performanceAllowance: string;
    bonus: string;
    otherAllowance: string;
    pf: string;
    pfPercent: string;
    esi: string;
    tds: string;
    advanceDeduction: string;
    leaveDeduction: string;
    active: boolean;
    notes: string;
};

type SalaryApiRow = {
    id: number;
    employee_id: string;
    full_name: string;
    department: string;
    designation: string;
    employee_status: string;
    basic_salary: number;
    hra: number;
    conveyance: number;
    special_allowance: number;
    performance_allowance: number;
    bonus: number;
    other_allowance: number;
    pf: number;
    pf_percent: number;
    esi: number;
    tds: number;
    advance_deduction: number;
    leave_deduction: number;
    is_active: boolean;
    notes: string;
};

function apiToSalary(row: SalaryApiRow): SalaryRecord {
    return {
        id: row.id,
        employeeId: row.employee_id,
        employeeName: row.full_name,
        department: row.department,
        designation: row.designation,
        employeeStatus: row.employee_status,
        basicSalary: row.basic_salary,
        hra: row.hra,
        conveyance: row.conveyance,
        specialAllowance: row.special_allowance,
        performanceAllowance: row.performance_allowance,
        bonus: row.bonus,
        otherAllowance: row.other_allowance,
        pf: row.pf,
        pfPercent: row.pf_percent,
        esi: row.esi,
        tds: row.tds,
        advanceDeduction: row.advance_deduction,
        leaveDeduction: row.leave_deduction,
        active: row.is_active,
        notes: row.notes,
    };
}

function formToApiBody(form: SalaryFormState) {
    return {
        employee_id: form.employeeId.trim().toUpperCase(),
        basic_salary: parseAmount(form.basicSalary),
        hra: parseAmount(form.hra),
        conveyance: parseAmount(form.conveyance),
        special_allowance: parseAmount(form.specialAllowance),
        performance_allowance: parseAmount(form.performanceAllowance),
        bonus: parseAmount(form.bonus),
        other_allowance: parseAmount(form.otherAllowance),
        pf: parseAmount(form.pf),
        pf_percent: parseAmount(form.pfPercent),
        esi: parseAmount(form.esi),
        tds: parseAmount(form.tds),
        advance_deduction: parseAmount(form.advanceDeduction),
        leave_deduction: parseAmount(form.leaveDeduction),
        is_active: form.active,
        notes: form.notes.trim(),
    };
}

function recordToApiBody(row: SalaryRecord) {
    return {
        basic_salary: row.basicSalary,
        hra: row.hra,
        conveyance: row.conveyance,
        special_allowance: row.specialAllowance,
        performance_allowance: row.performanceAllowance,
        bonus: row.bonus,
        other_allowance: row.otherAllowance,
        pf: row.pf,
        pf_percent: row.pfPercent,
        esi: row.esi,
        tds: row.tds,
        advance_deduction: row.advanceDeduction,
        leave_deduction: row.leaveDeduction,
        is_active: row.active,
        notes: row.notes,
    };
}

const emptyForm = (): SalaryFormState => ({
    employeeId: "",
    employeeName: "",
    department: "",
    designation: "",
    employeeStatus: "",
    basicSalary: "",
    hra: "",
    conveyance: "",
    specialAllowance: "",
    performanceAllowance: "",
    bonus: "",
    otherAllowance: "",
    pf: "",
    pfPercent: "12",
    esi: "",
    tds: "",
    advanceDeduction: "",
    leaveDeduction: "",
    active: true,
    notes: "",
});

function formatINR(amount: number) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount);
}

function parseAmount(value: string | number): number {
    if (typeof value === "number") return Math.max(0, value);
    return Math.max(0, Number(value) || 0);
}

function grossSalary(
    row: Pick<
        SalaryRecord,
        | "basicSalary"
        | "hra"
        | "conveyance"
        | "specialAllowance"
        | "performanceAllowance"
        | "bonus"
        | "otherAllowance"
    >,
) {
    return (
        row.basicSalary +
        row.hra +
        row.conveyance +
        row.specialAllowance +
        row.performanceAllowance +
        row.bonus +
        row.otherAllowance
    );
}

function totalDeductions(
    row: Pick<SalaryRecord, "pf" | "esi" | "tds" | "advanceDeduction" | "leaveDeduction">,
) {
    return row.pf + row.esi + row.tds + row.advanceDeduction + row.leaveDeduction;
}

function netSalary(row: SalaryRecord) {
    return grossSalary(row) - totalDeductions(row);
}

function grossFromForm(form: SalaryFormState) {
    return (
        parseAmount(form.basicSalary) +
        parseAmount(form.hra) +
        parseAmount(form.conveyance) +
        parseAmount(form.specialAllowance) +
        parseAmount(form.performanceAllowance) +
        parseAmount(form.bonus) +
        parseAmount(form.otherAllowance)
    );
}

function deductionsFromForm(form: SalaryFormState) {
    return (
        parseAmount(form.pf) +
        parseAmount(form.esi) +
        parseAmount(form.tds) +
        parseAmount(form.advanceDeduction) +
        parseAmount(form.leaveDeduction)
    );
}

const EARNING_FIELDS = [
    { key: "basicSalary" as const, label: "Basic Salary" },
    { key: "hra" as const, label: "HRA" },
    { key: "conveyance" as const, label: "Conveyance" },
    { key: "specialAllowance" as const, label: "Special Allowance" },
    { key: "performanceAllowance" as const, label: "Performance Allowance" },
    { key: "bonus" as const, label: "Bonus" },
    { key: "otherAllowance" as const, label: "Other Allowance" },
];

const DEDUCTION_FIELDS = [
    { key: "pf" as const, label: "PF" },
    { key: "esi" as const, label: "ESI" },
    { key: "tds" as const, label: "TDS" },
    { key: "advanceDeduction" as const, label: "Advance Deduction" },
    { key: "leaveDeduction" as const, label: "Leave Deduction" },
];

function EmployeeStatusBadge({ status }: { status: string }) {
    const trimmed = status.trim() || "—";
    const isActive = trimmed === "Active";
    const tone = isActive
        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
        : "bg-gray-100 text-[#616161] ring-1 ring-gray-300/60";
    return (
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone}`}>
            {trimmed}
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

function sanitizeAmountInput(raw: string) {
    const cleaned = raw.replace(/,/g, "").trim();
    if (cleaned === "" || /^\d*\.?\d*$/.test(cleaned)) return cleaned;
    return null;
}

function sanitizePercentInput(raw: string) {
    const cleaned = raw.trim();
    if (cleaned === "" || /^\d*\.?\d*$/.test(cleaned)) return cleaned;
    return null;
}

function pfFromBasicAndPercent(basic: number, percent: number) {
    if (basic <= 0 || percent <= 0) return 0;
    return Math.round((basic * percent) / 100);
}

function derivePfPercent(row: Pick<SalaryRecord, "basicSalary" | "pf" | "pfPercent">) {
    if (row.pfPercent > 0) return row.pfPercent;
    if (row.basicSalary > 0 && row.pf > 0) {
        return Math.round((row.pf / row.basicSalary) * 1000) / 10;
    }
    return 12;
}

function SalaryAmountInput({
    value,
    onChange,
    disabled,
    inputClass,
}: {
    value: string;
    onChange?: (value: string) => void;
    disabled?: boolean;
    inputClass: string;
}) {
    return (
        <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-500">
                ₹
            </span>
            <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={value}
                onChange={
                    onChange
                        ? (e) => {
                              const next = sanitizeAmountInput(e.target.value);
                              if (next !== null) onChange(next);
                          }
                        : undefined
                }
                onWheel={(e) => {
                    e.currentTarget.blur();
                }}
                disabled={disabled}
                readOnly={!onChange}
                className={`${inputClass} pl-8 text-right tabular-nums ${disabled || !onChange ? "bg-gray-50" : ""}`}
            />
        </div>
    );
}

function SalaryBreakdownPanel({
    mode,
    form,
    record,
    onFieldChange,
    gross,
    totalDeduction,
    net,
    pfPercent,
    onPfPercentChange,
    onApplyPfFromPercent,
    inputClass,
}: {
    mode: "edit" | "view";
    form?: SalaryFormState;
    record?: SalaryRecord;
    onFieldChange?: (field: keyof SalaryFormState, value: string) => void;
    gross: number;
    totalDeduction: number;
    net: number;
    pfPercent: string;
    onPfPercentChange?: (value: string) => void;
    onApplyPfFromPercent?: () => void;
    inputClass: string;
}) {
    const readOnly = mode === "view";

    const getValue = (key: keyof SalaryFormState): string => {
        if (mode === "edit" && form) return String(form[key] ?? "");
        if (record) {
            const map: Record<string, keyof SalaryRecord> = {
                basicSalary: "basicSalary",
                hra: "hra",
                conveyance: "conveyance",
                specialAllowance: "specialAllowance",
                performanceAllowance: "performanceAllowance",
                bonus: "bonus",
                otherAllowance: "otherAllowance",
                pf: "pf",
                esi: "esi",
                tds: "tds",
                advanceDeduction: "advanceDeduction",
                leaveDeduction: "leaveDeduction",
            };
            const recordKey = map[key];
            if (recordKey) return String(record[recordKey] ?? 0);
        }
        return "";
    };

    return (
        <div className="overflow-hidden rounded-[12px] border border-gray-200/80 bg-white shadow-xs">
            <div className="border-b border-gray-200/80 bg-[#F5F5F7]/80 px-4 py-2.5 text-center">
                <h3 className="text-sm sm:text-base font-semibold text-[#04163b]">Salary Details</h3>
            </div>

            <table className="w-full border-collapse text-xs sm:text-sm">
                <thead>
                    <tr className="border-b border-gray-200/80 bg-[#F5F5F7]/60">
                        <th className="w-[55%] border-r border-gray-200/80 px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Earnings
                        </th>
                        <th className="px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Amount
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {EARNING_FIELDS.map((row) => (
                        <tr key={row.key} className="border-b border-gray-200/70">
                            <td className="border-r border-gray-200/70 px-4 py-2 font-medium text-[#242424]">
                                {row.label}
                            </td>
                            <td className="px-3 py-1.5">
                                <SalaryAmountInput
                                    value={getValue(row.key)}
                                    onChange={
                                        readOnly || !onFieldChange
                                            ? undefined
                                            : (v) => onFieldChange(row.key, v)
                                    }
                                    disabled={readOnly}
                                    inputClass={inputClass}
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <table className="w-full border-collapse border-t border-gray-200/80 text-xs sm:text-sm">
                <thead>
                    <tr className="border-b border-gray-200/80 bg-[#F5F5F7]/60">
                        <th className="w-[55%] border-r border-gray-200/80 px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Deductions
                        </th>
                        <th className="px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Amount
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {DEDUCTION_FIELDS.map((row) => (
                        <tr key={row.key} className="border-b border-gray-200/70">
                            <td className="border-r border-gray-200/70 px-4 py-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-medium text-[#242424]">{row.label}</span>
                                    {row.key === "pf" && !readOnly && onPfPercentChange && onApplyPfFromPercent ? (
                                        <div className="flex shrink-0 items-center gap-1">
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                value={pfPercent}
                                                onChange={(e) => {
                                                    const next = sanitizePercentInput(e.target.value);
                                                    if (next !== null) onPfPercentChange(next);
                                                }}
                                                onBlur={onApplyPfFromPercent}
                                                onWheel={(e) => e.currentTarget.blur()}
                                                className="w-11 rounded-[6px] border border-gray-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-right tabular-nums text-[#242424] outline-none focus:border-[#0078D4] focus:ring-1 focus:ring-[#0078D4]/25"
                                                aria-label="PF percentage of basic salary"
                                            />
                                            <span className="text-[10px] font-medium text-[#616161]">%</span>
                                            <span className="text-[10px] text-[#616161]">of basic</span>
                                            <button
                                                type="button"
                                                onClick={onApplyPfFromPercent}
                                                className="text-[10px] font-semibold text-[#0078D4] hover:underline"
                                            >
                                                Calc
                                            </button>
                                        </div>
                                    ) : row.key === "pf" && readOnly && record ? (
                                        <span className="shrink-0 text-[10px] text-[#616161]">
                                            {derivePfPercent(record)}% of basic
                                        </span>
                                    ) : null}
                                </div>
                            </td>
                            <td className="px-3 py-1.5">
                                <SalaryAmountInput
                                    value={getValue(row.key)}
                                    onChange={
                                        readOnly || !onFieldChange
                                            ? undefined
                                            : (v) => onFieldChange(row.key, v)
                                    }
                                    disabled={readOnly}
                                    inputClass={inputClass}
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <table className="w-full border-collapse border-t border-gray-200/80 text-xs sm:text-sm">
                <thead>
                    <tr className="border-b border-gray-200/80 bg-[#0078D4]/8">
                        <th
                            colSpan={2}
                            className="px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-[#04163b]"
                        >
                            Final Calculation
                        </th>
                    </tr>
                    <tr className="border-b border-gray-200/80 bg-[#F5F5F7]/60">
                        <th className="w-[55%] border-r border-gray-200/80 px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Summary
                        </th>
                        <th className="px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Amount
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="border-b border-gray-200/70 bg-white">
                        <td className="border-r border-gray-200/70 px-4 py-2.5 font-semibold text-[#242424]">
                            Gross Salary
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-[#242424]">
                            {formatINR(gross)}
                        </td>
                    </tr>
                    <tr className="border-b border-gray-200/70 bg-white">
                        <td className="border-r border-gray-200/70 px-4 py-2.5 font-semibold text-[#242424]">
                            Total Deduction
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-rose-700">
                            {formatINR(totalDeduction)}
                        </td>
                    </tr>
                    <tr className="bg-[#0078D4]/8">
                        <td className="border-r border-gray-200/70 px-4 py-2.5 font-semibold text-[#04163b]">
                            Net Salary
                        </td>
                        <td className="px-4 py-2.5 text-right text-sm sm:text-base font-semibold tabular-nums text-[#0078D4]">
                            {formatINR(net)}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}

export default function Page() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const employeePhotoMap = useEmployeePhotoMap();
    const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [search, setSearch] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [viewDetail, setViewDetail] = useState<SalaryRecord | null>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm());
    const [formError, setFormError] = useState("");
    const [isLookingUpEmployee, setIsLookingUpEmployee] = useState(false);
    const [showEmployeeDetails, setShowEmployeeDetails] = useState(false);
    const [employeeLookupHint, setEmployeeLookupHint] = useState("");
    const lookupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const fetchSalaries = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const resp = await fetch("/api/admin/salaries", { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(
                    typeof data.message === "string" ? data.message : "Failed to load salaries",
                );
            }
            const rows: SalaryApiRow[] = Array.isArray(data) ? data : [];
            setSalaries(rows.map(apiToSalary));
        } catch (error) {
            console.error("Error loading salaries:", error);
            setLoadError(error instanceof Error ? error.message : "Failed to load salaries");
            setSalaries([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchSalaries();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchSalaries]);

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
            setEmployeeLookupHint("Could not load employee details.");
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
        if (!q) return salaries;
        return salaries.filter(
            (s) =>
                s.employeeId.toLowerCase().includes(q) ||
                s.employeeName.toLowerCase().includes(q) ||
                s.department.toLowerCase().includes(q) ||
                s.designation.toLowerCase().includes(q),
        );
    }, [salaries, search]);

    const stats = useMemo(() => {
        const active = salaries.filter((s) => s.active);
        const totalNet = active.reduce((sum, s) => sum + netSalary(s), 0);
        const avg = active.length > 0 ? Math.round(totalNet / active.length) : 0;
        return { total: salaries.length, active: active.length, totalNet, avg };
    }, [salaries]);

    const formGross = useMemo(() => grossFromForm(form), [form]);
    const formDeductions = useMemo(() => deductionsFromForm(form), [form]);
    const formNet = useMemo(() => formGross - formDeductions, [formGross, formDeductions]);

    const applyPfFromPercent = useCallback(() => {
        const basic = parseAmount(form.basicSalary);
        const pct = parseAmount(form.pfPercent);
        if (basic <= 0 || pct <= 0) return;
        setForm((f) => ({ ...f, pf: String(pfFromBasicAndPercent(basic, pct)) }));
    }, [form.basicSalary, form.pfPercent]);

    const updateFormField = (field: keyof SalaryFormState, value: string) => {
        setForm((f) => ({ ...f, [field]: value }));
        setFormError("");
    };

    const resetEmployeeLookup = () => {
        setShowEmployeeDetails(false);
        setEmployeeLookupHint("");
        setIsLookingUpEmployee(false);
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

    const openEdit = (row: SalaryRecord) => {
        setForm({
            employeeId: row.employeeId,
            employeeName: row.employeeName,
            department: row.department,
            designation: row.designation,
            employeeStatus: row.employeeStatus,
            basicSalary: String(row.basicSalary),
            hra: String(row.hra),
            conveyance: String(row.conveyance),
            specialAllowance: String(row.specialAllowance),
            performanceAllowance: String(row.performanceAllowance),
            bonus: String(row.bonus),
            otherAllowance: String(row.otherAllowance),
            pf: String(row.pf),
            pfPercent: String(derivePfPercent(row)),
            esi: String(row.esi),
            tds: String(row.tds),
            advanceDeduction: String(row.advanceDeduction),
            leaveDeduction: String(row.leaveDeduction),
            active: row.active,
            notes: row.notes,
        });
        setEditingId(row.id);
        setShowEmployeeDetails(true);
        setEmployeeLookupHint("Employee details loaded.");
        setFormError("");
        setModalOpen(true);
    };

    const openView = (row: SalaryRecord) => setViewDetail(row);

    const handleDelete = async (row: SalaryRecord) => {
        if (!window.confirm(`Remove salary setup for ${row.employeeName}?`)) return;
        try {
            const resp = await fetch(`/api/admin/salaries/${row.id}`, { method: "DELETE" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setSalaries((prev) => prev.filter((s) => s.id !== row.id));
        } catch (error) {
            console.error("Delete salary failed:", error);
            alert(error instanceof Error ? error.message : "Failed to delete salary");
        }
    };

    const toggleActive = async (row: SalaryRecord) => {
        const nextActive = !row.active;
        try {
            const resp = await fetch(`/api/admin/salaries/${row.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...recordToApiBody(row),
                    is_active: nextActive,
                }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Update failed");
            }
            const saved = apiToSalary(data as SalaryApiRow);
            setSalaries((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
        } catch (error) {
            console.error("Toggle salary active failed:", error);
            alert(error instanceof Error ? error.message : "Failed to update status");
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
        if ((Number(form.basicSalary) || 0) <= 0) {
            setFormError("Basic salary must be greater than zero.");
            return;
        }

        const isEdit = editingId !== null;
        const body = formToApiBody(form);

        try {
            setIsSubmitting(true);
            const resp = await fetch(isEdit ? `/api/admin/salaries/${editingId}` : "/api/admin/salaries", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Save failed");
            }
            const saved = apiToSalary(data as SalaryApiRow);
            if (isEdit) {
                setSalaries((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
            } else {
                setSalaries((prev) => [saved, ...prev]);
            }
            closeModal();
        } catch (error) {
            console.error("Save salary failed:", error);
            setFormError(error instanceof Error ? error.message : "Failed to save salary");
        } finally {
            setIsSubmitting(false);
        }
    };

    const inputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#242424] outline-none transition-colors focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 disabled:bg-[#F5F5F7] disabled:text-[#616161]";
    const labelClass = "mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]";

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
                            Salary Setup
                        </h1>
                        <p className="mt-0.5 text-xs text-white/75">
                            Configure employee earnings, statutory deductions, PF calculations, and monthly payouts.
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
                            Setup salary
                        </button>
                    )}
                </div>
            </div>

            {loadError && (
                <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
                    {loadError}
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    {
                        label: "Employees on payroll",
                        value: stats.total,
                        valueClass: "text-[#242424]",
                        iconWrap: "bg-[#0078D4]/10 text-[#0078D4]",
                        Icon: Users,
                    },
                    {
                        label: "Active setups",
                        value: stats.active,
                        valueClass: "text-[#0078D4]",
                        iconWrap: "bg-sky-50 text-[#0078D4]",
                        Icon: CheckCircle2,
                    },
                    {
                        label: "Total monthly payout",
                        value: formatINR(stats.totalNet),
                        valueClass: "text-[#04163b]",
                        iconWrap: "bg-indigo-50 text-[#04163b]",
                        Icon: Banknote,
                    },
                    {
                        label: "Average net salary",
                        value: formatINR(stats.avg),
                        valueClass: "text-emerald-700",
                        iconWrap: "bg-emerald-50 text-emerald-700",
                        Icon: TrendingUp,
                    },
                ].map((s) => {
                    const KpiIcon = s.Icon;
                    return (
                        <div
                            key={s.label}
                            className="flex items-center justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-xs sm:p-4"
                        >
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    {s.label}
                                </p>
                                <p className={`mt-1 truncate text-xl sm:text-2xl font-light tabular-nums ${s.valueClass}`}>
                                    {s.value}
                                </p>
                            </div>
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${s.iconWrap}`}>
                                <KpiIcon className="h-4.5 w-4.5" aria-hidden />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Salary Records Table */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div>
                        <p className="text-sm font-semibold text-[#242424]">Salary records</p>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading…" : `Showing ${filtered.length} record(s)`}
                        </p>
                    </div>
                    <div className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by employee ID, name, department…"
                            className={`${inputClass} pl-8`}
                        />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    {isLoading && (
                        <div className="flex items-center justify-center gap-2 px-6 py-12 text-xs sm:text-sm text-[#616161]">
                            <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" aria-hidden />
                            Loading salary records…
                        </div>
                    )}
                    {!isLoading && (
                    <table className="min-w-full divide-y divide-gray-200/80">
                        <thead className="bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                    Employee
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Dept. / Role
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Basic
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Gross
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Deductions
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Net (monthly)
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
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={8} className="px-6 py-10 text-center text-xs sm:text-sm text-[#616161]">
                                        No salary records found. Click Setup salary to add one.
                                    </td>
                                </tr>
                            )}
                            {filtered.map((row) => (
                                <tr
                                    key={row.id}
                                    className="bg-white transition-colors hover:bg-[#F5F5F7]/70"
                                >
                                    <td className="px-4 py-3 sm:px-5">
                                        <div className="flex items-center gap-2.5">
                                            <EmployeeAvatar
                                                name={row.employeeName}
                                                employeeId={row.employeeId}
                                                photoUrl={employeePhotoMap[row.employeeId]}
                                                size="sm"
                                            />
                                            <div className="min-w-0">
                                                <p className="text-xs sm:text-sm font-semibold text-[#242424]">{row.employeeId}</p>
                                                <p className="text-xs text-[#616161]">{row.employeeName}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs sm:text-sm text-[#616161]">
                                        <p className="font-medium text-[#04163b]">{row.department || "—"}</p>
                                        <p className="text-xs text-[#616161]">{row.designation || "—"}</p>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm font-medium tabular-nums text-[#242424]">
                                        {formatINR(row.basicSalary)}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm tabular-nums text-[#616161]">
                                        {formatINR(grossSalary(row))}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm font-medium tabular-nums text-rose-700">
                                        {formatINR(totalDeductions(row))}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-xs sm:text-sm font-semibold tabular-nums text-[#0078D4]">
                                        {formatINR(netSalary(row))}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                                                row.active
                                                    ? "bg-[#0078D4]/10 text-[#0078D4] ring-[#0078D4]/20"
                                                    : "bg-gray-100 text-[#616161] ring-gray-300/60"
                                            }`}
                                        >
                                            {row.active ? "Active" : "Inactive"}
                                        </span>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right sm:px-5">
                                        <div className="inline-flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => openView(row)}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#0078D4]/20 bg-[#0078D4]/5 text-[#0078D4] transition-colors hover:bg-[#0078D4] hover:text-white"
                                                title="View"
                                            >
                                                <Eye className="h-3.5 w-3.5" />
                                            </button>
                                            {(canWrite || isAdmin) && (
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(row)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200 bg-white text-[#616161] transition-colors hover:border-[#0078D4]/40 hover:bg-[#F5F5F7] hover:text-[#242424]"
                                                    title="Edit"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                            {(canWrite || isAdmin) && (
                                                <button
                                                    type="button"
                                                    onClick={() => toggleActive(row)}
                                                    className="inline-flex h-8 items-center justify-center rounded-[8px] border border-[#0078D4]/25 bg-[#0078D4]/8 px-2.5 text-xs font-semibold text-[#0078D4] transition-colors hover:bg-[#0078D4]/15"
                                                >
                                                    {row.active ? "Off" : "On"}
                                                </button>
                                            )}
                                            {(canDelete || isAdmin) && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(row)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-rose-200/80 bg-rose-50/70 text-rose-600 transition-colors hover:bg-rose-600 hover:text-white"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    )}
                </div>
            </div>

            {viewDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={closeViewModal}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(90vh,820px)] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative shrink-0 overflow-hidden bg-[#04163b] px-5 py-4 text-white sm:px-6">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                style={{
                                    background:
                                        "radial-gradient(600px circle at 90% 10%, rgba(0,120,212,0.34), transparent 55%)",
                                }}
                            />
                            <div className="relative z-10 flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Compensation Overview
                                    </p>
                                    <h3 className="text-lg font-light text-white">Salary details</h3>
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
                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                            <EmployeeDetailsBlock
                                employeeName={viewDetail.employeeName}
                                department={viewDetail.department}
                                designation={viewDetail.designation}
                                employeeStatus={viewDetail.employeeStatus}
                            />
                            <p className="text-xs text-[#616161]">
                                Employee ID:{" "}
                                <span className="font-semibold text-[#242424]">{viewDetail.employeeId}</span>
                            </p>
                            <SalaryBreakdownPanel
                                mode="view"
                                record={viewDetail}
                                gross={grossSalary(viewDetail)}
                                totalDeduction={totalDeductions(viewDetail)}
                                net={netSalary(viewDetail)}
                                pfPercent={String(derivePfPercent(viewDetail))}
                                inputClass={inputClass}
                            />
                            {viewDetail.notes && (
                                <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7] px-4 py-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Notes</p>
                                    <p className="mt-1 text-xs sm:text-sm text-[#242424]">{viewDetail.notes}</p>
                                </div>
                            )}
                        </div>
                        <div className="shrink-0 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5 text-right sm:px-6">
                            <button
                                type="button"
                                onClick={closeViewModal}
                                className="rounded-full bg-[#0078D4] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={closeModal} />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(92vh,900px)] w-full max-w-3xl flex-col overflow-hidden rounded-t-[16px] border border-gray-200/80 bg-white shadow-2xl sm:rounded-[16px]"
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
                            <div className="relative z-10 flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Salary Structure
                                    </p>
                                    <h2 className="text-lg font-light text-white">
                                        {editingId !== null ? "Edit salary setup" : "Setup employee salary"}
                                    </h2>
                                    <p className="text-xs text-white/75">
                                        Earnings and deductions
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                            <div className="space-y-4 p-5 sm:p-6">
                                {formError && (
                                    <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-rose-700">
                                        {formError}
                                    </p>
                                )}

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
                                            onBlur={() => {
                                                if (form.employeeId.trim()) {
                                                    void lookupEmployeeById(form.employeeId);
                                                }
                                            }}
                                            disabled={editingId !== null || isLookingUpEmployee}
                                            required
                                            placeholder="e.g. VIROS-001"
                                            className={inputClass}
                                        />
                                        {isLookingUpEmployee && (
                                            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#0078D4]" />
                                        )}
                                    </div>
                                    {employeeLookupHint && (
                                        <p
                                            className={`mt-1 text-xs ${employeeLookupHint.includes("loaded") ? "text-emerald-600" : "text-amber-600"}`}
                                        >
                                            {employeeLookupHint}
                                        </p>
                                    )}
                                </div>

                                {showEmployeeDetails && (
                                    <EmployeeDetailsBlock
                                        employeeName={form.employeeName}
                                        department={form.department}
                                        designation={form.designation}
                                        employeeStatus={form.employeeStatus}
                                    />
                                )}

                                <SalaryBreakdownPanel
                                    mode="edit"
                                    form={form}
                                    onFieldChange={updateFormField}
                                    gross={formGross}
                                    totalDeduction={formDeductions}
                                    net={formNet}
                                    pfPercent={form.pfPercent}
                                    onPfPercentChange={(value) => updateFormField("pfPercent", value)}
                                    onApplyPfFromPercent={applyPfFromPercent}
                                    inputClass={inputClass}
                                />

                                <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm font-medium text-[#242424]">
                                    <input
                                        type="checkbox"
                                        checked={form.active}
                                        onChange={(e) =>
                                            setForm((f) => ({ ...f, active: e.target.checked }))
                                        }
                                        className="h-4 w-4 rounded border-gray-300 text-[#0078D4]"
                                    />
                                    Active salary setup
                                </label>

                                <div>
                                    <label className={labelClass}>Notes</label>
                                    <textarea
                                        value={form.notes}
                                        onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                                        rows={2}
                                        className={`${inputClass} resize-none`}
                                        placeholder="Increment notes, loan recovery, etc."
                                    />
                                </div>
                            </div>

                            <div className="sticky bottom-0 flex justify-end gap-2.5 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5 sm:px-6">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-full border border-gray-300 bg-white px-5 py-2 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#F5F5F7] transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#106ebe] disabled:opacity-60 transition-colors"
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                    ) : (
                                        <Save className="h-4 w-4" />
                                    )}
                                    {isSubmitting ? "Saving…" : "Save salary"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

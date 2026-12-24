"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Building2,
    Check,
    Eye,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    Trash2,
    TrendingUp,
    Users,
    Wallet,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type DepartmentStatus = "Active" | "Growing" | "On Hold" | "Planned" | "Inactive";

type Department = {
    id: number;
    name: string;
    head: string;
    employees: number;
    status: DepartmentStatus;
    budgetAmount: number;
};

type DepartmentDetail = Department & { notes: string };

type DeptModalMode = "add" | "edit" | "view" | null;

type RowActionBusy = { id: number; kind: "view" | "edit" | "delete" } | null;

type DepartmentApiRow = {
    id: number;
    name: string;
    head: string;
    employees: number;
    status: DepartmentStatus;
    budget_amount: number;
};

function formatINR(amount: number) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatBudgetShort(total: number) {
    if (total >= 100_000) {
        const lakhs = total / 100_000;
        const rounded = Math.round(lakhs * 100) / 100;
        return `₹${rounded}L`;
    }
    return formatINR(total);
}

function mapApiRowToDepartment(row: DepartmentApiRow): Department {
    return {
        id: row.id,
        name: row.name,
        head: row.head,
        employees: Number(row.employees) || 0,
        status: row.status,
        budgetAmount: Number(row.budget_amount) || 0,
    };
}

function DepartmentStatusViewBadge({ status }: { status: DepartmentStatus }) {
    const isActive = status === "Active";
    const isGrowing = status === "Growing";
    const isOnHold = status === "On Hold";
    const isPlanned = status === "Planned";
    const tone = isActive
        ? "bg-green-50 text-green-800 ring-1 ring-green-600/15"
        : isGrowing
          ? "bg-blue-50 text-blue-800 ring-1 ring-blue-600/15"
          : isOnHold
            ? "bg-amber-50 text-amber-800 ring-1 ring-amber-600/15"
            : isPlanned
              ? "bg-purple-50 text-purple-800 ring-1 ring-purple-600/15"
              : "bg-gray-100 text-gray-700 ring-1 ring-gray-200";

    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
            {isActive ? <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {status}
        </span>
    );
}

export default function DepartmentPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [departments, setDepartments] = useState<Department[]>([]);
    const [deptModalMode, setDeptModalMode] = useState<DeptModalMode>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [viewDetail, setViewDetail] = useState<DepartmentDetail | null>(null);
    const [actionBusy, setActionBusy] = useState<RowActionBusy>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [formValues, setFormValues] = useState({
        name: "",
        head: "",
        employees: "",
        status: "Active" as DepartmentStatus,
        description: "",
    });

    const fetchDepartments = useCallback(async () => {
        try {
            setIsLoading(true);
            setLoadError("");
            const response = await fetch("/api/admin/departments", { cache: "no-store" });
            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                const msg = typeof data?.message === "string" ? data.message : "Failed to fetch department data";
                throw new Error(msg);
            }

            const rows: DepartmentApiRow[] = Array.isArray(data) ? data : [];
            setDepartments(rows.map(mapApiRowToDepartment));
        } catch (error) {
            console.error("Error loading departments:", error);
            const message = error instanceof Error ? error.message : "Failed to fetch department data";
            setLoadError(message);
            setDepartments([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchDepartments();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchDepartments]);

    const departmentStats = useMemo(() => {
        const total = departments.length;
        const totalMembers = departments.reduce((sum, d) => sum + d.employees, 0);
        const avg = total ? Math.round(totalMembers / total) : 0;
        const budgetTotal = departments.reduce((sum, d) => sum + d.budgetAmount, 0);
        return [
            {
                label: "Total Departments",
                value: String(total),
                tone: "text-[#242424]",
                iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
                Icon: Building2,
            },
            {
                label: "Total Team Members",
                value: String(totalMembers),
                tone: "text-[#0078D4]",
                iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
                Icon: Users,
            },
            {
                label: "Avg Team Size",
                value: String(avg),
                tone: "text-purple-700",
                iconBg: "bg-purple-500/10 text-purple-600",
                Icon: TrendingUp,
            },
            {
                label: "Monthly Budget",
                value: formatBudgetShort(budgetTotal),
                tone: "text-emerald-700",
                iconBg: "bg-emerald-500/10 text-emerald-600",
                Icon: Wallet,
            },
        ];
    }, [departments]);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormValues((prev) => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setFormValues({
            name: "",
            head: "",
            employees: "",
            status: "Active",
            description: "",
        });
        setEditingId(null);
    };

    const closeDeptModal = () => {
        setDeptModalMode(null);
        setViewDetail(null);
        resetForm();
    };

    const openAddModal = () => {
        resetForm();
        setDeptModalMode("add");
    };

    const loadDepartmentDetail = async (id: number, kind: "view" | "edit") => {
        try {
            setActionBusy({ id, kind });
            const response = await fetch(`/api/admin/departments/${id}`, { cache: "no-store" });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load");
            }
            const row = data as DepartmentApiRow & { notes?: string | null };
            const detail: DepartmentDetail = {
                ...mapApiRowToDepartment(row),
                notes: typeof row.notes === "string" ? row.notes : "",
            };
            if (kind === "view") {
                setViewDetail(detail);
                setDeptModalMode("view");
            } else {
                setFormValues({
                    name: detail.name,
                    head: detail.head,
                    employees: String(detail.employees),
                    status: detail.status,
                    description: detail.notes,
                });
                setEditingId(id);
                setDeptModalMode("edit");
            }
        } catch (error) {
            console.error("Error loading department:", error);
            alert(kind === "view" ? "Could not load department details." : "Could not load department for editing.");
        } finally {
            setActionBusy(null);
        }
    };

    const openViewDepartment = (d: Department) => {
        void loadDepartmentDetail(d.id, "view");
    };

    const openEditDepartment = (d: Department) => {
        void loadDepartmentDetail(d.id, "edit");
    };

    const handleDeleteDepartment = async (d: Department) => {
        const ok = window.confirm(`Delete department “${d.name}”? This cannot be undone.`);
        if (!ok) return;

        try {
            setActionBusy({ id: d.id, kind: "delete" });
            const response = await fetch(`/api/admin/departments/${d.id}`, { method: "DELETE" });
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setDepartments((prev) => prev.filter((x) => x.id !== d.id));
        } catch (error) {
            console.error("Error deleting department:", error);
            alert("Unable to delete this department. Please try again.");
        } finally {
            setActionBusy(null);
        }
    };

    const handleSaveDepartment = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const employees = Math.max(0, parseInt(formValues.employees, 10) || 0);
        const payload = {
            name: formValues.name.trim(),
            head: formValues.head.trim(),
            employees,
            status: formValues.status,
            notes: formValues.description.trim(),
        };

        try {
            setIsSubmitting(true);
            const isEdit = editingId !== null;
            const response = await fetch(
                isEdit ? `/api/admin/departments/${editingId}` : "/api/admin/departments",
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                },
            );

            if (!response.ok) {
                throw new Error("Failed to save department");
            }

            const saved: DepartmentApiRow = await response.json();
            const mapped = mapApiRowToDepartment(saved);
            if (isEdit) {
                setDepartments((prev) => prev.map((x) => (x.id === mapped.id ? mapped : x)));
            } else {
                setDepartments((prev) => [...prev, mapped]);
            }
            closeDeptModal();
        } catch (error) {
            console.error("Error saving department:", error);
            alert("Unable to save department right now. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStatusStyles = (status: DepartmentStatus) => {
        if (status === "Active") return "bg-green-50 text-green-700";
        if (status === "Growing") return "bg-blue-50 text-blue-700";
        if (status === "On Hold") return "bg-amber-50 text-amber-700";
        if (status === "Planned") return "bg-purple-50 text-purple-700";
        return "bg-gray-100 text-gray-700";
    };

    const inputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";
    const labelClass =
        "mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#616161]";

    return (
        <div className="relative space-y-3.5 sm:space-y-4">
            <section className="relative overflow-hidden rounded-[14px] border border-[#0078D4]/20 bg-[#04163b] px-4 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-2xl"
                    style={{
                        background:
                            "radial-gradient(circle, rgba(0,120,212,0.34) 0%, rgba(0,120,212,0) 72%)",
                    }}
                    aria-hidden
                />
                <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            <Building2 className="h-3 w-3" aria-hidden />
                            Organization
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Departments
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Manage company departments, assign department heads, and monitor team capacity.
                        </p>
                        {loadError && (
                            <p className="mt-1.5 rounded-[8px] border border-amber-300/30 bg-amber-500/15 px-2.5 py-1 text-xs text-amber-200">
                                {loadError}
                            </p>
                        )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchDepartments()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-60 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        {(canWrite || isAdmin) && (
                            <button
                                type="button"
                                onClick={openAddModal}
                                disabled={isLoading}
                                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:opacity-60 sm:text-sm"
                            >
                                <Plus className="h-4 w-4" aria-hidden />
                                Add Department
                            </button>
                        )}
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {departmentStats.map(({ label, value, tone, iconBg, Icon }) => (
                    <div
                        key={label}
                        className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4"
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                {label}
                            </p>
                            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] ${iconBg}`}>
                                <Icon className="h-4 w-4" aria-hidden />
                            </span>
                        </div>
                        <p className={`mt-2 text-2xl font-semibold tracking-tight ${tone}`}>{value}</p>
                    </div>
                ))}
            </div>

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-2 border-b border-gray-200/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-[#242424]">Department Directory</h2>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading departments…" : `Showing ${departments.length} department(s)`}
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="border-b border-gray-200/80 bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Department
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Department Head
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Employees
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Status
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {isLoading && (
                                <tr>
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={5}>
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                                            Loading departments...
                                        </span>
                                    </td>
                                </tr>
                            )}
                            {!isLoading && departments.length === 0 && (
                                <tr>
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={5}>
                                        {loadError || "No departments yet. Add a department to get started."}
                                    </td>
                                </tr>
                            )}
                            {!isLoading &&
                                departments.map((department) => (
                                    <tr key={department.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="px-4 py-3 text-sm font-semibold text-[#242424]">
                                            {department.name}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#616161]">{department.head}</td>
                                        <td className="px-4 py-3 text-sm font-medium text-[#242424]">
                                            {department.employees}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusStyles(department.status)}`}
                                            >
                                                {department.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openViewDepartment(department)}
                                                    disabled={actionBusy !== null || isSubmitting}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50"
                                                    title="View department"
                                                    aria-label="View department"
                                                >
                                                    {actionBusy?.id === department.id && actionBusy.kind === "view" ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                    ) : (
                                                        <Eye className="h-4 w-4" aria-hidden />
                                                    )}
                                                </button>
                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditDepartment(department)}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50"
                                                        title="Edit department"
                                                        aria-label="Edit department"
                                                    >
                                                        {actionBusy?.id === department.id && actionBusy.kind === "edit" ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                        ) : (
                                                            <Pencil className="h-4 w-4" aria-hidden />
                                                        )}
                                                    </button>
                                                )}
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDeleteDepartment(department)}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                        title="Delete department"
                                                        aria-label="Delete department"
                                                    >
                                                        {actionBusy?.id === department.id && actionBusy.kind === "delete" ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                        ) : (
                                                            <Trash2 className="h-4 w-4" aria-hidden />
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
            </div>

            {deptModalMode === "view" && viewDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={closeDeptModal} />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="dept-view-title"
                        className="relative flex max-h-[min(90vh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Department Overview
                                </p>
                                <h3 id="dept-view-title" className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    Department details
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeDeptModal}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" strokeWidth={2} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Department name
                                    </p>
                                    <p className="mt-1 break-words text-sm font-semibold text-[#242424]">
                                        {viewDetail.name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Status
                                    </p>
                                    <div className="mt-1">
                                        <DepartmentStatusViewBadge status={viewDetail.status} />
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Department head
                                    </p>
                                    <p className="mt-1 break-words text-sm font-semibold text-[#242424]">
                                        {viewDetail.head}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Team size
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[#242424]">{viewDetail.employees}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Budget
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[#242424]">
                                        {formatINR(viewDetail.budgetAmount)}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Notes
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-[#242424]">
                                        {viewDetail.notes.trim() || "—"}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex shrink-0 justify-end border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={closeDeptModal}
                                className="cursor-pointer rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {(deptModalMode === "add" || deptModalMode === "edit") && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isSubmitting) closeDeptModal();
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-dept-title"
                        className="relative flex max-h-[min(90vh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Department Setup
                                </p>
                                <h3 id="add-dept-title" className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    {deptModalMode === "edit" ? "Edit department" : "Add Department"}
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-300">
                                    {deptModalMode === "edit"
                                        ? "Update department details and save changes."
                                        : "Register a new department and department head."}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!isSubmitting) closeDeptModal();
                                }}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveDepartment} className="flex min-h-0 flex-1 flex-col">
                            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
                                <div>
                                    <label htmlFor="dept-name" className={labelClass}>
                                        Department name
                                    </label>
                                    <input
                                        id="dept-name"
                                        name="name"
                                        value={formValues.name}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClass}
                                        placeholder="e.g. Product Engineering"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="dept-head" className={labelClass}>
                                        Department head
                                    </label>
                                    <input
                                        id="dept-head"
                                        name="head"
                                        value={formValues.head}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClass}
                                        placeholder="Full name of the lead"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="dept-employees" className={labelClass}>
                                        Team size
                                    </label>
                                    <input
                                        id="dept-employees"
                                        name="employees"
                                        type="number"
                                        min={0}
                                        inputMode="numeric"
                                        value={formValues.employees}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClass}
                                        placeholder="0"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="dept-status" className={labelClass}>
                                        Status
                                    </label>
                                    <select
                                        id="dept-status"
                                        name="status"
                                        value={formValues.status}
                                        onChange={handleInputChange}
                                        className={inputClass}
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Growing">Growing</option>
                                        <option value="On Hold">On Hold</option>
                                        <option value="Planned">Planned</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="dept-description" className={labelClass}>
                                        Notes <span className="font-normal text-gray-400">(optional)</span>
                                    </label>
                                    <textarea
                                        id="dept-description"
                                        name="description"
                                        rows={3}
                                        value={formValues.description}
                                        onChange={handleInputChange}
                                        className={`${inputClass} resize-none`}
                                        placeholder="Mission, focus areas, or onboarding context…"
                                    />
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!isSubmitting) closeDeptModal();
                                    }}
                                    disabled={isSubmitting}
                                    className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                                >
                                    {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
                                    {isSubmitting
                                        ? "Saving..."
                                        : deptModalMode === "edit"
                                          ? "Save changes"
                                          : "Create department"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

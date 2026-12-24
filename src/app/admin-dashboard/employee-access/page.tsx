"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import EmployeeAvatar from "@/components/common/EmployeeAvatar";
import { useEmployeePhotoMap } from "@/hooks/useEmployeePhotoMap";
import {
    Check,
    CheckCircle2,
    Eye,
    KeyRound,
    Loader2,
    PauseCircle,
    Pencil,
    Plus,
    Search,
    Trash2,
    UserPlus,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type EmployeeAccessStatus = "Active" | "On Leave" | "Probation" | "Inactive" | "Resigned";
type PortalStatus = "Active" | "Disabled" | "Inactive";

type EmployeeAccess = {
    id: number;
    employeeId: string;
    fullName: string;
    role: string;
    department: string;
    email: string;
    employeeStatus: EmployeeAccessStatus | string;
    portalStatus: PortalStatus | string;
    createdAt: string;
};

type EmployeeAccessApiRow = Partial<{
    id: number;
    employee_id: string;
    full_name: string;
    designation: string | null;
    department: string | null;
    official_email: string | null;
    employee_status: string | null;
    portal_status: string | null;
    created_at: string | null;
}>;

type RowActionBusy = { id: number; kind: "view" | "edit" | "delete" } | null;
type AccessModalMode = "add" | "edit" | "view" | null;

type EmployeeLookupRow = {
    employee_id: string;
    full_name: string;
    department: string;
    designation: string;
    official_email: string;
    employee_status?: string;
};

function mapApiRowToEmployeeAccess(row: EmployeeAccessApiRow): EmployeeAccess {
    const id = typeof row.id === "number" ? row.id : 0;
    const employeeId = typeof row.employee_id === "string" ? row.employee_id : "";
    const fullName = typeof row.full_name === "string" ? row.full_name : "";
    const role = typeof row.designation === "string" ? row.designation : "";
    const department = typeof row.department === "string" ? row.department : "";
    const email = typeof row.official_email === "string" ? row.official_email : "";
    const employeeStatus = typeof row.employee_status === "string" ? row.employee_status : "Inactive";
    const portalStatus = typeof row.portal_status === "string" ? row.portal_status : "Inactive";
    const createdAt = typeof row.created_at === "string" ? row.created_at : new Date().toISOString();

    return {
        id,
        employeeId,
        fullName,
        role,
        department,
        email,
        employeeStatus,
        portalStatus,
        createdAt,
    };
}

function EmployeeStatusBadge({ status }: { status: EmployeeAccess["employeeStatus"] }) {
    const s = (status ?? "").toString().trim();
    const tone =
        s === "Active"
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
            : s === "On Leave"
              ? "bg-amber-50 text-amber-700 border-amber-200/70"
              : s === "Probation"
                ? "bg-sky-50 text-sky-700 border-sky-200/70"
                : s === "Inactive" || s === "Resigned"
                  ? "bg-gray-100 text-[#616161] border-gray-200"
                  : "bg-sky-50 text-sky-700 border-sky-200/70";

    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tone}`}>
            {s === "Active" ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {s || "—"}
        </span>
    );
}

function PortalStatusBadge({ status }: { status: EmployeeAccess["portalStatus"] }) {
    const s = (status ?? "").toString().trim();
    const tone =
        s === "Active"
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
            : s === "Disabled"
              ? "bg-amber-50 text-amber-700 border-amber-200/70"
              : "bg-gray-100 text-[#616161] border-gray-200";

    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tone}`}>
            {s === "Active" ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {s || "—"}
        </span>
    );
}

const INPUT_CLASS =
    "w-full px-3.5 py-2 rounded-[10px] border border-gray-300 bg-white text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 disabled:cursor-not-allowed disabled:bg-[#F5F5F7] read-only:bg-[#F5F5F7] read-only:cursor-default transition-all";

export default function EmployeeAccessPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const employeePhotoMap = useEmployeePhotoMap();
    const [accessRecords, setAccessRecords] = useState<EmployeeAccess[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [portalFilter, setPortalFilter] = useState("All");
    const [accessModalMode, setAccessModalMode] = useState<AccessModalMode>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [viewDetail, setViewDetail] = useState<EmployeeAccess | null>(null);
    const [actionBusy, setActionBusy] = useState<RowActionBusy>(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [isLookingUpEmployee, setIsLookingUpEmployee] = useState(false);
    const [employeeLookupHint, setEmployeeLookupHint] = useState("");
    const [showEmployeeDetails, setShowEmployeeDetails] = useState(false);
    const lookupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [formValues, setFormValues] = useState({
        employeeId: "",
        fullName: "",
        department: "",
        role: "",
        email: "",
        password: "",
        portalStatus: "Active" as PortalStatus | string,
    });

    const filteredRecords = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return accessRecords.filter((r) => {
            if (portalFilter !== "All" && r.portalStatus !== portalFilter) return false;
            if (!q) return true;
            return (
                r.fullName.toLowerCase().includes(q) ||
                r.employeeId.toLowerCase().includes(q) ||
                r.email.toLowerCase().includes(q) ||
                r.department.toLowerCase().includes(q) ||
                r.role.toLowerCase().includes(q)
            );
        });
    }, [accessRecords, searchQuery, portalFilter]);

    const accessStats = useMemo(() => {
        const total = accessRecords.length;
        const activeCount = accessRecords.filter((r) => r.portalStatus === "Active").length;
        const inactiveCount = accessRecords.filter((r) => r.portalStatus === "Inactive" || r.portalStatus === "Disabled").length;
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        const newThisMonth = accessRecords.filter((r) => {
            const d = new Date(r.createdAt);
            return !Number.isNaN(d.getTime()) && d >= startOfMonth;
        }).length;

        return [
            { label: "Total Access", value: String(total), icon: KeyRound, iconTone: "bg-[#0078D4]/10 text-[#0078D4]" },
            { label: "Active", value: String(activeCount), icon: CheckCircle2, iconTone: "bg-emerald-50 text-emerald-600" },
            { label: "Inactive / Disabled", value: String(inactiveCount), icon: PauseCircle, iconTone: "bg-gray-100 text-[#616161]" },
            { label: "New This Month", value: String(newThisMonth), icon: UserPlus, iconTone: "bg-[#0078D4]/10 text-[#0078D4]" },
        ];
    }, [accessRecords]);

    useEffect(() => {
        let active = true;

        const loadAll = async () => {
            try {
                const accessResp = await fetch("/api/admin/employee-access", { cache: "no-store" }).catch(() => null);

                if (!accessResp?.ok) {
                    const errBody = await accessResp?.json().catch(() => ({}));
                    const msg =
                        typeof errBody?.message === "string"
                            ? errBody.message
                            : "Failed to load employee access";
                    throw new Error(msg);
                }

                const rows: EmployeeAccessApiRow[] = await accessResp.json();
                const mapped = Array.isArray(rows) ? rows.map(mapApiRowToEmployeeAccess).filter((r) => r.id) : [];
                if (active) {
                    setAccessRecords(mapped);
                    setLoadError("");
                }
            } catch (error) {
                console.error("Error loading employee-access:", error);
                if (active) {
                    const message = error instanceof Error ? error.message : "Failed to load employee access";
                    setLoadError(message);
                    setAccessRecords([]);
                }
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        };

        void loadAll();
        return () => {
            active = false;
        };
    }, []);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setFormValues((prev) => ({ ...prev, [name]: value }));
        if (name === "employeeId" && !value.trim()) {
            setShowEmployeeDetails(false);
            setEmployeeLookupHint("");
        }
    };

    const resetForm = () => {
        if (lookupTimerRef.current) {
            clearTimeout(lookupTimerRef.current);
            lookupTimerRef.current = null;
        }
        setFormValues({
            employeeId: "",
            fullName: "",
            department: "",
            role: "",
            email: "",
            password: "",
            portalStatus: "Active",
        });
        setEditingId(null);
        setIsLookingUpEmployee(false);
        setEmployeeLookupHint("");
        setShowEmployeeDetails(false);
    };

    const lookupEmployeeById = useCallback(async (employeeId: string) => {
        const trimmed = employeeId.trim();
        if (!trimmed) {
            setShowEmployeeDetails(false);
            setEmployeeLookupHint("");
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
                    setFormValues((prev) => ({
                        ...prev,
                        fullName: "",
                        department: "",
                        role: "",
                        email: "",
                    }));
                    return;
                }
                const data = await resp.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Lookup failed");
            }

            const data: EmployeeLookupRow = await resp.json();
            setShowEmployeeDetails(true);
            setEmployeeLookupHint("Employee details loaded.");
            setFormValues((prev) => ({
                ...prev,
                fullName: data.full_name ?? "",
                department: data.department ?? "",
                role: data.designation ?? "",
                email: data.official_email ?? "",
            }));
        } catch (error) {
            console.error("Employee lookup failed:", error);
            setShowEmployeeDetails(false);
            setEmployeeLookupHint("Could not load employee details. Try again.");
        } finally {
            setIsLookingUpEmployee(false);
        }
    }, []);

    useEffect(() => {
        if (accessModalMode !== "add") return;

        const trimmed = formValues.employeeId.trim();
        if (!trimmed) return;

        if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
        lookupTimerRef.current = setTimeout(() => {
            void lookupEmployeeById(trimmed);
        }, 500);

        return () => {
            if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
        };
    }, [formValues.employeeId, accessModalMode, lookupEmployeeById]);

    const closeAccessModal = () => {
        setAccessModalMode(null);
        setViewDetail(null);
        resetForm();
    };

    const openAddModal = () => {
        resetForm();
        setAccessModalMode("add");
    };

    const openViewOrEdit = async (record: EmployeeAccess, kind: "view" | "edit") => {
        setActionBusy({ id: record.id, kind: kind === "view" ? "view" : "edit" });

        try {
            let detail: EmployeeAccess = { ...record };

            const resp = await fetch(`/api/admin/employee-access/${record.id}`, { cache: "no-store" }).catch(
                () => null,
            );
            if (resp?.ok) {
                const data: EmployeeAccessApiRow = await resp.json();
                detail = mapApiRowToEmployeeAccess(data);
            }

            if (kind === "view") {
                setViewDetail(detail);
                setAccessModalMode("view");
            } else {
                setFormValues({
                    employeeId: detail.employeeId,
                    fullName: detail.fullName,
                    department: detail.department,
                    role: detail.role,
                    email: detail.email,
                    password: "",
                    portalStatus: detail.portalStatus,
                });
                setShowEmployeeDetails(true);
                setEmployeeLookupHint("");
                setEditingId(detail.id);
                setAccessModalMode("edit");
            }
        } catch (error) {
            console.error("Error loading employee-access detail:", error);
            alert(kind === "view" ? "Could not load access details." : "Could not load access for editing.");
        } finally {
            setActionBusy(null);
        }
    };

    const handleDelete = async (record: EmployeeAccess) => {
        const ok = window.confirm(`Delete access for "${record.fullName}"? This cannot be undone.`);
        if (!ok) return;

        try {
            setActionBusy({ id: record.id, kind: "delete" });
            const resp = await fetch(`/api/admin/employee-access/${record.id}`, { method: "DELETE" });
            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setAccessRecords((prev) => prev.filter((x) => x.id !== record.id));
        } catch (error) {
            console.error("Error deleting employee-access:", error);
            alert("Unable to delete this access record. Please try again.");
        } finally {
            setActionBusy(null);
        }
    };

    const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const isEdit = editingId !== null;
        if (!isEdit && !formValues.password.trim()) {
            alert("Password is required.");
            return;
        }

        if (!isEdit && !showEmployeeDetails) {
            alert("Please enter a valid Employee ID and wait for employee details to load.");
            return;
        }

        const payload: Record<string, string> = {
            employee_id: formValues.employeeId.trim(),
            official_email: formValues.email.trim(),
            portal_status: formValues.portalStatus,
        };

        if (formValues.password.trim()) {
            payload.password = formValues.password;
        }

        try {
            setIsSubmitting(true);

            const resp = await fetch(
                isEdit ? `/api/admin/employee-access/${editingId}` : "/api/admin/employee-access",
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                },
            );

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Failed to save employee access");
            }

            const saved: EmployeeAccessApiRow = await resp.json();
            const mapped = mapApiRowToEmployeeAccess(saved);

            if (isEdit) {
                setAccessRecords((prev) => prev.map((x) => (x.id === mapped.id ? mapped : x)));
            } else {
                setAccessRecords((prev) => [mapped, ...prev]);
            }

            closeAccessModal();
        } catch (error) {
            console.error("Error saving employee-access:", error);
            alert(error instanceof Error ? error.message : "Unable to save employee access right now. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-3.5 sm:space-y-4 relative">
            {/* Compact Hero Header Banner */}
            <section className="relative overflow-hidden rounded-[14px] bg-[#04163b] text-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium mb-1.5">
                            HRMS
                        </span>
                        <h2 className="text-lg sm:text-xl font-light text-white tracking-tight">
                            Employee Portal Access
                        </h2>
                        <p className="text-xs text-white/75 mt-0.5">
                            Provision login credentials and manage portal access status for registered employees.
                        </p>
                    </div>

                    {(canWrite || isAdmin) && (
                        <button
                            type="button"
                            onClick={openAddModal}
                            disabled={isLoading}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all shadow-xs disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shrink-0"
                        >
                            <Plus className="w-4 h-4" aria-hidden />
                            <span>Add Access</span>
                        </button>
                    )}
                </div>
            </section>

            {loadError ? (
                <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                    {loadError}
                </div>
            ) : null}

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {accessStats.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={item.label}
                            className="bg-white rounded-[12px] border border-gray-200/80 shadow-xs p-3.5 sm:p-4 flex items-start justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    {item.label}
                                </p>
                                <p className="text-2xl sm:text-[26px] font-light text-[#1a1a1a] tracking-tight mt-1">
                                    {isLoading ? (
                                        <span className="inline-block w-8 h-7 bg-[#F5F5F7] animate-pulse rounded-[6px]" />
                                    ) : (
                                        item.value
                                    )}
                                </p>
                            </div>
                            <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${item.iconTone}`}>
                                <Icon className="w-4 h-4" aria-hidden />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Directory Table Card */}
            <div className="bg-white rounded-[14px] border border-gray-200/80 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                        <h3 className="text-base font-normal text-[#1a1a1a] tracking-tight">
                            Employee Access Directory
                        </h3>
                        <p className="text-[11px] text-[#616161]">
                            Showing {filteredRecords.length} of {accessRecords.length} records
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 sm:flex-initial min-w-[200px]">
                            <Search className="w-3.5 h-3.5 text-[#616161] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search employee, ID, email..."
                                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-gray-200 bg-[#F5F5F7]/70 text-xs text-[#1a1a1a] placeholder:text-[#616161] outline-none focus:bg-white focus:border-[#0078D4] transition-all"
                            />
                        </div>

                        <div className="inline-flex items-center rounded-full border border-gray-200 bg-[#F5F5F7]/70 p-0.5">
                            {(["All", "Active", "Disabled", "Inactive"] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setPortalFilter(tab)}
                                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                                        portalFilter === tab
                                            ? "bg-[#0078D4] text-white shadow-xs"
                                            : "text-[#616161] hover:text-[#1a1a1a]"
                                    }`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-[#F5F5F7]/80 border-b border-gray-200/70">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Employee
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Department
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Role
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Employee Status
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Portal Status
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {isLoading && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161]" colSpan={6}>
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                                            Loading employee access…
                                        </span>
                                    </td>
                                </tr>
                            )}

                            {!isLoading && filteredRecords.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={6}>
                                        {accessRecords.length === 0
                                            ? loadError || "No employee access records yet. Add access to get started."
                                            : "No access records match the current search or filter."}
                                    </td>
                                </tr>
                            )}

                            {!isLoading &&
                                filteredRecords.map((record) => (
                                    <tr key={record.id} className="hover:bg-[#F5F5F7]/60 transition-colors">
                                        <td className="px-4 py-2.5 text-sm">
                                            <div className="flex items-center gap-2.5 min-w-[180px]">
                                                <EmployeeAvatar
                                                    name={record.fullName}
                                                    employeeId={record.employeeId}
                                                    photoUrl={employeePhotoMap[record.employeeId]}
                                                    size="sm"
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-[#1a1a1a] break-words">{record.fullName}</p>
                                                    <p className="text-[11px] font-mono text-[#616161] break-words">{record.employeeId}</p>
                                                    <p className="text-[11px] text-[#616161] break-words">{record.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626]">{record.department || "—"}</td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626]">{record.role || "—"}</td>
                                        <td className="px-4 py-2.5">
                                            <EmployeeStatusBadge status={record.employeeStatus} />
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <PortalStatusBadge status={record.portalStatus} />
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => void openViewOrEdit(record, "view")}
                                                    disabled={actionBusy !== null || isSubmitting}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#616161] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                    title="View access"
                                                    aria-label="View access"
                                                >
                                                    {actionBusy?.id === record.id && actionBusy.kind === "view" ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                    ) : (
                                                        <Eye className="h-4 w-4" aria-hidden />
                                                    )}
                                                </button>

                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void openViewOrEdit(record, "edit")}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#262626] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Edit access"
                                                        aria-label="Edit access"
                                                    >
                                                        {actionBusy?.id === record.id && actionBusy.kind === "edit" ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                        ) : (
                                                            <Pencil className="h-4 w-4" aria-hidden />
                                                        )}
                                                    </button>
                                                )}

                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDelete(record)}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-red-200 bg-red-50/80 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Delete access"
                                                        aria-label="Delete access"
                                                    >
                                                        {actionBusy?.id === record.id && actionBusy.kind === "delete" ? (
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

            {/* View Access Modal */}
            {accessModalMode === "view" && viewDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={closeAccessModal}
                    />

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="employee-access-view-title"
                        className="relative flex max-h-[min(90vh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#04163b] text-white flex shrink-0 items-center justify-between gap-4 px-5 py-4">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                            <div className="relative z-10">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    Portal Record
                                </span>
                                <h3 id="employee-access-view-title" className="text-lg font-light tracking-tight text-white">
                                    Employee Access Details
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeAccessModal}
                                className="relative z-10 shrink-0 rounded-[8px] p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" strokeWidth={2} />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Employee ID</p>
                                    <p className="mt-1 text-sm font-mono font-semibold text-[#1a1a1a] break-words">
                                        {viewDetail.employeeId}
                                    </p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Email</p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">{viewDetail.email}</p>
                                </div>
                                <div className="sm:col-span-2 rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Employee</p>
                                    <p className="mt-1 text-sm font-semibold text-[#1a1a1a] break-words">{viewDetail.fullName}</p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Department</p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">{viewDetail.department || "—"}</p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Role</p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">{viewDetail.role || "—"}</p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Employee status</p>
                                    <div className="mt-1.5">
                                        <EmployeeStatusBadge status={viewDetail.employeeStatus} />
                                    </div>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Portal status</p>
                                    <div className="mt-1.5">
                                        <PortalStatusBadge status={viewDetail.portalStatus} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 justify-end gap-2.5 border-t border-gray-100 px-5 py-3.5">
                            {(canWrite || isAdmin) && (
                                <button
                                    type="button"
                                    onClick={() => void openViewOrEdit(viewDetail, "edit")}
                                    className="rounded-full border border-gray-200 px-4 py-2 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                                >
                                    Edit
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={closeAccessModal}
                                className="rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add / Edit Access Modal */}
            {(accessModalMode === "add" || accessModalMode === "edit") && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isSubmitting) closeAccessModal();
                        }}
                    />

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="employee-access-form-title"
                        className="relative w-full max-w-lg bg-white rounded-[16px] shadow-2xl border border-gray-200/80 overflow-hidden max-h-[min(90vh,720px)] flex flex-col"
                    >
                        <div className="relative overflow-hidden px-5 py-4 border-b border-white/10 bg-[#04163b] text-white flex items-start justify-between gap-4 shrink-0">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                            <div className="relative z-10 min-w-0">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    HRMS Access
                                </span>
                                <h3 id="employee-access-form-title" className="text-lg font-light text-white tracking-tight">
                                    {accessModalMode === "edit" ? "Edit Access" : "Add Employee Access"}
                                </h3>
                                <p className="text-xs text-white/70 mt-0.5">
                                    {accessModalMode === "edit"
                                        ? "Update employee details and credentials."
                                        : "Register an employee with login credentials and portal status."}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    if (!isSubmitting) closeAccessModal();
                                }}
                                className="relative z-10 shrink-0 text-white/75 hover:text-white rounded-[8px] p-1.5 hover:bg-white/10 transition-colors cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-5 overflow-y-auto flex-1 flex flex-col gap-3.5">
                            <div>
                                <label htmlFor="ea-employee-id" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Employee ID
                                </label>
                                <div className="relative">
                                    <input
                                        id="ea-employee-id"
                                        name="employeeId"
                                        value={formValues.employeeId}
                                        onChange={handleInputChange}
                                        onBlur={() => {
                                            if (accessModalMode === "add" && formValues.employeeId.trim()) {
                                                void lookupEmployeeById(formValues.employeeId);
                                            }
                                        }}
                                        required
                                        disabled={accessModalMode === "edit" || isLookingUpEmployee}
                                        className={`${INPUT_CLASS} pr-10`}
                                        placeholder="e.g. EMP-014"
                                    />
                                    {isLookingUpEmployee && (
                                        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#0078D4]" aria-hidden />
                                    )}
                                </div>
                                {accessModalMode === "add" && employeeLookupHint && (
                                    <p
                                        className={`mt-1 text-xs font-medium ${
                                            employeeLookupHint.includes("loaded")
                                                ? "text-emerald-600"
                                                : "text-amber-600"
                                        }`}
                                    >
                                        {employeeLookupHint}
                                    </p>
                                )}
                            </div>

                            {(accessModalMode === "edit" || showEmployeeDetails) && (
                                <>
                                    <div>
                                        <label htmlFor="ea-full-name" className="block text-xs font-semibold text-[#262626] mb-1">
                                            Full name
                                        </label>
                                        <input
                                            id="ea-full-name"
                                            name="fullName"
                                            value={formValues.fullName}
                                            onChange={handleInputChange}
                                            required
                                            readOnly
                                            className={INPUT_CLASS}
                                            placeholder="e.g. Priya Patel"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        <div>
                                            <label htmlFor="ea-department" className="block text-xs font-semibold text-[#262626] mb-1">
                                                Department
                                            </label>
                                            <input
                                                id="ea-department"
                                                name="department"
                                                value={formValues.department}
                                                onChange={handleInputChange}
                                                required
                                                readOnly
                                                className={INPUT_CLASS}
                                                placeholder="Department"
                                            />
                                        </div>

                                        <div>
                                            <label htmlFor="ea-role" className="block text-xs font-semibold text-[#262626] mb-1">
                                                Role
                                            </label>
                                            <input
                                                id="ea-role"
                                                name="role"
                                                value={formValues.role}
                                                onChange={handleInputChange}
                                                required
                                                readOnly
                                                className={INPUT_CLASS}
                                                placeholder="Role"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="ea-email" className="block text-xs font-semibold text-[#262626] mb-1">
                                            Official email
                                        </label>
                                        <input
                                            id="ea-email"
                                            name="email"
                                            type="email"
                                            value={formValues.email}
                                            onChange={handleInputChange}
                                            required
                                            readOnly={accessModalMode === "add"}
                                            className={INPUT_CLASS}
                                            placeholder="e.g. employee@viros.com"
                                        />
                                    </div>
                                </>
                            )}

                            <div>
                                <label htmlFor="ea-password" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Password
                                    {accessModalMode === "edit" && (
                                        <span className="ml-1 font-normal text-[#616161]">(leave blank to keep current)</span>
                                    )}
                                </label>
                                <input
                                    id="ea-password"
                                    name="password"
                                    type="password"
                                    value={formValues.password}
                                    onChange={handleInputChange}
                                    required={accessModalMode === "add"}
                                    autoComplete={accessModalMode === "add" ? "new-password" : "off"}
                                    className={INPUT_CLASS}
                                    placeholder={accessModalMode === "edit" ? "Enter new password to change" : "Create a secure password"}
                                />
                            </div>

                            <div>
                                <label htmlFor="ea-portal-status" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Portal status
                                </label>
                                <select
                                    id="ea-portal-status"
                                    name="portalStatus"
                                    value={formValues.portalStatus}
                                    onChange={handleInputChange}
                                    className={INPUT_CLASS}
                                >
                                    <option value="Active">Active</option>
                                    <option value="Disabled">Disabled</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </div>

                            <div className="pt-3.5 flex items-center justify-end gap-2.5 border-t border-gray-100 -mx-5 px-5 mt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!isSubmitting) closeAccessModal();
                                    }}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 rounded-full border border-gray-200 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] transition-colors shadow-xs disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            <span>Saving...</span>
                                        </>
                                    ) : accessModalMode === "edit" ? (
                                        "Save changes"
                                    ) : (
                                        "Create access"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

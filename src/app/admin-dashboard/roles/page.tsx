"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Check,
    CheckCircle2,
    Clock,
    Eye,
    KeyRound,
    Loader2,
    PauseCircle,
    Pencil,
    Plus,
    RefreshCw,
    Trash2,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type RoleStatus = "Active" | "Growing" | "On Hold" | "Planned" | "Inactive";

type Role = {
    id: number;
    department: string;
    name: string;
    status: RoleStatus;
};

type RoleDetail = Role & { notes: string };

type RoleModalMode = "add" | "edit" | "view" | null;

type RowActionBusy = { id: number; kind: "view" | "edit" | "delete" } | null;

type RoleApiRow = {
    id: number;
    department: string;
    name: string;
    status: RoleStatus;
};

type DepartmentOption = {
    id: number;
    name: string;
};

type DepartmentApiRow = {
    id: number;
    name: string;
};

const initialRoles: Role[] = [
    { id: 1, department: "Sales", name: "Sales Manager", status: "Active" },
    { id: 2, department: "HR", name: "HR Executive", status: "Active" },
    { id: 3, department: "IT", name: "Tech Lead", status: "Growing" },
];

function mapApiRowToRole(row: RoleApiRow): Role {
    return {
        id: row.id,
        department: row.department || "General",
        name: row.name,
        status: row.status,
    };
}

function RoleStatusViewBadge({ status }: { status: RoleStatus }) {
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

export default function AdminRolesPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [roles, setRoles] = useState<Role[]>(initialRoles);
    const [departments, setDepartments] = useState<DepartmentOption[]>([]);
    const [roleModalMode, setRoleModalMode] = useState<RoleModalMode>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [viewDetail, setViewDetail] = useState<RoleDetail | null>(null);
    const [actionBusy, setActionBusy] = useState<RowActionBusy>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isDepartmentsLoading, setIsDepartmentsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [formValues, setFormValues] = useState({
        department: "",
        name: "",
        status: "Active" as RoleStatus,
        description: "",
    });

    const fetchRolesAndDepartments = useCallback(async () => {
        try {
            setIsLoading(true);
            setIsDepartmentsLoading(true);
            setLoadError("");
            const [rolesResponse, departmentsResponse] = await Promise.all([
                fetch("/api/admin/roles", { cache: "no-store" }),
                fetch("/api/admin/departments", { cache: "no-store" }),
            ]);

            if (!rolesResponse.ok) {
                throw new Error("Failed to fetch roles");
            }

            const rows: RoleApiRow[] = await rolesResponse.json();
            setRoles(rows.map(mapApiRowToRole));

            if (departmentsResponse.ok) {
                const departmentRows: DepartmentApiRow[] = await departmentsResponse.json();
                const options = departmentRows.map((department) => ({
                    id: department.id,
                    name: department.name,
                }));
                setDepartments(options);
            } else {
                const fallbackNames = Array.from(new Set(rows.map((role) => role.department).filter(Boolean)));
                setDepartments(
                    fallbackNames.map((name, index) => ({
                        id: index + 1,
                        name,
                    })),
                );
            }
        } catch (error) {
            console.error("Error loading roles:", error);
            setLoadError("Unable to load roles from database. Showing sample data.");
            setRoles(initialRoles);
            const fallbackNames = Array.from(new Set(initialRoles.map((role) => role.department)));
            setDepartments(
                fallbackNames.map((name, index) => ({
                    id: index + 1,
                    name,
                })),
            );
        } finally {
            setIsLoading(false);
            setIsDepartmentsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchRolesAndDepartments();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchRolesAndDepartments]);

    const roleStats = useMemo(() => {
        const total = roles.length;
        const activeCount = roles.filter((role) => role.status === "Active").length;
        const holdCount = roles.filter((role) => role.status === "On Hold").length;
        const plannedCount = roles.filter((role) => role.status === "Planned").length;

        return [
            {
                label: "Total Roles",
                value: String(total),
                tone: "text-[#242424]",
                iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
                Icon: KeyRound,
            },
            {
                label: "Active Roles",
                value: String(activeCount),
                tone: "text-emerald-700",
                iconBg: "bg-emerald-500/10 text-emerald-600",
                Icon: CheckCircle2,
            },
            {
                label: "On Hold Roles",
                value: String(holdCount),
                tone: "text-amber-700",
                iconBg: "bg-amber-500/10 text-amber-600",
                Icon: PauseCircle,
            },
            {
                label: "Planned Roles",
                value: String(plannedCount),
                tone: "text-purple-700",
                iconBg: "bg-purple-500/10 text-purple-600",
                Icon: Clock,
            },
        ];
    }, [roles]);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setFormValues((prev) => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setFormValues({
            department: "",
            name: "",
            status: "Active",
            description: "",
        });
        setEditingId(null);
    };

    const closeRoleModal = () => {
        setRoleModalMode(null);
        setViewDetail(null);
        resetForm();
    };

    const openAddModal = () => {
        resetForm();
        setRoleModalMode("add");
    };

    const loadRoleDetail = async (id: number, kind: "view" | "edit") => {
        try {
            setActionBusy({ id, kind });
            const response = await fetch(`/api/admin/roles/${id}`, { cache: "no-store" });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load");
            }
            const row = data as RoleApiRow & { notes?: string | null };
            const detail: RoleDetail = {
                ...mapApiRowToRole(row),
                notes: typeof row.notes === "string" ? row.notes : "",
            };
            if (kind === "view") {
                setViewDetail(detail);
                setRoleModalMode("view");
            } else {
                setFormValues({
                    department: detail.department,
                    name: detail.name,
                    status: detail.status,
                    description: detail.notes,
                });
                setEditingId(id);
                setRoleModalMode("edit");
            }
        } catch (error) {
            console.error("Error loading role:", error);
            alert(kind === "view" ? "Could not load role details." : "Could not load role for editing.");
        } finally {
            setActionBusy(null);
        }
    };

    const openViewRole = (r: Role) => {
        void loadRoleDetail(r.id, "view");
    };

    const openEditRole = (r: Role) => {
        void loadRoleDetail(r.id, "edit");
    };

    const handleDeleteRole = async (r: Role) => {
        const ok = window.confirm(`Delete role "${r.name}" (${r.department})? This cannot be undone.`);
        if (!ok) return;

        try {
            setActionBusy({ id: r.id, kind: "delete" });
            const response = await fetch(`/api/admin/roles/${r.id}`, { method: "DELETE" });
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setRoles((prev) => prev.filter((x) => x.id !== r.id));
        } catch (error) {
            console.error("Error deleting role:", error);
            alert("Unable to delete this role. Please try again.");
        } finally {
            setActionBusy(null);
        }
    };

    const handleSaveRole = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const payload = {
            department: formValues.department.trim(),
            name: formValues.name.trim(),
            status: formValues.status,
            notes: formValues.description.trim(),
        };

        try {
            setIsSubmitting(true);
            const isEdit = editingId !== null;
            const response = await fetch(isEdit ? `/api/admin/roles/${editingId}` : "/api/admin/roles", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                throw new Error("Failed to save role");
            }

            const saved: RoleApiRow = await response.json();
            const mapped = mapApiRowToRole(saved);
            if (isEdit) {
                setRoles((prev) => prev.map((x) => (x.id === mapped.id ? mapped : x)));
            } else {
                setRoles((prev) => [...prev, mapped]);
            }
            closeRoleModal();
        } catch (error) {
            console.error("Error saving role:", error);
            alert("Unable to save role right now. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStatusStyles = (status: RoleStatus) => {
        if (status === "Active") return "bg-green-50 text-green-700";
        if (status === "Growing") return "bg-blue-50 text-blue-700";
        if (status === "On Hold") return "bg-amber-50 text-amber-700";
        if (status === "Planned") return "bg-purple-50 text-purple-700";
        return "bg-gray-100 text-gray-700";
    };

    const inputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 disabled:bg-[#F5F5F7] disabled:text-[#616161]";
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
                            <KeyRound className="h-3 w-3" aria-hidden />
                            Organization
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Roles & Positions
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Define roles within departments, track active positions, and manage hiring status.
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
                            onClick={() => void fetchRolesAndDepartments()}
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
                                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                            >
                                <Plus className="h-4 w-4" aria-hidden />
                                Add Role
                            </button>
                        )}
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {roleStats.map(({ label, value, tone, iconBg, Icon }) => (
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
                <div className="border-b border-gray-200/80 px-4 py-3.5">
                    <p className="text-sm font-semibold text-[#242424]">Role roster</p>
                    <p className="mt-0.5 text-xs text-[#616161]">
                        {isLoading ? "Loading…" : `Showing ${roles.length} role(s).`}
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200/80">
                        <thead className="bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Department
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Role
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
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={4}>
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                                            Loading roles…
                                        </span>
                                    </td>
                                </tr>
                            )}
                            {!isLoading && roles.length === 0 && (
                                <tr>
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={4}>
                                        No roles yet. Add one with the button above.
                                    </td>
                                </tr>
                            )}
                            {!isLoading &&
                                roles.map((role) => (
                                    <tr key={role.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="px-4 py-3 text-sm text-[#616161]">{role.department}</td>
                                        <td className="px-4 py-3 text-sm font-semibold text-[#242424]">{role.name}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusStyles(role.status)}`}
                                            >
                                                {role.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openViewRole(role)}
                                                    disabled={actionBusy !== null || isSubmitting}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50"
                                                    title="View role"
                                                    aria-label="View role"
                                                >
                                                    {actionBusy?.id === role.id && actionBusy.kind === "view" ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                    ) : (
                                                        <Eye className="h-4 w-4" aria-hidden />
                                                    )}
                                                </button>
                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditRole(role)}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50"
                                                        title="Edit role"
                                                        aria-label="Edit role"
                                                    >
                                                        {actionBusy?.id === role.id && actionBusy.kind === "edit" ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                        ) : (
                                                            <Pencil className="h-4 w-4" aria-hidden />
                                                        )}
                                                    </button>
                                                )}
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDeleteRole(role)}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                        title="Delete role"
                                                        aria-label="Delete role"
                                                    >
                                                        {actionBusy?.id === role.id && actionBusy.kind === "delete" ? (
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

            {roleModalMode === "view" && viewDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={closeRoleModal} />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="role-view-title"
                        className="relative flex max-h-[min(90vh,560px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Role Overview
                                </p>
                                <h3 id="role-view-title" className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    Role details
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeRoleModal}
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
                                        Department
                                    </p>
                                    <p className="mt-1 break-words text-sm font-semibold text-[#242424]">
                                        {viewDetail.department}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Status
                                    </p>
                                    <div className="mt-1">
                                        <RoleStatusViewBadge status={viewDetail.status} />
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Role name
                                    </p>
                                    <p className="mt-1 break-words text-sm font-semibold text-[#242424]">
                                        {viewDetail.name}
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
                                onClick={closeRoleModal}
                                className="cursor-pointer rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {(roleModalMode === "add" || roleModalMode === "edit") && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isSubmitting) closeRoleModal();
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-role-title"
                        className="relative flex max-h-[min(90vh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Role Setup
                                </p>
                                <h3 id="add-role-title" className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    {roleModalMode === "edit" ? "Edit role" : "Add Role"}
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-300">
                                    {roleModalMode === "edit"
                                        ? "Update role details and save changes."
                                        : "First select department, then enter role name and status."}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!isSubmitting) closeRoleModal();
                                }}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveRole} className="flex min-h-0 flex-1 flex-col">
                            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
                                <div>
                                    <label htmlFor="role-department" className={labelClass}>
                                        Department
                                    </label>
                                    <select
                                        id="role-department"
                                        name="department"
                                        value={formValues.department}
                                        onChange={handleInputChange}
                                        required
                                        disabled={isDepartmentsLoading || isSubmitting}
                                        className={inputClass}
                                    >
                                        <option value="">
                                            {isDepartmentsLoading ? "Loading departments..." : "Select department"}
                                        </option>
                                        {departments.map((department) => (
                                            <option key={department.id} value={department.name}>
                                                {department.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="role-name" className={labelClass}>
                                        Role name
                                    </label>
                                    <input
                                        id="role-name"
                                        name="name"
                                        value={formValues.name}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClass}
                                        placeholder="e.g. Account Manager"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="role-status" className={labelClass}>
                                        Status
                                    </label>
                                    <select
                                        id="role-status"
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
                                    <label htmlFor="role-description" className={labelClass}>
                                        Notes <span className="font-normal text-gray-400">(optional)</span>
                                    </label>
                                    <textarea
                                        id="role-description"
                                        name="description"
                                        rows={3}
                                        value={formValues.description}
                                        onChange={handleInputChange}
                                        className={`${inputClass} resize-none`}
                                        placeholder="Role scope, permissions, and special instructions…"
                                    />
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!isSubmitting) closeRoleModal();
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
                                        : roleModalMode === "edit"
                                          ? "Save changes"
                                          : "Create role"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

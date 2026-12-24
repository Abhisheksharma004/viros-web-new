"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Eye,
    Loader2,
    RefreshCw,
    RotateCcw,
    Search,
    Trash2,
    UserX,
    X,
} from "lucide-react";
import Toast from "@/components/Toast";
import { useModulePermission } from "@/context/ModulePermissionContext";

type DeletedEmployeeApiRow = {
    id: number;
    employee_id: string;
    full_name: string;
    designation: string | null;
    department: string | null;
    official_email: string | null;
    employee_status: string;
    created_at: string;
    deleted_at: string | null;
};

type DeletedEmployeeRow = {
    recordId: number;
    employeeId: string;
    name: string;
    role: string;
    department: string;
    email: string;
    status: string;
    createdAt: string;
    deletedAt: string;
};

function mapDeletedEmployeeApiRow(row: DeletedEmployeeApiRow): DeletedEmployeeRow {
    return {
        recordId: row.id,
        employeeId: row.employee_id,
        name: row.full_name,
        role: row.designation ?? "",
        department: row.department ?? "",
        email: row.official_email ?? "",
        status: row.employee_status,
        createdAt: row.created_at,
        deletedAt: row.deleted_at ? new Date(row.deleted_at).toLocaleString() : "—",
    };
}

export default function DeleteEmployeePage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [employees, setEmployees] = useState<DeletedEmployeeRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [actionBusy, setActionBusy] = useState<{ recordId: number; kind: "view" | "restore" | "delete" } | null>(null);

    const [viewingEmployee, setViewingEmployee] = useState<Record<string, string> | null>(null);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);

    const [restoreTarget, setRestoreTarget] = useState<DeletedEmployeeRow | null>(null);
    const [permanentDeleteTarget, setPermanentDeleteTarget] = useState<DeletedEmployeeRow | null>(null);
    const [toastState, setToastState] = useState<{ message: string; type: "success" | "error" } | null>(null);

    const loadDeletedEmployees = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const response = await fetch("/api/admin/deleted-employees", { cache: "no-store" });
            if (!response.ok) {
                throw new Error("Failed to fetch deleted employees");
            }
            const rows: DeletedEmployeeApiRow[] = await response.json();
            const mapped = Array.isArray(rows) ? rows.map(mapDeletedEmployeeApiRow) : [];
            setEmployees(mapped);
        } catch (error) {
            console.error("Error loading deleted employees", error);
            setLoadError("Unable to load deleted employees.");
            setEmployees([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadDeletedEmployees();
        }, 0);
        return () => clearTimeout(timer);
    }, [loadDeletedEmployees]);

    const filteredEmployees = useMemo(() => {
        if (!searchQuery.trim()) return employees;
        const q = searchQuery.toLowerCase().trim();
        return employees.filter(
            (e) =>
                e.name.toLowerCase().includes(q) ||
                e.employeeId.toLowerCase().includes(q) ||
                e.department.toLowerCase().includes(q) ||
                e.role.toLowerCase().includes(q) ||
                e.email.toLowerCase().includes(q)
        );
    }, [employees, searchQuery]);

    const confirmRestoreEmployee = async (employee: DeletedEmployeeRow) => {
        try {
            setActionBusy({ recordId: employee.recordId, kind: "restore" });
            const response = await fetch(`/api/admin/deleted-employees/${employee.recordId}`, {
                method: "POST",
            });
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Failed to restore");
            }
            setEmployees((prev) => prev.filter((e) => e.recordId !== employee.recordId));
            setRestoreTarget(null);
            setToastState({ message: `Employee ${employee.employeeId} restored successfully!`, type: "success" });
        } catch (error) {
            console.error("Restore error:", error);
            const msg = error instanceof Error ? error.message : "Unable to restore employee right now.";
            setToastState({ message: msg, type: "error" });
        } finally {
            setActionBusy(null);
        }
    };

    const confirmPermanentDeleteEmployee = async (employee: DeletedEmployeeRow) => {
        try {
            setActionBusy({ recordId: employee.recordId, kind: "delete" });
            const response = await fetch(`/api/admin/deleted-employees/${employee.recordId}`, {
                method: "DELETE",
            });
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Failed to delete");
            }
            setEmployees((prev) => prev.filter((e) => e.recordId !== employee.recordId));
            setPermanentDeleteTarget(null);
            setToastState({ message: `Employee ${employee.employeeId} permanently deleted.`, type: "success" });
        } catch (error) {
            console.error("Permanent delete error:", error);
            const msg = error instanceof Error ? error.message : "Unable to delete employee permanently.";
            setToastState({ message: msg, type: "error" });
        } finally {
            setActionBusy(null);
        }
    };

    const handleViewEmployeeDetails = async (employee: DeletedEmployeeRow) => {
        try {
            setActionBusy({ recordId: employee.recordId, kind: "view" });
            const response = await fetch(`/api/admin/employees/${employee.recordId}`, { cache: "no-store" });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to fetch details");
            }
            setViewingEmployee(data as Record<string, string>);
            setIsViewModalOpen(true);
        } catch (error) {
            console.error("Error viewing employee details:", error);
            setToastState({ message: "Could not load employee details.", type: "error" });
        } finally {
            setActionBusy(null);
        }
    };

    return (
        <div className="space-y-3.5 sm:space-y-4">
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
                            <UserX className="h-3 w-3" aria-hidden />
                            Reports
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Archived Employee Directory
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            View archived employees, inspect profile details, restore them to the active roster, or permanently delete records.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void loadDeletedEmployees()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                    </div>
                </div>
            </section>

            <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Archived Employees
                        </p>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-red-500/10 text-red-600">
                            <UserX className="h-4 w-4" aria-hidden />
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-red-600">{employees.length}</p>
                </div>
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Resigned Status
                        </p>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-amber-500/10 text-amber-600">
                            <AlertTriangle className="h-4 w-4" aria-hidden />
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-amber-700">
                        {employees.filter((e) => e.status === "Resigned").length}
                    </p>
                </div>
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Recoverable Records
                        </p>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-emerald-500/10 text-emerald-600">
                            <CheckCircle2 className="h-4 w-4" aria-hidden />
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{employees.length}</p>
                </div>
            </div>

            {loadError && (
                <div className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {loadError}
                </div>
            )}

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold text-[#242424]">Archived Employee Records</p>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading…" : `Showing ${filteredEmployees.length} archived record(s).`}
                        </p>
                    </div>

                    <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                        <input
                            type="text"
                            placeholder="Search archived employees…"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200/80">
                        <thead className="bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Employee
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Role
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Department
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Status
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Deleted At
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {isLoading && (
                                <tr>
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={6}>
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                                            Loading archived employees…
                                        </span>
                                    </td>
                                </tr>
                            )}

                            {!isLoading && filteredEmployees.length === 0 && (
                                <tr>
                                    <td className="px-4 py-10 text-center text-sm text-[#616161]" colSpan={6}>
                                        No archived employees found.
                                    </td>
                                </tr>
                            )}

                            {!isLoading &&
                                filteredEmployees.map((employee) => (
                                    <tr key={employee.recordId} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-semibold text-[#242424]">{employee.employeeId}</p>
                                            {employee.name && (
                                                <p className="text-xs text-[#616161]">{employee.name}</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#616161]">{employee.role || "—"}</td>
                                        <td className="px-4 py-3 text-sm text-[#616161]">{employee.department || "—"}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                    employee.status === "Resigned"
                                                        ? "bg-rose-50 text-rose-700"
                                                        : "bg-gray-100 text-[#616161]"
                                                }`}
                                            >
                                                {employee.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#616161]">{employee.deletedAt}</td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => void handleViewEmployeeDetails(employee)}
                                                    disabled={actionBusy !== null}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] disabled:opacity-50"
                                                    title="View details"
                                                    aria-label="View details"
                                                >
                                                    {actionBusy?.recordId === employee.recordId &&
                                                    actionBusy.kind === "view" ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </button>

                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setRestoreTarget(employee)}
                                                        disabled={actionBusy !== null}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                                                        title="Recover employee"
                                                        aria-label="Recover employee"
                                                    >
                                                        <RotateCcw className="h-4 w-4" />
                                                    </button>
                                                )}

                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPermanentDeleteTarget(employee)}
                                                        disabled={actionBusy !== null}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                                        title="Permanent Delete"
                                                        aria-label="Permanent Delete"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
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

            {/* Restore Confirmation Modal */}
            {restoreTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (actionBusy === null) setRestoreTarget(null);
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative w-full max-w-md space-y-4 overflow-hidden rounded-[16px] border border-gray-200/80 bg-white p-5 shadow-2xl"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-emerald-500/10 text-emerald-600">
                                <RotateCcw className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-[#242424]">Restore Employee?</h3>
                                <p className="text-xs text-[#616161]">ID: {restoreTarget.employeeId}</p>
                            </div>
                        </div>

                        <p className="text-sm leading-relaxed text-[#616161]">
                            Are you sure you want to restore{" "}
                            <span className="font-semibold text-[#242424]">
                                {restoreTarget.name || restoreTarget.employeeId}
                            </span>
                            ? They will be moved back to the active employee list and their access, salary setup, and shift assignments will be reactivated.
                        </p>

                        <div className="flex justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setRestoreTarget(null)}
                                disabled={actionBusy !== null}
                                className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 disabled:opacity-50 sm:text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void confirmRestoreEmployee(restoreTarget)}
                                disabled={actionBusy !== null}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50 sm:text-sm"
                            >
                                {actionBusy?.kind === "restore" ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <RotateCcw className="h-4 w-4" />
                                )}
                                <span>Confirm Restore</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Permanent Delete Confirmation Modal */}
            {permanentDeleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (actionBusy === null) setPermanentDeleteTarget(null);
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative w-full max-w-md space-y-4 overflow-hidden rounded-[16px] border border-gray-200/80 bg-white p-5 shadow-2xl"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-red-500/10 text-red-600">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-[#242424]">Permanently Delete?</h3>
                                <p className="text-xs text-[#616161]">ID: {permanentDeleteTarget.employeeId}</p>
                            </div>
                        </div>

                        <p className="text-sm leading-relaxed text-[#616161]">
                            Are you sure you want to PERMANENTLY delete{" "}
                            <span className="font-semibold text-[#242424]">
                                {permanentDeleteTarget.name || permanentDeleteTarget.employeeId}
                            </span>
                            ? This action <strong className="text-red-600">cannot be undone</strong> and will erase all database records.
                        </p>

                        <div className="flex justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setPermanentDeleteTarget(null)}
                                disabled={actionBusy !== null}
                                className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 disabled:opacity-50 sm:text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void confirmPermanentDeleteEmployee(permanentDeleteTarget)}
                                disabled={actionBusy !== null}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50 sm:text-sm"
                            >
                                {actionBusy?.kind === "delete" ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Trash2 className="h-4 w-4" />
                                )}
                                <span>Delete Permanently</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Read-only Employee Detail Modal */}
            {isViewModalOpen && viewingEmployee && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setIsViewModalOpen(false)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(90vh,780px)] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Archived Profile
                                </p>
                                <h2 className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    {viewingEmployee.fullName || viewingEmployee.employeeId}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-300">ID: {viewingEmployee.employeeId}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsViewModalOpen(false)}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-5">
                            <div className="grid gap-3 sm:grid-cols-2">
                                {Object.entries(viewingEmployee).map(([key, val]) => (
                                    <div key={key} className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            {key.replace(/([A-Z])/g, " $1")}
                                        </p>
                                        <p className="mt-1 break-words text-sm font-medium text-[#242424]">{val || "—"}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex shrink-0 justify-end border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={() => setIsViewModalOpen(false)}
                                className="cursor-pointer rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification */}
            {toastState && (
                <Toast
                    message={toastState.message}
                    type={toastState.type}
                    onClose={() => setToastState(null)}
                />
            )}
        </div>
    );
}

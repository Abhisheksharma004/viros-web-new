"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Building2,
    Check,
    CheckCircle2,
    Eye,
    Loader2,
    Mail,
    PauseCircle,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type CompanyStatus = "Active" | "Inactive";

type Company = {
    id: number;
    name: string;
    contactPerson: string;
    email: string;
    phone: string;
    status: CompanyStatus;
};

type CompanyModalMode = "add" | "edit" | "view" | null;

type CompanyApiRow = {
    id: number | string | null | undefined;
    company_name?: string | null;
    contact_person?: string | null;
    email?: string | null;
    phone?: string | null;
    status?: string | null;
};

function normalizeStatus(raw: string | undefined | null): CompanyStatus {
    return raw === "Inactive" ? "Inactive" : "Active";
}

function mapApiRowToCompany(row: CompanyApiRow): Company {
    const id = typeof row.id === "number" ? row.id : Number(row.id);
    return {
        id: Number.isFinite(id) ? id : 0,
        name: typeof row.company_name === "string" ? row.company_name : "",
        contactPerson: typeof row.contact_person === "string" ? row.contact_person : "",
        email: typeof row.email === "string" ? row.email : "",
        phone: typeof row.phone === "string" ? row.phone : "",
        status: normalizeStatus(row.status ?? undefined),
    };
}

function CompanyStatusBadge({ status }: { status: CompanyStatus }) {
    const isActive = status === "Active";
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                    : "bg-gray-100 text-[#616161] border-gray-200"
            }`}
        >
            {isActive ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {status}
        </span>
    );
}

const INPUT_CLASS =
    "w-full px-3.5 py-2 rounded-[10px] border border-gray-300 bg-white text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all";

export default function AddCompanyPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [companies, setCompanies] = useState<Company[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<"All" | CompanyStatus>("All");
    const [modalMode, setModalMode] = useState<CompanyModalMode>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [viewDetail, setViewDetail] = useState<Company | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [formValues, setFormValues] = useState({
        name: "",
        contactPerson: "",
        email: "",
        phone: "",
        status: "Active" as CompanyStatus,
    });

    const companyStats = useMemo(() => {
        const total = companies.length;
        const active = companies.filter((c) => c.status === "Active").length;
        const inactive = companies.filter((c) => c.status === "Inactive").length;
        const withEmail = companies.filter((c) => c.email.trim().length > 0).length;
        return [
            { label: "Total Companies", value: String(total), icon: Building2, iconTone: "bg-[#0078D4]/10 text-[#0078D4]" },
            { label: "Active", value: String(active), icon: CheckCircle2, iconTone: "bg-emerald-50 text-emerald-600" },
            { label: "Inactive", value: String(inactive), icon: PauseCircle, iconTone: "bg-gray-100 text-[#616161]" },
            { label: "With Email", value: String(withEmail), icon: Mail, iconTone: "bg-[#0078D4]/10 text-[#0078D4]" },
        ];
    }, [companies]);

    const filteredCompanies = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return companies.filter((c) => {
            if (statusFilter !== "All" && c.status !== statusFilter) return false;
            if (!q) return true;
            return (
                c.name.toLowerCase().includes(q) ||
                c.contactPerson.toLowerCase().includes(q) ||
                c.email.toLowerCase().includes(q) ||
                c.phone.toLowerCase().includes(q)
            );
        });
    }, [companies, searchQuery, statusFilter]);

    useEffect(() => {
        const load = async () => {
            try {
                setLoadError("");
                const res = await fetch("/api/admin/amc/companies", { cache: "no-store" });
                const data = await res.json().catch(() => ({}));

                if (!res.ok) {
                    const msg = typeof data?.message === "string" ? data.message : "Failed to load companies";
                    throw new Error(msg);
                }

                const rows = Array.isArray(data) ? (data as CompanyApiRow[]) : [];
                setCompanies(rows.map(mapApiRowToCompany));
            } catch (err) {
                console.error("Error loading companies:", err);
                const message = err instanceof Error ? err.message : "Failed to load companies";
                setLoadError(message);
                setCompanies([]);
            } finally {
                setIsLoading(false);
            }
        };

        void load();
    }, []);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setFormValues((prev) => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setFormValues({
            name: "",
            contactPerson: "",
            email: "",
            phone: "",
            status: "Active",
        });
        setEditingId(null);
    };

    const closeModal = () => {
        setModalMode(null);
        setViewDetail(null);
        resetForm();
    };

    const openAddModal = () => {
        resetForm();
        setModalMode("add");
    };

    const openViewCompany = (c: Company) => {
        setViewDetail(c);
        setModalMode("view");
    };

    const openEditCompany = (c: Company) => {
        setFormValues({
            name: c.name,
            contactPerson: c.contactPerson,
            email: c.email,
            phone: c.phone,
            status: c.status,
        });
        setEditingId(c.id);
        setModalMode("edit");
    };

    const handleDeleteCompany = async (c: Company) => {
        const ok = window.confirm(`Delete company “${c.name}”? This cannot be undone.`);
        if (!ok) return;

        try {
            setIsSubmitting(true);
            const res = await fetch(`/api/admin/amc/companies/${c.id}`, { method: "DELETE" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setCompanies((prev) => prev.filter((x) => x.id !== c.id));
            if (viewDetail?.id === c.id) closeModal();
        } catch (err) {
            console.error("Error deleting company:", err);
            alert("Unable to delete this company. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSaveCompany = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const name = formValues.name.trim();
        if (!name) {
            return;
        }

        const body = {
            company_name: name,
            contact_person: formValues.contactPerson.trim() || undefined,
            email: formValues.email.trim() || undefined,
            phone: formValues.phone.trim() || undefined,
            status: formValues.status,
        };

        setIsSubmitting(true);
        try {
            const isEdit = editingId !== null;
            const res = await fetch(
                isEdit ? `/api/admin/amc/companies/${editingId}` : "/api/admin/amc/companies",
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body),
                },
            );
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Save failed");
            }

            const saved = mapApiRowToCompany(data as CompanyApiRow);
            if (isEdit) {
                setCompanies((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
            } else {
                setCompanies((prev) => [saved, ...prev]);
            }
            closeModal();
        } catch (err) {
            console.error("Error saving company:", err);
            alert(err instanceof Error ? err.message : "Unable to save company. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-3.5 sm:space-y-4 relative">
            {/* Compact Header Banner */}
            <section className="relative overflow-hidden rounded-[14px] bg-[#04163b] text-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium mb-1.5">
                            Asset Management
                        </span>
                        <h2 className="text-lg sm:text-xl font-light text-white tracking-tight">
                            Registered Client Companies
                        </h2>
                        <p className="text-xs text-white/75 mt-0.5">
                            Manage client organizations linked to hardware assets and AMC coverage.
                        </p>
                    </div>

                    {(canWrite || isAdmin) && (
                        <button
                            type="button"
                            onClick={openAddModal}
                            disabled={isLoading}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all shadow-xs disabled:opacity-60 cursor-pointer shrink-0"
                        >
                            <Plus className="w-4 h-4" aria-hidden />
                            <span>Add Company</span>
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
                {companyStats.map((item) => {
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
                            Company Directory
                        </h3>
                        <p className="text-[11px] text-[#616161]">
                            Showing {filteredCompanies.length} of {companies.length} companies
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 sm:flex-initial min-w-[200px]">
                            <Search className="w-3.5 h-3.5 text-[#616161] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search company, contact, email..."
                                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-gray-200 bg-[#F5F5F7]/70 text-xs text-[#1a1a1a] placeholder:text-[#616161] outline-none focus:bg-white focus:border-[#0078D4] transition-all"
                            />
                        </div>

                        <div className="inline-flex items-center rounded-full border border-gray-200 bg-[#F5F5F7]/70 p-0.5">
                            {(["All", "Active", "Inactive"] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setStatusFilter(tab)}
                                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                                        statusFilter === tab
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
                                    Company
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Contact person
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Phone
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Email
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Status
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
                                        <div className="flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin text-[#0078D4]" />
                                            <span>Loading companies...</span>
                                        </div>
                                    </td>
                                </tr>
                            )}
                            {!isLoading && filteredCompanies.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={6}>
                                        {companies.length === 0
                                            ? loadError || "No companies yet. Add a company to get started."
                                            : "No companies match the current search or filter."}
                                    </td>
                                </tr>
                            )}
                            {!isLoading &&
                                filteredCompanies.map((c) => (
                                    <tr key={c.id} className="hover:bg-[#F5F5F7]/60 transition-colors">
                                        <td className="px-4 py-2.5 text-sm font-semibold text-[#1a1a1a]">{c.name}</td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626]">
                                            {c.contactPerson.trim() ? c.contactPerson : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626] whitespace-nowrap">
                                            {c.phone.trim() ? c.phone : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626] max-w-[240px] sm:max-w-xs">
                                            {c.email.trim() ? (
                                                <span className="break-all text-[#1a1a1a]">{c.email}</span>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <CompanyStatusBadge status={c.status} />
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openViewCompany(c)}
                                                    disabled={isSubmitting}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#616161] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                    title="View company"
                                                    aria-label="View company"
                                                >
                                                    <Eye className="h-4 w-4" aria-hidden />
                                                </button>
                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditCompany(c)}
                                                        disabled={isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#262626] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Edit company"
                                                        aria-label="Edit company"
                                                    >
                                                        <Pencil className="h-4 w-4" aria-hidden />
                                                    </button>
                                                )}
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDeleteCompany(c)}
                                                        disabled={isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-red-200 bg-red-50/80 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Delete company"
                                                        aria-label="Delete company"
                                                    >
                                                        <Trash2 className="h-4 w-4" aria-hidden />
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

            {/* View Company Modal */}
            {modalMode === "view" && viewDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={closeModal} />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="company-view-title"
                        className="relative flex max-h-[min(90vh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#04163b] text-white flex shrink-0 items-center justify-between gap-4 px-5 py-4">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                            <div className="relative z-10">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    Company Record
                                </span>
                                <h3 id="company-view-title" className="text-lg font-light tracking-tight text-white">
                                    Company Details
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="relative z-10 shrink-0 rounded-[8px] p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" strokeWidth={2} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="sm:col-span-2 rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Company name
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[#1a1a1a] break-words">
                                        {viewDetail.name}
                                    </p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Status
                                    </p>
                                    <div className="mt-1.5">
                                        <CompanyStatusBadge status={viewDetail.status} />
                                    </div>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Contact person
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">
                                        {viewDetail.contactPerson.trim() || "—"}
                                    </p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Phone
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">
                                        {viewDetail.phone.trim() || "—"}
                                    </p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Email
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">
                                        {viewDetail.email.trim() || "—"}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex shrink-0 justify-end gap-2.5 border-t border-gray-100 px-5 py-3.5">
                            {(canWrite || isAdmin) && (
                                <button
                                    type="button"
                                    onClick={() => openEditCompany(viewDetail)}
                                    className="rounded-full border border-gray-200 px-4 py-2 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                                >
                                    Edit
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add / Edit Company Modal */}
            {(modalMode === "add" || modalMode === "edit") && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isSubmitting) closeModal();
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-company-title"
                        className="relative w-full max-w-lg bg-white rounded-[16px] shadow-2xl border border-gray-200/80 overflow-hidden max-h-[min(90vh,720px)] flex flex-col"
                    >
                        <div className="relative overflow-hidden px-5 py-4 border-b border-white/10 bg-[#04163b] text-white flex items-start justify-between gap-4 shrink-0">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                            <div className="relative z-10 min-w-0">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    Asset Management
                                </span>
                                <h3 id="add-company-title" className="text-lg font-light text-white tracking-tight">
                                    {modalMode === "edit" ? "Edit Company" : "Add Company"}
                                </h3>
                                <p className="text-xs text-white/70 mt-0.5">
                                    {modalMode === "edit"
                                        ? "Update company details and save changes."
                                        : "Register a new company for assets and AMC."}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!isSubmitting) closeModal();
                                }}
                                className="relative z-10 shrink-0 text-white/75 hover:text-white rounded-[8px] p-1.5 hover:bg-white/10 transition-colors cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCompany} className="p-5 overflow-y-auto flex-1 flex flex-col gap-3.5">
                            <div>
                                <label htmlFor="co-name" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Company name
                                </label>
                                <input
                                    id="co-name"
                                    name="name"
                                    value={formValues.name}
                                    onChange={handleInputChange}
                                    required
                                    className={INPUT_CLASS}
                                    placeholder="e.g. Acme Industries Pvt Ltd"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div>
                                    <label htmlFor="co-contact" className="block text-xs font-semibold text-[#262626] mb-1">
                                        Contact person
                                    </label>
                                    <input
                                        id="co-contact"
                                        name="contactPerson"
                                        value={formValues.contactPerson}
                                        onChange={handleInputChange}
                                        className={INPUT_CLASS}
                                        placeholder="Full name"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="co-phone" className="block text-xs font-semibold text-[#262626] mb-1">
                                        Phone
                                    </label>
                                    <input
                                        id="co-phone"
                                        name="phone"
                                        type="tel"
                                        value={formValues.phone}
                                        onChange={handleInputChange}
                                        className={INPUT_CLASS}
                                        placeholder="+91 98..."
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="co-email" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Email
                                </label>
                                <input
                                    id="co-email"
                                    name="email"
                                    type="email"
                                    value={formValues.email}
                                    onChange={handleInputChange}
                                    className={INPUT_CLASS}
                                    placeholder="contact@company.com"
                                />
                            </div>

                            <div>
                                <label htmlFor="co-status" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Status
                                </label>
                                <select
                                    id="co-status"
                                    name="status"
                                    value={formValues.status}
                                    onChange={handleInputChange}
                                    className={INPUT_CLASS}
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </div>

                            <div className="pt-3.5 flex items-center justify-end gap-2.5 border-t border-gray-100 -mx-5 px-5 mt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!isSubmitting) closeModal();
                                    }}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 rounded-full border border-gray-200 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                                            <span>Saving...</span>
                                        </>
                                    ) : modalMode === "edit" ? (
                                        "Save changes"
                                    ) : (
                                        "Create company"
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

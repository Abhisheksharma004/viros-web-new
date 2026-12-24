"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
    Users,
    Mail,
    Phone,
    Building2,
    Calendar,
    Search,
    RefreshCw,
    Download,
    Eye,
    Trash2,
    Clock,
    X,
    MessageSquare,
    Package,
    Loader2,
} from "lucide-react";
import Toast from "@/components/Toast";
import { useModulePermission } from "@/context/ModulePermissionContext";

type LeadItem = {
    id: number;
    name: string;
    email: string;
    phone: string;
    company: string | null;
    subject: string;
    product: string | null;
    category: string | null;
    message: string;
    source: string;
    status: "new" | "contacted" | "in_progress" | "closed";
    created_at: string;
    updated_at: string;
};

type StatsType = {
    total: number;
    popup_leads: number;
    product_inquiries: number;
    contact_page: number;
    new_leads: number;
};

const SOURCE_TABS = [
    { id: "all", label: "All Leads" },
    { id: "website_popup", label: "Popup Leads" },
    { id: "product_inquiry_popup", label: "Product Inquiries" },
    { id: "contact_page", label: "Contact Page" },
];

const STATUS_OPTIONS = [
    { value: "all", label: "All Status" },
    { value: "new", label: "New" },
    { value: "contacted", label: "Contacted" },
    { value: "in_progress", label: "In Progress" },
    { value: "closed", label: "Closed" },
];

export default function LeadsPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [leads, setLeads] = useState<LeadItem[]>([]);
    const [stats, setStats] = useState<StatsType>({
        total: 0,
        popup_leads: 0,
        product_inquiries: 0,
        contact_page: 0,
        new_leads: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedSource, setSelectedSource] = useState("all");
    const [selectedStatus, setSelectedStatus] = useState("all");
    const [viewingLead, setViewingLead] = useState<LeadItem | null>(null);
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [actionBusyId, setActionBusyId] = useState<number | null>(null);

    // Toast state
    const [toastMessage, setToastMessage] = useState("");
    const [toastType, setToastType] = useState<"success" | "error">("success");
    const [showToast, setShowToast] = useState(false);

    const triggerToast = (msg: string, type: "success" | "error" = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setShowToast(true);
    };

    const fetchLeads = useCallback(async () => {
        try {
            setIsLoading(true);
            const params = new URLSearchParams();
            if (searchQuery.trim()) params.set("q", searchQuery.trim());
            if (selectedSource !== "all") params.set("source", selectedSource);
            if (selectedStatus !== "all") params.set("status", selectedStatus);

            const res = await fetch(`/api/admin/leads?${params.toString()}`, { cache: "no-store" });
            const data = await res.json();

            if (res.ok) {
                setLeads(data.leads || []);
                if (data.stats) {
                    setStats(data.stats);
                }
            } else {
                triggerToast(data.error || "Failed to load leads", "error");
            }
        } catch (error) {
            console.error("Error fetching leads:", error);
            triggerToast("Error loading leads from database", "error");
        } finally {
            setIsLoading(false);
        }
    }, [searchQuery, selectedSource, selectedStatus]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchLeads();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchLeads]);

    const handleStatusChange = async (id: number, newStatus: LeadItem["status"]) => {
        try {
            setActionBusyId(id);
            const res = await fetch("/api/admin/leads", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, status: newStatus }),
            });

            const data = await res.json();
            if (res.ok) {
                triggerToast("Lead status updated successfully!");
                setLeads((prev) =>
                    prev.map((lead) => (lead.id === id ? { ...lead, status: newStatus } : lead))
                );
                if (viewingLead && viewingLead.id === id) {
                    setViewingLead((prev) => (prev ? { ...prev, status: newStatus } : null));
                }
            } else {
                triggerToast(data.error || "Failed to update status", "error");
            }
        } catch (error) {
            console.error("Error updating status:", error);
            triggerToast("Failed to update status", "error");
        } finally {
            setActionBusyId(null);
        }
    };

    const handleDeleteLead = async (id: number) => {
        try {
            setIsDeleting(true);
            const res = await fetch(`/api/admin/leads?id=${id}`, {
                method: "DELETE",
            });

            const data = await res.json();
            if (res.ok) {
                triggerToast("Lead deleted successfully");
                setDeleteConfirmId(null);
                if (viewingLead && viewingLead.id === id) {
                    setViewingLead(null);
                }
                fetchLeads();
            } else {
                triggerToast(data.error || "Failed to delete lead", "error");
            }
        } catch (error) {
            console.error("Error deleting lead:", error);
            triggerToast("Failed to delete lead", "error");
        } finally {
            setIsDeleting(false);
        }
    };

    const exportToCSV = () => {
        if (leads.length === 0) {
            triggerToast("No leads available to export", "error");
            return;
        }

        const headers = ["ID", "Date", "Name", "Company", "Email", "Phone", "Subject", "Product", "Category", "Source", "Status", "Message"];
        const rows = leads.map((l) => [
            l.id,
            `"${new Date(l.created_at).toLocaleString()}"`,
            `"${(l.name || "").replace(/"/g, '""')}"`,
            `"${(l.company || "").replace(/"/g, '""')}"`,
            `"${(l.email || "").replace(/"/g, '""')}"`,
            `"${(l.phone || "").replace(/"/g, '""')}"`,
            `"${(l.subject || "").replace(/"/g, '""')}"`,
            `"${(l.product || "").replace(/"/g, '""')}"`,
            `"${(l.category || "").replace(/"/g, '""')}"`,
            `"${(l.source || "").replace(/"/g, '""')}"`,
            `"${(l.status || "").replace(/"/g, '""')}"`,
            `"${(l.message || "").replace(/"/g, '""').replace(/\n/g, " ")}"`,
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `viros_leads_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        triggerToast("Leads exported to CSV successfully!");
    };

    const leadStatCards = useMemo(() => {
        return [
            {
                label: "Total Leads",
                value: String(stats.total),
                tone: "text-[#242424]",
                iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
                Icon: Users,
            },
            {
                label: "New Leads",
                value: String(stats.new_leads),
                tone: "text-amber-700",
                iconBg: "bg-amber-500/10 text-amber-600",
                Icon: Clock,
            },
            {
                label: "Popup Leads",
                value: String(stats.popup_leads),
                tone: "text-purple-700",
                iconBg: "bg-purple-500/10 text-purple-600",
                Icon: Mail,
            },
            {
                label: "Product Inquiries",
                value: String(stats.product_inquiries),
                tone: "text-[#0078D4]",
                iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
                Icon: Package,
            },
            {
                label: "Contact Page",
                value: String(stats.contact_page),
                tone: "text-emerald-700",
                iconBg: "bg-emerald-500/10 text-emerald-600",
                Icon: MessageSquare,
            },
        ];
    }, [stats]);

    const getSourceStyles = (source: string) => {
        switch (source) {
            case "website_popup":
                return "bg-purple-50 text-purple-700 ring-1 ring-purple-600/20";
            case "product_inquiry_popup":
                return "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20";
            case "contact_page":
                return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20";
            default:
                return "bg-gray-100 text-gray-700 ring-1 ring-gray-200";
        }
    };

    const getSourceLabel = (source: string) => {
        switch (source) {
            case "website_popup":
                return "Popup Lead";
            case "product_inquiry_popup":
                return "Product Inquiry";
            case "contact_page":
                return "Contact Page";
            default:
                return source || "Website";
        }
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case "new":
                return "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20";
            case "contacted":
                return "bg-sky-50 text-sky-800 ring-1 ring-sky-600/20";
            case "in_progress":
                return "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-600/20";
            case "closed":
                return "bg-green-50 text-green-800 ring-1 ring-green-600/20";
            default:
                return "bg-gray-100 text-gray-700 ring-1 ring-gray-200";
        }
    };

    return (
        <div className="relative space-y-3.5 sm:space-y-4">
            {showToast && (
                <Toast
                    message={toastMessage}
                    type={toastType}
                    onClose={() => setShowToast(false)}
                />
            )}

            {/* Hero Header */}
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
                            <Users className="h-3 w-3" aria-hidden />
                            Reports
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Leads & Inquiries
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Track and manage incoming leads from website popups, contact forms, and product inquiries.
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchLeads()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={exportToCSV}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                        >
                            <Download className="h-3.5 w-3.5" />
                            Export CSV
                        </button>
                    </div>
                </div>
            </section>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {leadStatCards.map(({ label, value, tone, iconBg, Icon }) => (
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

            {/* Main Content Card */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                {/* Header & Filter Toolbar */}
                <div className="flex flex-col justify-between gap-3 border-b border-gray-200/80 px-4 py-3.5 lg:flex-row lg:items-center">
                    {/* Source Filter Tabs */}
                    <div className="flex flex-wrap gap-1.5">
                        {SOURCE_TABS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setSelectedSource(tab.id)}
                                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                                    selectedSource === tab.id
                                        ? "bg-[#0078D4] text-white shadow-xs"
                                        : "bg-[#F5F5F7] text-[#616161] hover:bg-gray-200/80 hover:text-[#242424]"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Search & Status Filter */}
                    <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                        <div className="relative min-w-[220px]">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="text"
                                placeholder="Search leads..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-8 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#242424]"
                                    aria-label="Clear search"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="cursor-pointer rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-[#242424] outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                        >
                            {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="border-b border-gray-200/80 bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Lead Information
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Contact
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Source / Product
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Message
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
                            {isLoading ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#616161]">
                                        <div className="inline-flex items-center gap-2">
                                            <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" />
                                            Loading leads...
                                        </div>
                                    </td>
                                </tr>
                            ) : leads.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#616161]">
                                        No leads found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                leads.map((lead) => (
                                    <tr key={lead.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        {/* Lead Name & Company */}
                                        <td className="px-4 py-3">
                                            <div>
                                                <p className="text-sm font-semibold text-[#242424]">{lead.name}</p>
                                                {lead.company ? (
                                                    <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#616161]">
                                                        <Building2 className="h-3 w-3 text-gray-400" />
                                                        {lead.company}
                                                    </p>
                                                ) : (
                                                    <p className="text-xs italic text-gray-400">No company</p>
                                                )}
                                                <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-400">
                                                    <Calendar className="h-3 w-3" />
                                                    {new Date(lead.created_at).toLocaleString("en-IN", {
                                                        day: "numeric",
                                                        month: "short",
                                                        year: "numeric",
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </p>
                                            </div>
                                        </td>

                                        {/* Contact */}
                                        <td className="px-4 py-3">
                                            <div className="space-y-1">
                                                <a
                                                    href={`mailto:${lead.email}`}
                                                    className="flex items-center gap-1.5 text-xs font-semibold text-[#0078D4] transition-colors hover:text-[#106ebe] hover:underline"
                                                >
                                                    <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                                                    <span className="max-w-[180px] truncate">{lead.email}</span>
                                                </a>
                                                <a
                                                    href={`tel:${lead.phone}`}
                                                    className="flex items-center gap-1.5 font-mono text-xs text-[#616161] transition-colors hover:text-[#242424]"
                                                >
                                                    <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                                                    {lead.phone}
                                                </a>
                                            </div>
                                        </td>

                                        {/* Source & Product */}
                                        <td className="px-4 py-3">
                                            <div className="space-y-1.5">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getSourceStyles(
                                                        lead.source
                                                    )}`}
                                                >
                                                    {getSourceLabel(lead.source)}
                                                </span>
                                                {lead.product && (
                                                    <div className="flex items-center gap-1 text-xs font-semibold text-[#242424]">
                                                        <Package className="h-3.5 w-3.5 text-[#0078D4]" />
                                                        <span className="max-w-[160px] truncate">{lead.product}</span>
                                                    </div>
                                                )}
                                                {lead.category && (
                                                    <p className="text-[11px] text-[#616161]">
                                                        Cat: <span className="font-medium text-[#242424]">{lead.category}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </td>

                                        {/* Message */}
                                        <td className="max-w-xs px-4 py-3">
                                            <p className="line-clamp-2 text-xs leading-relaxed text-[#616161]" title={lead.message}>
                                                {lead.message}
                                            </p>
                                        </td>

                                        {/* Status */}
                                        <td className="px-4 py-3">
                                            <div className="flex flex-col items-start gap-1.5">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${getStatusStyles(
                                                        lead.status
                                                    )}`}
                                                >
                                                    {lead.status === "new" ? (
                                                        <span className="inline-flex items-center gap-1">
                                                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                                                            New
                                                        </span>
                                                    ) : (
                                                        lead.status.replace("_", " ")
                                                    )}
                                                </span>
                                                {(canWrite || isAdmin) && (
                                                    <select
                                                        value={lead.status}
                                                        onChange={(e) =>
                                                            void handleStatusChange(
                                                                lead.id,
                                                                e.target.value as LeadItem["status"]
                                                            )
                                                        }
                                                        disabled={actionBusyId === lead.id}
                                                        className="cursor-pointer rounded-[8px] border border-gray-300 bg-white px-2 py-0.5 text-[11px] font-medium text-[#242424] outline-none transition focus:border-[#0078D4]"
                                                    >
                                                        <option value="new">Mark: New</option>
                                                        <option value="contacted">Mark: Contacted</option>
                                                        <option value="in_progress">Mark: In Progress</option>
                                                        <option value="closed">Mark: Closed</option>
                                                    </select>
                                                )}
                                            </div>
                                        </td>

                                        {/* Actions */}
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingLead(lead)}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                    title="View Lead Details"
                                                    aria-label="View Lead Details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteConfirmId(lead.id)}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50"
                                                        title="Delete Lead"
                                                        aria-label="Delete Lead"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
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

            {/* View Lead Details Modal */}
            {viewingLead && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setViewingLead(null)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(90vh,780px)] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        {/* Modal Header */}
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Lead Profile
                                    </span>
                                    <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#38bdf8]">
                                        ID #{viewingLead.id}
                                    </span>
                                </div>
                                <h3 className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    {viewingLead.name}
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-300">{getSourceLabel(viewingLead.source)}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewingLead(null)}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                            {/* Contact Details Grid */}
                            <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-4 sm:grid-cols-2">
                                <div>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Email Address
                                    </span>
                                    <a
                                        href={`mailto:${viewingLead.email}`}
                                        className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#0078D4] hover:underline"
                                    >
                                        <Mail className="h-4 w-4 text-[#0078D4]" />
                                        {viewingLead.email}
                                    </a>
                                </div>
                                <div>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Phone Number
                                    </span>
                                    <a
                                        href={`tel:${viewingLead.phone}`}
                                        className="mt-1 flex items-center gap-1.5 font-mono text-sm font-semibold text-[#242424] hover:text-[#0078D4]"
                                    >
                                        <Phone className="h-4 w-4 text-[#0078D4]" />
                                        {viewingLead.phone}
                                    </a>
                                </div>
                                {viewingLead.company && (
                                    <div>
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Company
                                        </span>
                                        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#242424]">
                                            <Building2 className="h-4 w-4 text-[#616161]" />
                                            {viewingLead.company}
                                        </p>
                                    </div>
                                )}
                                <div>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Submitted Date
                                    </span>
                                    <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#242424]">
                                        <Calendar className="h-4 w-4 text-[#616161]" />
                                        {new Date(viewingLead.created_at).toLocaleString("en-IN")}
                                    </p>
                                </div>
                            </div>

                            {/* Product Info if applicable */}
                            {viewingLead.product && (
                                <div className="space-y-1 rounded-[12px] border border-[#0078D4]/20 bg-[#0078D4]/5 p-4">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                                        Product Information
                                    </span>
                                    <p className="flex items-center gap-2 text-sm font-semibold text-[#04163b]">
                                        <Package className="h-4 w-4 text-[#0078D4]" />
                                        {viewingLead.product}
                                    </p>
                                    {viewingLead.category && (
                                        <p className="text-xs text-[#616161]">
                                            Category: <span className="font-semibold text-[#242424]">{viewingLead.category}</span>
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Subject */}
                            <div>
                                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Subject
                                </span>
                                <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 text-sm font-semibold text-[#242424]">
                                    {viewingLead.subject || "General Inquiry"}
                                </div>
                            </div>

                            {/* Message */}
                            <div>
                                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Message
                                </span>
                                <div className="whitespace-pre-wrap rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-4 text-sm leading-relaxed text-[#242424]">
                                    {viewingLead.message}
                                </div>
                            </div>

                            {/* Status Control */}
                            {(canWrite || isAdmin) && (
                                <div className="flex flex-col justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-4 sm:flex-row sm:items-center">
                                    <div>
                                        <span className="block text-xs font-semibold text-[#242424]">Lead Status</span>
                                        <span className="text-xs text-[#616161]">Update follow-up progress</span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {STATUS_OPTIONS.filter(
                                            (s): s is { value: LeadItem["status"]; label: string } => s.value !== "all"
                                        ).map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => void handleStatusChange(viewingLead.id, opt.value)}
                                                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                                                    viewingLead.status === opt.value
                                                        ? "bg-[#0078D4] text-white shadow-xs"
                                                        : "border border-gray-300 bg-white text-[#242424] hover:bg-gray-50"
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="flex shrink-0 items-center justify-between border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <a
                                href={`mailto:${viewingLead.email}?subject=Re: ${encodeURIComponent(viewingLead.subject || "Inquiry from VIROS")}`}
                                className="inline-flex items-center gap-2 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                <Mail className="h-4 w-4" />
                                Reply via Email
                            </a>
                            <button
                                type="button"
                                onClick={() => setViewingLead(null)}
                                className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirmId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isDeleting) setDeleteConfirmId(null);
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative w-full max-w-md space-y-4 overflow-hidden rounded-[16px] border border-gray-200/80 bg-white p-5 shadow-2xl"
                    >
                        <div className="flex items-center gap-3 text-red-600">
                            <div className="rounded-full bg-red-50 p-2.5">
                                <Trash2 className="h-5 w-5" />
                            </div>
                            <h3 className="text-base font-semibold text-[#242424]">Delete Lead?</h3>
                        </div>
                        <p className="text-sm text-[#616161]">
                            Are you sure you want to permanently delete this lead from the database? This action cannot be undone.
                        </p>
                        <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setDeleteConfirmId(null)}
                                disabled={isDeleting}
                                className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDeleteLead(deleteConfirmId)}
                                disabled={isDeleting}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50 sm:text-sm"
                            >
                                {isDeleting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    "Delete Permanently"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

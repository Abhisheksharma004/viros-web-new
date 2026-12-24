"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CheckCircle2,
    Clock,
    Download,
    Eye,
    FileText,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Send,
    Trash2,
    TrendingUp,
} from "lucide-react";
import { downloadProposalPdf } from "@/lib/proposalPdfExport";
import { PROPOSAL_STATUSES, type ProposalStatus } from "@/lib/proposalConstants";
import { useModulePermission } from "@/context/ModulePermissionContext";
import {
    formatInr,
    formatProposalDate,
    mapApiRow,
    proposalStatusStyles,
    type Proposal,
    type ProposalApiRow,
} from "@/lib/proposalUi";

function ProposalStatusBadge({ status }: { status: ProposalStatus }) {
    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${proposalStatusStyles(status)}`}>
            {status}
        </span>
    );
}

export default function ProposalPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [proposals, setProposals] = useState<Proposal[]>([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [downloadingId, setDownloadingId] = useState<number | null>(null);

    const fetchProposals = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const params = new URLSearchParams();
            if (search.trim()) params.set("q", search.trim());
            if (statusFilter) params.set("status", statusFilter);

            const resp = await fetch(`/api/admin/proposals?${params}`, { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load proposals");
            }
            const rows = Array.isArray(data.proposals) ? (data.proposals as ProposalApiRow[]) : [];
            setProposals(rows.map(mapApiRow));
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Failed to load proposals");
            setProposals([]);
        } finally {
            setIsLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchProposals();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchProposals]);

    const stats = useMemo(() => {
        const total = proposals.length;
        const draft = proposals.filter((p) => p.status === "Draft").length;
        const sent = proposals.filter((p) => p.status === "Sent").length;
        const approvedValue = proposals
            .filter((p) => p.status === "Approved")
            .reduce((s, p) => s + p.proposedAmount, 0);
        const totalValue = proposals.reduce((sum, p) => sum + p.proposedAmount, 0);
        return [
            {
                label: "Total proposals",
                value: String(total),
                tone: "text-[#242424]",
                iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
                Icon: FileText,
            },
            {
                label: "Draft",
                value: String(draft),
                tone: "text-[#616161]",
                iconBg: "bg-[#F5F5F7] text-[#616161]",
                Icon: Clock,
            },
            {
                label: "Sent",
                value: String(sent),
                tone: "text-[#0078D4]",
                iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
                Icon: Send,
            },
            {
                label: "Approved value",
                value: formatInr(approvedValue),
                tone: "text-emerald-700",
                iconBg: "bg-emerald-500/10 text-emerald-600",
                Icon: CheckCircle2,
            },
            {
                label: "Pipeline value",
                value: formatInr(totalValue),
                tone: "text-purple-700",
                iconBg: "bg-purple-500/10 text-purple-600",
                Icon: TrendingUp,
            },
        ];
    }, [proposals]);

    const handleDownload = async (p: Proposal) => {
        setDownloadingId(p.id);
        try {
            const resp = await fetch(`/api/admin/proposals/${p.id}`, { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load proposal");
            }
            const full = mapApiRow((data.proposal ?? data) as ProposalApiRow);
            await downloadProposalPdf(full);
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to download PDF.");
        } finally {
            setDownloadingId(null);
        }
    };

    const handleDelete = async (p: Proposal) => {
        const ok = window.confirm(`Delete proposal “${p.proposalNumber}”? This cannot be undone.`);
        if (!ok) return;

        try {
            setDeletingId(p.id);
            const resp = await fetch(`/api/admin/proposals/${p.id}`, { method: "DELETE" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setProposals((prev) => prev.filter((x) => x.id !== p.id));
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to delete proposal.");
        } finally {
            setDeletingId(null);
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
                            <FileText className="h-3 w-3" aria-hidden />
                            Project
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Commercial Proposals
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Create, review, download, and track commercial proposals for prospective clients.
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchProposals()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        {(canWrite || isAdmin) && (
                            <Link
                                href="/admin-dashboard/proposal/new"
                                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                <Plus className="h-4 w-4" aria-hidden />
                                New proposal
                            </Link>
                        )}
                    </div>
                </div>
            </section>

            {loadError ? (
                <p className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {loadError}
                </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {stats.map(({ label, value, tone, iconBg, Icon }) => (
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
                        <p className={`mt-2 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${tone}`}>
                            {value}
                        </p>
                    </div>
                ))}
            </div>

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-[#242424]">Project proposals</h2>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading proposals…" : `Showing ${proposals.length} proposal(s).`}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search client, project, ID…"
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="cursor-pointer rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-[#242424] outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                        >
                            <option value="">All statuses</option>
                            {PROPOSAL_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200/80">
                        <thead className="bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Proposal ID
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Client
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Project
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Amount
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Valid until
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
                                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#616161]">
                                        <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#0078D4]" />
                                    </td>
                                </tr>
                            ) : proposals.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#616161]">
                                        No proposals yet.{" "}
                                        <Link href="/admin-dashboard/proposal/new" className="font-semibold text-[#0078D4] hover:underline">
                                            Create your first proposal
                                        </Link>
                                    </td>
                                </tr>
                            ) : (
                                proposals.map((p) => (
                                    <tr key={p.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-[#0078D4]">
                                            <Link
                                                href={`/admin-dashboard/proposal/${p.id}`}
                                                className="hover:underline"
                                            >
                                                {p.proposalNumber}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-semibold text-[#242424]">{p.clientName}</p>
                                            {p.clientContact ? (
                                                <p className="text-xs text-[#616161]">{p.clientContact}</p>
                                            ) : null}
                                        </td>
                                        <td className="max-w-xs px-4 py-3 text-sm text-[#616161]">
                                            <span className="line-clamp-2 text-[#242424]">{p.projectTitle}</span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-[#242424]">
                                            {formatInr(p.proposedAmount)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-sm text-[#616161]">
                                            {formatProposalDate(p.validUntil)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <ProposalStatusBadge status={p.status} />
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => void handleDownload(p)}
                                                    disabled={downloadingId === p.id}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#0078D4] transition hover:bg-[#0078D4]/10 disabled:opacity-60"
                                                    title="Download PDF"
                                                    aria-label="Download PDF"
                                                >
                                                    {downloadingId === p.id ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Download className="h-4 w-4" />
                                                    )}
                                                </button>
                                                <Link
                                                    href={`/admin-dashboard/proposal/${p.id}`}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                    title="View"
                                                    aria-label="View"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Link>
                                                {(canWrite || isAdmin) && (
                                                    <Link
                                                        href={`/admin-dashboard/proposal/${p.id}/edit`}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                        title="Edit"
                                                        aria-label="Edit"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Link>
                                                )}
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDelete(p)}
                                                        disabled={deletingId === p.id}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                                                        title="Delete"
                                                        aria-label="Delete"
                                                    >
                                                        {deletingId === p.id ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="h-4 w-4" />
                                                        )}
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
        </div>
    );
}

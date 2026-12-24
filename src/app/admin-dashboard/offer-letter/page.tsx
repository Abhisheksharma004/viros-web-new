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
} from "lucide-react";
import { downloadOfferLetterPdf } from "@/lib/offerLetterPdfExport";
import { OFFER_LETTER_STATUSES, type OfferLetterStatus } from "@/lib/offerLetterConstants";
import { useModulePermission } from "@/context/ModulePermissionContext";
import {
    formatOfferLetterDate,
    mapApiRow,
    offerLetterStatusStyles,
    type OfferLetter,
    type OfferLetterApiRow,
} from "@/lib/offerLetterUi";

function OfferLetterStatusBadge({ status }: { status: OfferLetterStatus }) {
    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${offerLetterStatusStyles(status)}`}
        >
            {status}
        </span>
    );
}

export default function OfferLetterPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [offerLetters, setOfferLetters] = useState<OfferLetter[]>([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [downloadingId, setDownloadingId] = useState<number | null>(null);

    const fetchOfferLetters = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const params = new URLSearchParams();
            if (search.trim()) params.set("q", search.trim());
            if (statusFilter) params.set("status", statusFilter);

            const resp = await fetch(`/api/admin/offer-letters?${params}`, { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load offer letters");
            }
            const rows = Array.isArray(data.offer_letters) ? (data.offer_letters as OfferLetterApiRow[]) : [];
            setOfferLetters(rows.map(mapApiRow));
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Failed to load offer letters");
            setOfferLetters([]);
        } finally {
            setIsLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchOfferLetters();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchOfferLetters]);

    const stats = useMemo(() => {
        const total = offerLetters.length;
        const draft = offerLetters.filter((o) => o.status === "Draft").length;
        const sent = offerLetters.filter((o) => o.status === "Sent").length;
        const approved = offerLetters.filter((o) => o.status === "Approved").length;
        return [
            {
                label: "Total offers",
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
                label: "Approved",
                value: String(approved),
                tone: "text-emerald-700",
                iconBg: "bg-emerald-500/10 text-emerald-600",
                Icon: CheckCircle2,
            },
        ];
    }, [offerLetters]);

    const handleDownload = async (o: OfferLetter) => {
        setDownloadingId(o.id);
        try {
            const resp = await fetch(`/api/admin/offer-letters/${o.id}`, { cache: "no-store" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load offer letter");
            }
            const full = mapApiRow((data.offer_letter ?? data) as OfferLetterApiRow);
            await downloadOfferLetterPdf(full);
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to download PDF.");
        } finally {
            setDownloadingId(null);
        }
    };

    const handleDelete = async (o: OfferLetter) => {
        const ok = window.confirm(`Delete offer letter "${o.offerNumber}"? This cannot be undone.`);
        if (!ok) return;

        try {
            setDeletingId(o.id);
            const resp = await fetch(`/api/admin/offer-letters/${o.id}`, { method: "DELETE" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setOfferLetters((prev) => prev.filter((x) => x.id !== o.id));
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to delete offer letter.");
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
                            Offer Letters
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Create, customize, and export official employment offer letters for hired candidates.
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchOfferLetters()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        {(canWrite || isAdmin) && (
                            <Link
                                href="/admin-dashboard/offer-letter/new"
                                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                <Plus className="h-4 w-4" aria-hidden />
                                New offer letter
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

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
                        <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${tone}`}>{value}</p>
                    </div>
                ))}
            </div>

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-[#242424]">Offer letters</h2>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading offer letters…" : `Showing ${offerLetters.length} offer letter(s).`}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search candidate, subject, ID…"
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="cursor-pointer rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-[#242424] outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                        >
                            <option value="">All statuses</option>
                            {OFFER_LETTER_STATUSES.map((s) => (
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
                                    Offer ID
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Candidate
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Designation
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Offer date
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
                                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#616161]">
                                        <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#0078D4]" />
                                    </td>
                                </tr>
                            ) : offerLetters.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#616161]">
                                        No offer letters yet.{" "}
                                        <Link
                                            href="/admin-dashboard/offer-letter/new"
                                            className="font-semibold text-[#0078D4] hover:underline"
                                        >
                                            Create your first offer letter
                                        </Link>
                                    </td>
                                </tr>
                            ) : (
                                offerLetters.map((o) => (
                                    <tr key={o.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-[#0078D4]">
                                            <Link
                                                href={`/admin-dashboard/offer-letter/${o.id}`}
                                                className="hover:underline"
                                            >
                                                {o.offerNumber}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-semibold text-[#242424]">{o.candidateName}</p>
                                            {o.department ? (
                                                <p className="text-xs text-[#616161]">{o.department}</p>
                                            ) : null}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#242424]">{o.designation || "—"}</td>
                                        <td className="whitespace-nowrap px-4 py-3 text-sm text-[#616161]">
                                            {formatOfferLetterDate(o.offerDate)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <OfferLetterStatusBadge status={o.status} />
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => void handleDownload(o)}
                                                    disabled={downloadingId === o.id}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#0078D4] transition hover:bg-[#0078D4]/10 disabled:opacity-60"
                                                    title="Download PDF"
                                                    aria-label="Download PDF"
                                                >
                                                    {downloadingId === o.id ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Download className="h-4 w-4" />
                                                    )}
                                                </button>
                                                <Link
                                                    href={`/admin-dashboard/offer-letter/${o.id}`}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                    title="View"
                                                    aria-label="View"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Link>
                                                {(canWrite || isAdmin) && (
                                                    <Link
                                                        href={`/admin-dashboard/offer-letter/${o.id}/edit`}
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
                                                        onClick={() => void handleDelete(o)}
                                                        disabled={deletingId === o.id}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                                                        title="Delete"
                                                        aria-label="Delete"
                                                    >
                                                        {deletingId === o.id ? (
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

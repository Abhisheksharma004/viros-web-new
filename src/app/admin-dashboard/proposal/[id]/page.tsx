"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Loader2, Pencil, Trash2 } from "lucide-react";
import { downloadProposalPdf } from "@/lib/proposalPdfExport";
import ProposalContentView from "@/components/admin-dashboard/ProposalContentView";
import { type ProposalStatus } from "@/lib/proposalConstants";
import {
    formatInr,
    formatProposalDate,
    mapApiRow,
    proposalStatusStyles,
    type Proposal,
    type ProposalApiRow,
} from "@/lib/proposalUi";

function StatusBadge({ status }: { status: ProposalStatus }) {
    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${proposalStatusStyles(status)}`}>
            {status}
        </span>
    );
}

export default function ProposalDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = Number(params.id);

    const [proposal, setProposal] = useState<Proposal | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (!Number.isFinite(id) || id < 1) {
                setError("Invalid proposal id");
                setIsLoading(false);
                return;
            }

            const load = async () => {
                try {
                    const resp = await fetch(`/api/admin/proposals/${id}`, { cache: "no-store" });
                    const data = await resp.json().catch(() => ({}));
                    if (!resp.ok) {
                        throw new Error(typeof data.message === "string" ? data.message : "Failed to load proposal");
                    }
                    setProposal(mapApiRow((data.proposal ?? data) as ProposalApiRow));
                } catch (err) {
                    setError(err instanceof Error ? err.message : "Failed to load proposal");
                } finally {
                    setIsLoading(false);
                }
            };

            void load();
        }, 0);
        return () => clearTimeout(timer);
    }, [id]);

    const handleDownloadPdf = async () => {
        if (!proposal) return;
        setIsDownloading(true);
        try {
            await downloadProposalPdf(proposal);
        } catch (err) {
            alert(err instanceof Error ? err.message : "Unable to download PDF.");
        } finally {
            setIsDownloading(false);
        }
    };

    const handleDelete = async () => {
        if (!proposal) return;
        const ok = window.confirm(`Delete proposal “${proposal.proposalNumber}”? This cannot be undone.`);
        if (!ok) return;

        setIsDeleting(true);
        try {
            const resp = await fetch(`/api/admin/proposals/${id}`, { method: "DELETE" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            router.push("/admin-dashboard/proposal");
        } catch (err) {
            alert(err instanceof Error ? err.message : "Unable to delete proposal.");
        } finally {
            setIsDeleting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#0078D4]" />
            </div>
        );
    }

    if (!proposal) {
        return (
            <div className="space-y-3.5">
                <Link
                    href="/admin-dashboard/proposal"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0078D4] hover:underline"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    Back to proposals
                </Link>
                <p className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {error || "Proposal not found."}
                </p>
            </div>
        );
    }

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
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                Proposal
                            </span>
                            <StatusBadge status={proposal.status} />
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            {proposal.proposalNumber} — {proposal.projectTitle}
                        </h1>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Link
                            href="/admin-dashboard/proposal"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 sm:text-sm"
                        >
                            <ArrowLeft className="h-4 w-4" aria-hidden />
                            Back
                        </Link>
                        <button
                            type="button"
                            onClick={() => void handleDownloadPdf()}
                            disabled={isDownloading}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:opacity-60 sm:text-sm"
                        >
                            {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                            Download PDF
                        </button>
                        <Link
                            href={`/admin-dashboard/proposal/${id}/edit`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 sm:text-sm"
                        >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                        </Link>
                        <button
                            type="button"
                            onClick={() => void handleDelete()}
                            disabled={isDeleting}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300/30 bg-red-500/20 px-3.5 py-2 text-xs font-semibold text-red-100 transition hover:bg-red-500/30 disabled:opacity-60 sm:text-sm"
                        >
                            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                            Delete
                        </button>
                    </div>
                </div>
            </section>

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white p-5 shadow-sm">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Client</p>
                        <p className="mt-1 text-sm font-semibold text-[#242424]">{proposal.clientName}</p>
                    </div>
                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Proposed amount
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#0078D4]">{formatInr(proposal.proposedAmount)}</p>
                    </div>
                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Valid until
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#242424]">{formatProposalDate(proposal.validUntil)}</p>
                    </div>
                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Contact person
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#242424]">{proposal.clientContact || "—"}</p>
                    </div>
                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Phone</p>
                        <p className="mt-1 text-sm font-medium text-[#242424]">{proposal.clientPhone || "—"}</p>
                    </div>
                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Email</p>
                        <p className="mt-1 text-sm font-medium text-[#242424]">{proposal.clientEmail || "—"}</p>
                    </div>
                    {proposal.content ? (
                        <div className="rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/60 p-4 sm:col-span-2 lg:col-span-3">
                            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                Content
                            </p>
                            <ProposalContentView content={proposal.content} />
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

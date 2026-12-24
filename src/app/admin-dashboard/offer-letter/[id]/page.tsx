"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Loader2, Pencil, Trash2 } from "lucide-react";
import OfferLetterDocumentView from "@/components/admin-dashboard/OfferLetterDocumentView";
import { downloadOfferLetterPdf } from "@/lib/offerLetterPdfExport";
import { type OfferLetterStatus } from "@/lib/offerLetterConstants";
import {
    mapApiRow,
    offerLetterStatusStyles,
    type OfferLetter,
    type OfferLetterApiRow,
} from "@/lib/offerLetterUi";

function StatusBadge({ status }: { status: OfferLetterStatus }) {
    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${offerLetterStatusStyles(status)}`}
        >
            {status}
        </span>
    );
}

export default function OfferLetterDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = Number(params.id);

    const [offerLetter, setOfferLetter] = useState<OfferLetter | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (!Number.isFinite(id) || id < 1) {
                setError("Invalid offer letter id");
                setIsLoading(false);
                return;
            }

            const load = async () => {
                try {
                    const resp = await fetch(`/api/admin/offer-letters/${id}`, { cache: "no-store" });
                    const data = await resp.json().catch(() => ({}));
                    if (!resp.ok) {
                        throw new Error(typeof data.message === "string" ? data.message : "Failed to load offer letter");
                    }
                    setOfferLetter(mapApiRow((data.offer_letter ?? data) as OfferLetterApiRow));
                } catch (err) {
                    setError(err instanceof Error ? err.message : "Failed to load offer letter");
                } finally {
                    setIsLoading(false);
                }
            };

            void load();
        }, 0);
        return () => clearTimeout(timer);
    }, [id]);

    const handleDownloadPdf = async () => {
        if (!offerLetter) return;
        setIsDownloading(true);
        try {
            await downloadOfferLetterPdf(offerLetter);
        } catch (err) {
            alert(err instanceof Error ? err.message : "Unable to download PDF.");
        } finally {
            setIsDownloading(false);
        }
    };

    const handleDelete = async () => {
        if (!offerLetter) return;
        const ok = window.confirm(`Delete offer letter "${offerLetter.offerNumber}"? This cannot be undone.`);
        if (!ok) return;

        setIsDeleting(true);
        try {
            const resp = await fetch(`/api/admin/offer-letters/${id}`, { method: "DELETE" });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            router.push("/admin-dashboard/offer-letter");
        } catch (err) {
            alert(err instanceof Error ? err.message : "Unable to delete offer letter.");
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

    if (!offerLetter) {
        return (
            <div className="space-y-3.5">
                <Link
                    href="/admin-dashboard/offer-letter"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0078D4] hover:underline"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    Back to offer letters
                </Link>
                <p className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {error || "Offer letter not found."}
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
                                Offer Letter
                            </span>
                            <StatusBadge status={offerLetter.status} />
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            {offerLetter.offerNumber} — {offerLetter.candidateName}
                        </h1>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Link
                            href="/admin-dashboard/offer-letter"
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
                            href={`/admin-dashboard/offer-letter/${id}/edit`}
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

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-[#F5F5F7]/80 shadow-sm">
                <OfferLetterDocumentView offerLetter={offerLetter} />
            </div>
        </div>
    );
}

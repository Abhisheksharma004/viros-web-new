"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, FileText, Loader2 } from "lucide-react";
import ProposalFormFields from "@/components/admin-dashboard/ProposalFormFields";
import {
    EMPTY_PROPOSAL_FORM,
    formValuesToApiBody,
    mapApiRow,
    type ProposalApiRow,
    type ProposalFormValues,
} from "@/lib/proposalUi";

export default function NewProposalPage() {
    const router = useRouter();
    const [formValues, setFormValues] = useState<ProposalFormValues>(EMPTY_PROPOSAL_FORM);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!formValues.clientName.trim() || !formValues.projectTitle.trim()) return;

        setIsSubmitting(true);
        setError("");
        try {
            const resp = await fetch("/api/admin/proposals", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formValuesToApiBody(formValues)),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to create proposal");
            }
            const saved = mapApiRow((data.proposal ?? data) as ProposalApiRow);
            router.push(`/admin-dashboard/proposal/${saved.id}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to create proposal.");
        } finally {
            setIsSubmitting(false);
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
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-white/10 text-[#38bdf8]">
                            <FileText className="h-5 w-5" aria-hidden />
                        </div>
                        <div>
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                Project
                            </div>
                            <h1 className="mt-1 text-lg font-light tracking-tight text-white sm:text-xl">
                                New proposal
                            </h1>
                            <p className="mt-0.5 max-w-3xl text-xs text-slate-300">
                                Fill in client and project details. A proposal ID (e.g. VEP0626001) will be generated on save.
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/admin-dashboard/proposal"
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 sm:self-center sm:text-sm"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                        Back to proposals
                    </Link>
                </div>
            </section>

            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 bg-[#F5F5F7]/50 p-5 sm:p-6">
                    {error ? (
                        <p className="rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                            {error}
                        </p>
                    ) : null}

                    <ProposalFormFields values={formValues} onChange={setFormValues} />

                    <div className="flex flex-col-reverse gap-2.5 border-t border-gray-200/80 pt-5 sm:flex-row sm:justify-end">
                        <Link
                            href="/admin-dashboard/proposal"
                            className="inline-flex items-center justify-center rounded-full border border-gray-300 bg-white px-5 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0078D4] px-6 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:opacity-60 sm:text-sm"
                        >
                            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                            Create proposal
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

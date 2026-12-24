"use client";

import { useState, use, useEffect } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
    ArrowLeft,
    Send,
    MapPin,
    Briefcase,
    DollarSign,
    Share2,
    CheckCircle2,
    Sparkles,
    TrendingUp,
    HeartPulse,
    GraduationCap,
    Laptop,
    Check,
    Building2,
    Clock,
    Loader2
} from "lucide-react";
import Toast from "@/components/Toast";
import { JobOpening } from "@/data/careersData";

export default function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const [job, setJob] = useState<JobOpening | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const fetchJob = async () => {
            setIsLoading(true);
            try {
                const res = await fetch(`/api/careers/jobs/${resolvedParams.id}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.success && data.job) {
                        setJob(data.job);
                    } else {
                        setJob(null);
                    }
                } else {
                    setJob(null);
                }
            } catch (err) {
                console.error("Error fetching live job:", err);
                setJob(null);
            } finally {
                setIsLoading(false);
            }
        };
        fetchJob();
    }, [resolvedParams.id]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-[#06124f] animate-spin" />
                    <p className="text-sm font-medium text-slate-600">Loading job details...</p>
                </div>
            </div>
        );
    }

    if (!job) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-6 text-center">
                <div>
                    <h2 className="text-xl font-bold text-[#06124f]">Job Not Found</h2>
                    <p className="text-sm text-slate-500 mt-1 mb-4">This position may have been closed or removed.</p>
                    <Link href="/careers" className="px-4 py-2 bg-[#06124f] text-white rounded-lg text-xs font-semibold">
                        Back to all jobs
                    </Link>
                </div>
            </div>
        );
    }

    const handleShare = () => {
        if (typeof window !== "undefined") {
            navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            setToast({ message: "Job link copied to clipboard!", type: "success" });
        }
    };

    return (
        <div className="min-h-screen bg-[#F9F7F1] text-black pb-16 antialiased overflow-x-clip">
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

            {/* Deep Blue Surface Header Bar */}
            <div className="bg-[#04163b] text-white py-8 sm:py-12 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,120,212,0.28),transparent_55%)] pointer-events-none" />
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 relative z-10">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                        <div>
                            <Link
                                href="/careers"
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-normal text-white/75 hover:text-white transition-colors mb-3"
                            >
                                <ArrowLeft className="w-4 h-4" /> Back to Careers
                            </Link>
                            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white tracking-tight">
                                {job.title}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2 mt-3">
                                <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#0078D4]/25 text-[#38bdf8] border border-[#0078D4]/40">
                                    {job.department}
                                </span>
                                <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/90">
                                    {job.type}
                                </span>
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/90">
                                    <MapPin className="w-3.5 h-3.5 text-[#38bdf8]" /> {job.location}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:flex items-center gap-3 shrink-0">
                            <button
                                type="button"
                                onClick={handleShare}
                                className="min-h-[44px] px-4 sm:px-5 py-2.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <Share2 className="w-4 h-4 text-[#38bdf8]" />
                                {copied ? "Link Copied!" : "Share"}
                            </button>
                            <Link
                                href={`/careers/${job.id}/apply`}
                                className="min-h-[44px] px-5 sm:px-6 py-2.5 rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-2"
                            >
                                <Send className="w-4 h-4" />
                                Apply Now
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* FULL PAGE TWO-COLUMN LAYOUT */}
            <main className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-8 sm:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                    {/* LEFT COLUMN: ROLE SPECIFICATIONS & QUICK APPLY (4 COLS) */}
                    <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
                        {/* Highlights Card */}
                        <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-6">
                            <h2 className="text-base font-medium text-black mb-4 pb-3 border-b border-gray-100">
                                Job Snapshot
                            </h2>

                            <div className="space-y-3.5 text-xs sm:text-sm">
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Building2 className="w-4 h-4 text-slate-400" /> Department:
                                    </span>
                                    <span className="font-semibold text-slate-800 text-right">{job.department}</span>
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Clock className="w-4 h-4 text-slate-400" /> Employment:
                                    </span>
                                    <span className="font-semibold text-slate-800 text-right">{job.type}</span>
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <MapPin className="w-4 h-4 text-slate-400" /> Location:
                                    </span>
                                    <span className="font-semibold text-slate-800 text-right">{job.location}</span>
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Briefcase className="w-4 h-4 text-slate-400" /> Experience:
                                    </span>
                                    <span className="font-semibold text-slate-800 text-right">{job.experience}</span>
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <DollarSign className="w-4 h-4 text-slate-400" /> Compensation:
                                    </span>
                                    <span className="font-semibold text-slate-800 text-right">{job.salary}</span>
                                </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-gray-100">
                                <Link
                                    href={`/careers/${job.id}/apply`}
                                    className="w-full min-h-[44px] py-2.5 rounded-full text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                                >
                                    <Send className="w-4 h-4" />
                                    Apply for this Position
                                </Link>
                            </div>
                        </div>

                        {/* Quick Viros Perks Snapshot */}
                        <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-6 space-y-3">
                            <h3 className="text-sm font-medium text-black flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4 text-[#0078D4]" /> Why Work at Viros?
                            </h3>
                            <ul className="space-y-2.5 text-xs text-slate-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    <span>Work with Fortune 500 manufacturing & logistics enterprises.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    <span>Industry-recognized OEM certifications (Zebra, Honeywell).</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    <span>Comprehensive medical health insurance for you and your family.</span>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: DETAILED ROLE SPECIFICATIONS (8 COLS) */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* 1. Overview */}
                        <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-6 sm:p-8">
                            <h2 className="text-xs font-semibold text-[#0078D4] uppercase tracking-widest mb-3">
                                1. Role Overview
                            </h2>
                            <p className="text-[#262626] text-sm sm:text-base font-light leading-relaxed">
                                {job.summary}
                            </p>

                            {/* Tags */}
                            {job.tags.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-100">
                                    {job.tags.map((tag, idx) => (
                                        <span key={idx} className="px-3 py-1 rounded-full text-xs bg-[#F5F5F7] text-[#424242] font-medium">
                                            #{tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* 2. Responsibilities */}
                        <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-6 sm:p-8">
                            <h2 className="text-xs font-semibold text-[#0078D4] uppercase tracking-widest mb-4">
                                2. Key Responsibilities
                            </h2>
                            <ul className="space-y-3">
                                {job.responsibilities.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-3 text-sm sm:text-base font-light text-[#262626]">
                                        <Check className="w-5 h-5 text-[#0078D4] shrink-0 mt-0.5" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* 3. Requirements */}
                        <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-6 sm:p-8">
                            <h2 className="text-xs font-semibold text-[#0078D4] uppercase tracking-widest mb-4">
                                3. Candidate Requirements &amp; Qualifications
                            </h2>
                            <ul className="space-y-3">
                                {job.requirements.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-3 text-sm sm:text-base font-light text-[#262626]">
                                        <Check className="w-5 h-5 text-[#0078D4] shrink-0 mt-0.5" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* 4. Nice to have */}
                        {job.niceToHave.length > 0 && (
                            <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-6 sm:p-8">
                                <h2 className="text-xs font-semibold text-[#0078D4] uppercase tracking-widest mb-4">
                                    4. Preferred / Nice to Have
                                </h2>
                                <ul className="space-y-3">
                                    {job.niceToHave.map((item, idx) => (
                                        <li key={idx} className="flex items-start gap-3 text-sm sm:text-base font-light text-[#262626]">
                                            <Sparkles className="w-5 h-5 text-[#0078D4] shrink-0 mt-0.5" />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* 5. What We Offer */}
                        <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-6 sm:p-8">
                            <h2 className="text-xs font-semibold text-[#0078D4] uppercase tracking-widest mb-4">
                                5. What We Offer
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/60">
                                    <TrendingUp className="w-5 h-5 text-[#0078D4] mb-2" />
                                    <h4 className="font-medium text-sm text-black">Career Growth</h4>
                                    <p className="text-xs font-light text-[#424242] mt-1">Clear appraisal tracks and continuous advancement.</p>
                                </div>
                                <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/60">
                                    <HeartPulse className="w-5 h-5 text-[#0078D4] mb-2" />
                                    <h4 className="font-medium text-sm text-black">Health &amp; Wellness</h4>
                                    <p className="text-xs font-light text-[#424242] mt-1">Medical coverage for employees and family members.</p>
                                </div>
                                <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/60">
                                    <GraduationCap className="w-5 h-5 text-[#0078D4] mb-2" />
                                    <h4 className="font-medium text-sm text-black">OEM Certifications</h4>
                                    <p className="text-xs font-light text-[#424242] mt-1">Zebra, Honeywell &amp; barcode engineering training.</p>
                                </div>
                                <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/60">
                                    <Laptop className="w-5 h-5 text-[#0078D4] mb-2" />
                                    <h4 className="font-medium text-sm text-black">Workstation &amp; Lab Equipment</h4>
                                    <p className="text-xs font-light text-[#424242] mt-1">High-performance laptops, scanners, and testing labs.</p>
                                </div>
                            </div>
                        </div>

                        {/* Bottom Full Banner Apply */}
                        <div className="bg-[#04163b] text-white rounded-[16px] sm:rounded-[20px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.28),transparent_55%)] pointer-events-none" />
                            <div className="relative z-10">
                                <h3 className="text-lg sm:text-xl font-light text-white">
                                    Ready to apply for this role?
                                </h3>
                                <p className="text-xs sm:text-sm font-light text-white/75 mt-1">
                                    Submit your resume and contact details to get in touch with our HR team.
                                </p>
                            </div>
                            <Link
                                href={`/careers/${job.id}/apply`}
                                className="relative z-10 min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-full text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all shrink-0 flex items-center justify-center gap-2"
                            >
                                <Send className="w-4 h-4" />
                                Apply for this Position
                            </Link>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

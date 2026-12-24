"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
    Briefcase,
    Plus,
    Search,
    Pencil,
    Trash2,
    Eye,
    Check,
    X,
    ExternalLink,
    Building2,
    DollarSign,
    MapPin,
    GraduationCap,
    CheckCircle2,
    FileText,
    ListChecks,
    Loader2,
    RefreshCw,
    Users
} from "lucide-react";
import Toast from "@/components/Toast";
import { JobOpening } from "@/data/careersData";

export default function AdminJobPostPage() {
    const [jobs, setJobs] = useState<JobOpening[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedDepartment, setSelectedDepartment] = useState("All");
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Fetch jobs from database
    const loadJobs = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/careers/jobs");
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.jobs)) {
                    setJobs(data.jobs);
                } else {
                    setJobs([]);
                }
            }
        } catch (err) {
            console.error("Error loading jobs from DB:", err);
            setJobs([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadJobs();
        }, 0);
        return () => clearTimeout(timer);
    }, [loadJobs]);

    // Modal state
    const [modalMode, setModalMode] = useState<"add" | "edit" | "view" | null>(null);
    const [selectedJob, setSelectedJob] = useState<JobOpening | null>(null);

    // Form values
    const [formValues, setFormValues] = useState({
        title: "",
        department: "Engineering",
        location: "Noida / Delhi NCR (On-Site)",
        type: "Full-Time",
        experience: "2 - 5 Years",
        salary: "Competitive / Best in Industry",
        summary: "",
        tags: "",
        responsibilities: "",
        requirements: "",
    });

    const departments = ["All", "Engineering", "Software & IT", "Sales & Business", "Operations & Support"];

    // Stats
    const stats = useMemo(() => {
        return [
            { label: "Total Openings", value: jobs.length, tone: "text-gray-900" },
            { label: "Engineering Roles", value: jobs.filter(j => j.department === "Engineering" || j.department === "Software & IT").length, tone: "text-blue-600" },
            { label: "Sales & Support", value: jobs.filter(j => j.department === "Sales & Business" || j.department === "Operations & Support").length, tone: "text-purple-600" },
            { label: "Locations Covered", value: "Noida / NCR", tone: "text-green-600" },
        ];
    }, [jobs]);

    // Filtered
    const filteredJobs = useMemo(() => {
        return jobs.filter((job) => {
            const matchesDept = selectedDepartment === "All" || job.department === selectedDepartment;
            const matchesSearch = searchQuery === "" ||
                job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                job.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
                job.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

            return matchesDept && matchesSearch;
        });
    }, [jobs, selectedDepartment, searchQuery]);

    const openAddModal = () => {
        setSelectedJob(null);
        setFormValues({
            title: "",
            department: "Engineering",
            location: "Noida / Delhi NCR (On-Site)",
            type: "Full-Time",
            experience: "2 - 5 Years",
            salary: "Competitive / Best in Industry",
            summary: "",
            tags: "",
            responsibilities: "",
            requirements: "",
        });
        setModalMode("add");
    };

    const openEditModal = (job: JobOpening) => {
        setSelectedJob(job);
        setFormValues({
            title: job.title,
            department: job.department,
            location: job.location,
            type: job.type,
            experience: job.experience,
            salary: job.salary,
            summary: job.summary,
            tags: job.tags.join(", "),
            responsibilities: job.responsibilities.join("\n"),
            requirements: job.requirements.join("\n"),
        });
        setModalMode("edit");
    };

    const openViewModal = (job: JobOpening) => {
        setSelectedJob(job);
        setModalMode("view");
    };

    const handleSaveJob = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formValues.title.trim() || !formValues.summary.trim()) {
            setToast({ message: "Please fill required fields (Title & Summary).", type: "error" });
            return;
        }

        const formattedTags = formValues.tags.split(",").map(t => t.trim()).filter(Boolean);
        const formattedResponsibilities = formValues.responsibilities.split("\n").map(r => r.trim()).filter(Boolean);
        const formattedRequirements = formValues.requirements.split("\n").map(r => r.trim()).filter(Boolean);

        setIsSaving(true);
        try {
            if (modalMode === "edit" && selectedJob) {
                const res = await fetch(`/api/careers/jobs/${selectedJob.id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: formValues.title,
                        department: formValues.department,
                        location: formValues.location,
                        type: formValues.type,
                        experience: formValues.experience,
                        salary: formValues.salary,
                        summary: formValues.summary,
                        tags: formattedTags,
                        responsibilities: formattedResponsibilities,
                        requirements: formattedRequirements
                    })
                });
                if (res.ok) {
                    setToast({ message: `Job "${formValues.title}" updated in database!`, type: "success" });
                    await loadJobs();
                    setModalMode(null);
                } else {
                    setToast({ message: "Failed to update job.", type: "error" });
                }
            } else {
                const res = await fetch(`/api/careers/jobs`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: formValues.title,
                        department: formValues.department,
                        location: formValues.location,
                        type: formValues.type,
                        experience: formValues.experience,
                        salary: formValues.salary,
                        summary: formValues.summary,
                        tags: formattedTags,
                        responsibilities: formattedResponsibilities,
                        requirements: formattedRequirements
                    })
                });
                if (res.ok) {
                    setToast({ message: `New Job Post "${formValues.title}" saved to database!`, type: "success" });
                    await loadJobs();
                    setModalMode(null);
                } else {
                    setToast({ message: "Failed to create job in database.", type: "error" });
                }
            }
        } catch (error) {
            console.error("Error saving job:", error);
            setToast({ message: "Network error saving job.", type: "error" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteJob = async (job: JobOpening) => {
        if (window.confirm(`Delete job opening "${job.title}"? This cannot be undone.`)) {
            try {
                const res = await fetch(`/api/careers/jobs/${job.id}`, { method: "DELETE" });
                if (res.ok) {
                    setToast({ message: `Job "${job.title}" deleted from database.`, type: "success" });
                    await loadJobs();
                } else {
                    setToast({ message: "Failed to delete job.", type: "error" });
                }
            } catch (error) {
                console.error("Error deleting job:", error);
            }
        }
    };

    const inputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";
    const labelClass =
        "mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#616161]";

    const statCards = [
        {
            label: "Total Openings",
            value: stats[0].value,
            tone: "text-[#242424]",
            iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
            Icon: Briefcase,
        },
        {
            label: "Engineering Roles",
            value: stats[1].value,
            tone: "text-[#0078D4]",
            iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
            Icon: Building2,
        },
        {
            label: "Sales & Support",
            value: stats[2].value,
            tone: "text-purple-700",
            iconBg: "bg-purple-500/10 text-purple-600",
            Icon: Users,
        },
        {
            label: "Locations Covered",
            value: stats[3].value,
            tone: "text-emerald-700",
            iconBg: "bg-emerald-500/10 text-emerald-600",
            Icon: MapPin,
        },
    ];

    return (
        <div className="relative space-y-3.5 pb-6 sm:space-y-4">
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

            {/* HERO HEADER */}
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
                            <Briefcase className="h-3 w-3" aria-hidden />
                            Careers
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Careers & Job Openings
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Manage live career opportunities, role specifications, and public job postings.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => void loadJobs()}
                            disabled={isLoading}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-60 sm:text-sm cursor-pointer"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={openAddModal}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm cursor-pointer"
                        >
                            <Plus className="h-4 w-4" />
                            Add Job Post
                        </button>
                    </div>
                </div>
            </section>

            {/* STATS CARDS */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {statCards.map(({ label, value, tone, iconBg, Icon }) => (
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

            {/* JOBS TABLE & FILTERS */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold text-[#242424]">Published Openings</p>
                            <p className="mt-0.5 text-xs text-[#616161]">
                                {isLoading ? "Loading job postings…" : `Showing ${filteredJobs.length} opening(s).`}
                            </p>
                        </div>
                        <div className="relative w-full sm:max-w-xs">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="text"
                                placeholder="Search title, department, or skill..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {departments.map((dept) => (
                            <button
                                key={dept}
                                type="button"
                                onClick={() => setSelectedDepartment(dept)}
                                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                                    selectedDepartment === dept
                                        ? "bg-[#0078D4] text-white shadow-xs"
                                        : "bg-[#F5F5F7] text-[#616161] hover:bg-gray-200/80 hover:text-[#242424]"
                                }`}
                            >
                                {dept}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                        <thead className="border-b border-gray-200/80 bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Role & Summary
                                </th>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Department
                                </th>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Location & Mode
                                </th>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Experience
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredJobs.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#616161]">
                                        {isLoading ? (
                                            <span className="inline-flex items-center gap-2">
                                                <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                                                Loading jobs from database...
                                            </span>
                                        ) : (
                                            "No job postings found. Click 'Add Job Post' to create one."
                                        )}
                                    </td>
                                </tr>
                            ) : (
                                filteredJobs.map((job) => (
                                    <tr key={job.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="px-4 py-3">
                                            <div className="text-sm font-semibold text-[#242424]">{job.title}</div>
                                            <div className="mt-0.5 line-clamp-1 text-xs text-[#616161]">{job.summary}</div>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3">
                                            <span className="inline-flex items-center rounded-full bg-[#0078D4]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0078D4]">
                                                {job.department}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#616161]">
                                            <div className="font-medium text-[#242424]">{job.location}</div>
                                            <div className="text-[#616161]">{job.type}</div>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-[#242424]">
                                            {job.experience}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openViewModal(job)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] cursor-pointer"
                                                    title="View Job Details"
                                                    aria-label="View Job Details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(job)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] cursor-pointer"
                                                    title="Edit Job"
                                                    aria-label="Edit Job"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </button>
                                                <Link
                                                    href={`/careers/${job.id}`}
                                                    target="_blank"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                    title="Open on Live Site"
                                                    aria-label="Open on Live Site"
                                                >
                                                    <ExternalLink className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteJob(job)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50 cursor-pointer"
                                                    title="Delete Job"
                                                    aria-label="Delete Job"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL: VIEW / ADD / EDIT */}
            {modalMode && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setModalMode(null)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(92vh,820px)] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        {/* Header Banner */}
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        {modalMode === "view" ? "Role Overview" : "Job Posting"}
                                    </span>
                                    {modalMode === "view" && selectedJob && (
                                        <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#38bdf8]">
                                            {selectedJob.id}
                                        </span>
                                    )}
                                </div>
                                <h3 className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    {modalMode === "view" && (selectedJob?.title || "Job Details")}
                                    {modalMode === "add" && "Add New Job Opening"}
                                    {modalMode === "edit" && "Edit Job Opening"}
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-300">
                                    {modalMode === "view" && selectedJob ? (
                                        <>
                                            {selectedJob.department} •{" "}
                                            <span className="font-medium text-[#38bdf8]">
                                                {selectedJob.type} ({selectedJob.location})
                                            </span>
                                        </>
                                    ) : (
                                        "Configure public career opening requirements, compensation, and responsibilities."
                                    )}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalMode(null)}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* MODAL BODY */}
                        {modalMode === "view" && selectedJob ? (
                            <div className="flex min-h-0 flex-1 flex-col">
                                <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm text-[#242424]">
                                    {/* Summary Bar */}
                                    <div className="flex flex-col justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/80 p-3.5 sm:flex-row sm:items-center">
                                        <div className="flex flex-wrap items-center gap-3 text-xs">
                                            <div>
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Department
                                                </span>
                                                <span className="font-semibold text-[#0078D4]">{selectedJob.department}</span>
                                            </div>
                                            <div className="h-6 w-px bg-gray-300/80" />
                                            <div>
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Work Mode
                                                </span>
                                                <span className="font-semibold text-[#242424]">{selectedJob.type}</span>
                                            </div>
                                            <div className="h-6 w-px bg-gray-300/80" />
                                            <div>
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Experience
                                                </span>
                                                <span className="font-semibold text-[#242424]">{selectedJob.experience}</span>
                                            </div>
                                        </div>

                                        <Link
                                            href={`/careers/${selectedJob.id}`}
                                            target="_blank"
                                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#106ebe]"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5" />
                                            Open Live Page
                                        </Link>
                                    </div>

                                    {/* Section 1: Role Overview & Specifications */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <Briefcase className="h-3.5 w-3.5 text-[#0078D4]" />
                                            1. Role Overview & Specifications
                                        </h4>
                                        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                            <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Job Position Title
                                                </span>
                                                <span className="mt-0.5 block font-semibold text-[#242424]">
                                                    {selectedJob.title}
                                                </span>
                                            </div>
                                            <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Department
                                                </span>
                                                <span className="mt-0.5 block font-semibold text-[#0078D4]">
                                                    {selectedJob.department}
                                                </span>
                                            </div>
                                            <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Job Location
                                                </span>
                                                <span className="mt-0.5 block font-medium text-[#242424]">
                                                    {selectedJob.location}
                                                </span>
                                            </div>
                                            <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Employment Type
                                                </span>
                                                <span className="mt-0.5 block font-medium text-[#242424]">
                                                    {selectedJob.type}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section 2: Compensation & Experience */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <DollarSign className="h-3.5 w-3.5 text-[#0078D4]" />
                                            2. Compensation & Experience
                                        </h4>
                                        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                            <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Experience Required
                                                </span>
                                                <span className="mt-0.5 block font-semibold text-[#242424]">
                                                    {selectedJob.experience}
                                                </span>
                                            </div>
                                            <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Compensation / CTC
                                                </span>
                                                <span className="mt-0.5 block font-semibold text-[#04163b]">
                                                    {selectedJob.salary}
                                                </span>
                                            </div>
                                        </div>

                                        {selectedJob.tags && selectedJob.tags.length > 0 && (
                                            <div className="mt-3 rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 text-xs">
                                                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Keywords & Skill Tags
                                                </span>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {selectedJob.tags.map((tag, idx) => (
                                                        <span
                                                            key={idx}
                                                            className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 font-medium text-[#242424]"
                                                        >
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Section 3: Summary */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <FileText className="h-3.5 w-3.5 text-[#0078D4]" />
                                            3. Role Summary
                                        </h4>
                                        <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 text-xs leading-relaxed text-[#242424]">
                                            {selectedJob.summary}
                                        </div>
                                    </div>

                                    {/* Section 4: Responsibilities */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <ListChecks className="h-3.5 w-3.5 text-[#0078D4]" />
                                            4. Key Responsibilities
                                        </h4>
                                        <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5">
                                            <ul className="space-y-1.5 text-xs text-[#242424]">
                                                {selectedJob.responsibilities.map((r, i) => (
                                                    <li key={i} className="flex items-start gap-2">
                                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                        <span>{r}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* Section 5: Candidate Requirements */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <GraduationCap className="h-3.5 w-3.5 text-[#0078D4]" />
                                            5. Candidate Requirements & Qualifications
                                        </h4>
                                        <div className="rounded-[10px] border border-gray-200/80 bg-white p-3.5">
                                            <ul className="space-y-1.5 text-xs text-[#242424]">
                                                {selectedJob.requirements.map((req, i) => (
                                                    <li key={i} className="flex items-start gap-2">
                                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0078D4]" />
                                                        <span>{req}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>

                                {/* View Footer */}
                                <div className="flex shrink-0 justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(selectedJob)}
                                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] cursor-pointer sm:text-sm"
                                    >
                                        <Pencil className="h-3.5 w-3.5" /> Edit This Job
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setModalMode(null)}
                                        className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 cursor-pointer sm:text-sm"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleSaveJob} className="flex min-h-0 flex-1 flex-col">
                                <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm text-[#242424]">
                                    {/* Section 1: Basic Role Information */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <Briefcase className="h-3.5 w-3.5 text-[#0078D4]" />
                                            1. Basic Role Information
                                        </h4>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div className="sm:col-span-2">
                                                <label className={labelClass}>
                                                    Job Position Title <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="e.g. Senior AIDC Solutions Engineer"
                                                    value={formValues.title}
                                                    onChange={(e) => setFormValues({ ...formValues, title: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>

                                            <div>
                                                <label className={labelClass}>
                                                    Department <span className="text-red-500">*</span>
                                                </label>
                                                <select
                                                    value={formValues.department}
                                                    onChange={(e) => setFormValues({ ...formValues, department: e.target.value })}
                                                    className={inputClass}
                                                >
                                                    <option value="Engineering">Engineering</option>
                                                    <option value="Software & IT">Software & IT</option>
                                                    <option value="Sales & Business">Sales & Business</option>
                                                    <option value="Operations & Support">Operations & Support</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className={labelClass}>
                                                    Employment Type <span className="text-red-500">*</span>
                                                </label>
                                                <select
                                                    value={formValues.type}
                                                    onChange={(e) => setFormValues({ ...formValues, type: e.target.value })}
                                                    className={inputClass}
                                                >
                                                    <option value="Full-Time">Full-Time</option>
                                                    <option value="Hybrid">Hybrid</option>
                                                    <option value="Remote">Remote</option>
                                                    <option value="Contract">Contract</option>
                                                </select>
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className={labelClass}>Work Location</label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. Noida / Delhi NCR (On-Site)"
                                                    value={formValues.location}
                                                    onChange={(e) => setFormValues({ ...formValues, location: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section 2: Experience & Compensation */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <DollarSign className="h-3.5 w-3.5 text-[#0078D4]" />
                                            2. Experience & Compensation
                                        </h4>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div>
                                                <label className={labelClass}>Experience Required</label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. 2 - 5 Years"
                                                    value={formValues.experience}
                                                    onChange={(e) => setFormValues({ ...formValues, experience: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>

                                            <div>
                                                <label className={labelClass}>Compensation / CTC Info</label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. Competitive / 8 - 12 LPA"
                                                    value={formValues.salary}
                                                    onChange={(e) => setFormValues({ ...formValues, salary: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className={labelClass}>
                                                    Keywords & Skill Tags (Comma Separated)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="AIDC, Zebra, Barcode, RFID, Hardware, React"
                                                    value={formValues.tags}
                                                    onChange={(e) => setFormValues({ ...formValues, tags: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section 3: Job Description & Specifications */}
                                    <div>
                                        <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                            <FileText className="h-3.5 w-3.5 text-[#0078D4]" />
                                            3. Job Description & Specifications
                                        </h4>
                                        <div className="space-y-3">
                                            <div>
                                                <label className={labelClass}>
                                                    Role Summary <span className="text-red-500">*</span>
                                                </label>
                                                <textarea
                                                    rows={3}
                                                    required
                                                    placeholder="Short 2-line summary of role and core mission..."
                                                    value={formValues.summary}
                                                    onChange={(e) => setFormValues({ ...formValues, summary: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>

                                            <div>
                                                <label className={labelClass}>
                                                    Key Responsibilities (One per line)
                                                </label>
                                                <textarea
                                                    rows={3}
                                                    placeholder="Deploy barcode printing and scanning solutions&#10;Perform site inspection and device calibration"
                                                    value={formValues.responsibilities}
                                                    onChange={(e) => setFormValues({ ...formValues, responsibilities: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>

                                            <div>
                                                <label className={labelClass}>
                                                    Candidate Requirements & Qualifications (One per line)
                                                </label>
                                                <textarea
                                                    rows={3}
                                                    placeholder="B.Tech / Diploma in Electrical/CS&#10;2+ years in AIDC domain"
                                                    value={formValues.requirements}
                                                    onChange={(e) => setFormValues({ ...formValues, requirements: e.target.value })}
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Form Actions Footer */}
                                <div className="flex shrink-0 justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                                    <button
                                        type="button"
                                        onClick={() => setModalMode(null)}
                                        className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 cursor-pointer sm:text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSaving}
                                        className="inline-flex items-center gap-2 rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:opacity-50 cursor-pointer sm:text-sm"
                                    >
                                        {isSaving ? (
                                            <>
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                <span>Saving...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Check className="h-3.5 w-3.5" />
                                                <span>{modalMode === "add" ? "Save Job Opening" : "Update Job Opening"}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

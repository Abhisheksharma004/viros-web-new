"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
    Users,
    Search,
    Eye,
    X,
    FileText,
    ExternalLink,
    Briefcase,
    DollarSign,
    GraduationCap,
    Clock,
    Calendar,
    Award,
    Globe,
    Loader2,
    Send,
    RefreshCw,
    CheckCircle2
} from "lucide-react";
import Toast from "@/components/Toast";

type InterviewLevel = "Level 1" | "Level 2" | "Level 3";

const normalizeInterviewLevel = (level?: string): InterviewLevel => {
    if (level === "Level 2" || level === "Level 3") return level;
    return "Level 1";
};

interface CandidateApplication {
    id: string;
    jobId?: string;
    jobTitle?: string;
    role: string;
    department: string;
    fullName: string;
    email: string;
    phone: string;
    currentCity: string;
    readyToRelocate?: string;
    highestQualification: string;
    totalExperience?: string;
    experience: string;
    currentCompany?: string;
    currentDesignation?: string;
    keySkills?: string;
    currentCtc?: string;
    expectedCtc: string;
    noticePeriod: string;
    resumeLink: string;
    linkedinUrl?: string;
    portfolioUrl?: string;
    coverNote?: string;
    interviewLevel?: string;
    interviewDate?: string;
    interviewTime?: string;
    interviewMode?: string;
    interviewLink?: string;
    interviewNotes?: string;
    status: "new" | "reviewed" | "interview" | "shortlisted" | "rejected";
    appliedDate: string;
}

export default function AdminApplicationsPage() {
    const [applications, setApplications] = useState<CandidateApplication[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("all");
    const [selectedDepartment, setSelectedDepartment] = useState("All");
    const [selectedApp, setSelectedApp] = useState<CandidateApplication | null>(null);
    const [interviewModalApp, setInterviewModalApp] = useState<CandidateApplication | null>(null);
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmittingInterview, setIsSubmittingInterview] = useState(false);

    // Interview form state
    const [interviewForm, setInterviewForm] = useState({
        level: "Level 1" as "Level 1" | "Level 2" | "Level 3",
        date: "",
        time: "11:00",
        mode: "Online",
        link: "",
        notes: ""
    });

    const openInterviewModal = (app: CandidateApplication) => {
        // Tomorrow as default date in YYYY-MM-DD
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const defaultDate = tomorrow.toISOString().split("T")[0];

        setInterviewForm({
            level: normalizeInterviewLevel(app.interviewLevel),
            date: app.interviewDate || defaultDate,
            time: app.interviewTime || "11:00",
            mode: app.interviewMode || "Online",
            link: app.interviewLink || "",
            notes: app.interviewNotes || ""
        });
        setInterviewModalApp(app);
    };

    const handleScheduleInterviewSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!interviewModalApp) return;

        if (!interviewForm.date || !interviewForm.time) {
            setToast({ message: "Please select interview date and time.", type: "error" });
            return;
        }

        setIsSubmittingInterview(true);
        try {
            const res = await fetch(`/api/careers/applications/${interviewModalApp.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: "interview",
                    interviewLevel: interviewForm.level,
                    interviewDate: interviewForm.date,
                    interviewTime: interviewForm.time,
                    interviewMode: interviewForm.mode,
                    interviewLink: interviewForm.link,
                    interviewNotes: interviewForm.notes
                })
            });

            if (res.ok) {
                setApplications(prev => prev.map(a => a.id === interviewModalApp.id ? {
                    ...a,
                    status: "interview",
                    interviewLevel: interviewForm.level,
                    interviewDate: interviewForm.date,
                    interviewTime: interviewForm.time,
                    interviewMode: interviewForm.mode,
                    interviewLink: interviewForm.link,
                    interviewNotes: interviewForm.notes
                } : a));

                if (selectedApp && selectedApp.id === interviewModalApp.id) {
                    setSelectedApp(prev => prev ? {
                        ...prev,
                        status: "interview",
                        interviewLevel: interviewForm.level,
                        interviewDate: interviewForm.date,
                        interviewTime: interviewForm.time,
                        interviewMode: interviewForm.mode,
                        interviewLink: interviewForm.link,
                        interviewNotes: interviewForm.notes
                    } : null);
                }

                setToast({
                    message: `${interviewForm.level} interview scheduled for ${interviewModalApp.fullName} & invitation email sent!`,
                    type: "success"
                });
                setInterviewModalApp(null);
            } else {
                setToast({ message: "Failed to schedule interview in database.", type: "error" });
            }
        } catch (err) {
            console.error("Error scheduling interview:", err);
            setToast({ message: "Network error scheduling interview.", type: "error" });
        } finally {
            setIsSubmittingInterview(false);
        }
    };

    const loadApplications = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/careers/applications");
            if (res.ok) {
                const data = (await res.json()) as {
                    success?: boolean;
                    applications?: CandidateApplication[];
                };
                if (data.success && Array.isArray(data.applications)) {
                    const formatted = data.applications.map((app) => ({
                        ...app,
                        role: app.jobTitle || app.role || "General Application",
                        experience: app.totalExperience || app.experience || "N/A"
                    }));
                    setApplications(formatted);
                }
            }
        } catch (err) {
            console.error("Error loading applications:", err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadApplications();
        }, 0);
        return () => clearTimeout(timer);
    }, [loadApplications]);

    const departments = ["All", "Engineering", "Software & IT", "Sales & Business", "Operations & Support", "General Talent Pool"];

    const stats = useMemo(() => {
        return [
            { label: "Total Applications", value: applications.length, tone: "text-gray-900" },
            { label: "New Submissions", value: applications.filter(a => a.status === "new").length, tone: "text-blue-600" },
            { label: "Interview Stage", value: applications.filter(a => a.status === "interview").length, tone: "text-amber-600" },
            { label: "Shortlisted", value: applications.filter(a => a.status === "shortlisted").length, tone: "text-green-600" },
        ];
    }, [applications]);

    const filteredApplications = useMemo(() => {
        return applications.filter((app) => {
            const matchesStatus = selectedStatus === "all" || app.status === selectedStatus;
            const matchesDept = selectedDepartment === "All" || app.department === selectedDepartment;
            const matchesSearch = searchQuery === "" ||
                app.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                app.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                app.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
                app.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (app.keySkills && app.keySkills.toLowerCase().includes(searchQuery.toLowerCase()));

            return matchesStatus && matchesDept && matchesSearch;
        });
    }, [applications, selectedStatus, selectedDepartment, searchQuery]);

    const handleUpdateStatus = async (id: string, newStatus: CandidateApplication["status"]) => {
        try {
            const res = await fetch(`/api/careers/applications/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus })
            });

            if (res.ok) {
                setApplications(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
                if (selectedApp && selectedApp.id === id) {
                    setSelectedApp(prev => prev ? { ...prev, status: newStatus } : null);
                }
                const emailNotified = ["shortlisted", "rejected", "interview"].includes(newStatus);
                setToast({
                    message: `Status updated to ${newStatus.toUpperCase()}${emailNotified ? " & candidate notified via email" : ""}!`,
                    type: "success"
                });
            } else {
                setToast({ message: "Failed to update status in database.", type: "error" });
            }
        } catch (error) {
            console.error("Error updating status:", error);
            setToast({ message: "Network error updating status.", type: "error" });
        }
    };

    const getStatusBadge = (status: CandidateApplication["status"]) => {
        switch (status) {
            case "new":
                return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-blue-50 text-blue-800 ring-1 ring-blue-600/15">New</span>;
            case "reviewed":
                return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-purple-50 text-purple-800 ring-1 ring-purple-600/15">Reviewed</span>;
            case "interview":
                return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-amber-50 text-amber-800 ring-1 ring-amber-600/15">Interview</span>;
            case "shortlisted":
                return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-green-50 text-green-800 ring-1 ring-green-600/15">Shortlisted</span>;
            case "rejected":
                return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-rose-50 text-rose-800 ring-1 ring-rose-600/15">Rejected</span>;
            default:
                return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-gray-50 text-gray-800 ring-1 ring-gray-600/15">Unknown</span>;
        }
    };

    const inputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";
    const selectClass =
        "rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-[#242424] outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";

    const statCards = [
        {
            label: "Total Applications",
            value: stats[0].value,
            tone: "text-[#242424]",
            iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
            Icon: Users,
        },
        {
            label: "New Submissions",
            value: stats[1].value,
            tone: "text-[#0078D4]",
            iconBg: "bg-[#0078D4]/10 text-[#0078D4]",
            Icon: Clock,
        },
        {
            label: "Interview Stage",
            value: stats[2].value,
            tone: "text-amber-700",
            iconBg: "bg-amber-500/10 text-amber-600",
            Icon: Calendar,
        },
        {
            label: "Shortlisted",
            value: stats[3].value,
            tone: "text-emerald-700",
            iconBg: "bg-emerald-500/10 text-emerald-600",
            Icon: CheckCircle2,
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
                            <Users className="h-3 w-3" aria-hidden />
                            Careers
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Job Applications & Candidates
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Review candidate profiles, resumes, qualifications, and manage interview rounds.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => void loadApplications()}
                            disabled={isLoading}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-60 sm:text-sm cursor-pointer"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        <Link
                            href="/admin-dashboard/careers/job-post"
                            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                        >
                            <Briefcase className="h-3.5 w-3.5" />
                            Manage Job Posts
                        </Link>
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

            {/* CANDIDATES TABLE & FILTERS */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <p className="text-sm font-semibold text-[#242424]">Candidate Pipeline</p>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading applications…" : `Showing ${filteredApplications.length} application(s).`}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="text"
                                placeholder="Search name, email, role, skill..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                            />
                        </div>

                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className={selectClass}
                        >
                            <option value="all">All Stages</option>
                            <option value="new">New</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="interview">Interview</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="rejected">Rejected</option>
                        </select>

                        <select
                            value={selectedDepartment}
                            onChange={(e) => setSelectedDepartment(e.target.value)}
                            className={selectClass}
                        >
                            {departments.map((d) => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                        <thead className="border-b border-gray-200/80 bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Candidate
                                </th>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Position Applied
                                </th>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Experience & CTC
                                </th>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Status
                                </th>
                                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Applied Date
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredApplications.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#616161]">
                                        {isLoading ? (
                                            <span className="inline-flex items-center gap-2">
                                                <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                                                Loading applications from database...
                                            </span>
                                        ) : (
                                            "No job applications found matching your criteria."
                                        )}
                                    </td>
                                </tr>
                            ) : (
                                filteredApplications.map((app) => (
                                    <tr key={app.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="px-4 py-3">
                                            <div className="text-sm font-semibold text-[#242424]">{app.fullName}</div>
                                            <div className="text-xs text-[#616161]">{app.email} • {app.phone}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-sm font-medium text-[#242424]">{app.role}</div>
                                            <span className="text-[11px] text-[#616161]">{app.department}</span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#616161]">
                                            <div className="font-semibold text-[#242424]">{app.experience}</div>
                                            <div className="mt-0.5 text-[#616161]">Exp: {app.expectedCtc}</div>
                                            <div className="text-gray-400">{app.currentCity}</div>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3">
                                            {app.status === "interview" ? (
                                                <div className="space-y-1">
                                                    <div>
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
                                                            <Calendar className="h-3 w-3 text-amber-600" />
                                                            Interview ({app.interviewLevel || "Level 1"})
                                                        </span>
                                                    </div>
                                                    {app.interviewDate ? (
                                                        <div className="text-xs">
                                                            <div className="flex items-center gap-1 font-semibold text-[#242424]">
                                                                <Clock className="h-3 w-3 text-amber-600" />
                                                                {app.interviewDate} {app.interviewTime ? `• ${app.interviewTime}` : ""}
                                                            </div>
                                                            {app.interviewMode && (
                                                                <span className="mt-0.5 inline-block rounded border border-amber-200 bg-amber-100/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                                                    {app.interviewMode}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="text-[11px] text-gray-400">Date pending</div>
                                                    )}
                                                </div>
                                            ) : (
                                                getStatusBadge(app.status)
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#616161]">
                                            {app.appliedDate}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right">
                                            <div className="inline-flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openInterviewModal(app)}
                                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition cursor-pointer ${
                                                        app.status === "interview"
                                                            ? "bg-amber-100 text-amber-800 ring-1 ring-amber-400/50"
                                                            : "text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                                                    }`}
                                                    title="Schedule Interview"
                                                    aria-label="Schedule Interview"
                                                >
                                                    <Calendar className="h-4 w-4" />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedApp(app)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4] cursor-pointer"
                                                    title="View Full Profile"
                                                    aria-label="View Full Profile"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>

                                                <a
                                                    href={app.resumeLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-emerald-700 transition hover:bg-emerald-50"
                                                    title="Open Resume Link"
                                                    aria-label="Open Resume Link"
                                                >
                                                    <FileText className="h-4 w-4" />
                                                </a>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FULL DETAIL VIEW MODAL */}
            {selectedApp && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setSelectedApp(null)}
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
                                        Candidate Profile
                                    </span>
                                    <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#38bdf8]">
                                        ID #{selectedApp.id}
                                    </span>
                                </div>
                                <h3 className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    {selectedApp.fullName}
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-300">
                                    {selectedApp.role} • <span className="font-medium text-[#38bdf8]">{selectedApp.department}</span>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedApp(null)}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 text-sm text-[#242424]">
                            {/* Summary Bar & Quick Actions */}
                            <div className="flex flex-col justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/80 p-3.5 sm:flex-row sm:items-center">
                                <div className="flex flex-wrap items-center gap-3 text-xs">
                                    <div>
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Applied Date
                                        </span>
                                        <span className="font-semibold text-[#242424]">{selectedApp.appliedDate || "Recently"}</span>
                                    </div>
                                    <div className="h-6 w-px bg-gray-300/80" />
                                    <div>
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Current Stage
                                        </span>
                                        <div className="mt-0.5">{getStatusBadge(selectedApp.status)}</div>
                                    </div>
                                    {selectedApp.interviewLevel && (
                                        <>
                                            <div className="h-6 w-px bg-gray-300/80" />
                                            <div>
                                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    Scheduled Round
                                                </span>
                                                <span className="font-semibold text-amber-800">
                                                    {selectedApp.interviewLevel} ({selectedApp.interviewDate || "TBD"})
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openInterviewModal(selectedApp)}
                                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-xs transition cursor-pointer ${
                                            selectedApp.status === "interview"
                                                ? "bg-amber-600 text-white hover:bg-amber-700"
                                                : "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                        }`}
                                    >
                                        <Calendar className="h-3.5 w-3.5" />
                                        {selectedApp.status === "interview" ? "Reschedule / Change Round" : "Schedule Interview"}
                                    </button>
                                    <a
                                        href={selectedApp.resumeLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                                    >
                                        <FileText className="h-3.5 w-3.5" />
                                        Open Resume PDF
                                        <ExternalLink className="h-3 w-3" />
                                    </a>
                                </div>
                            </div>

                            {/* Section 1: Contact & Location */}
                            <div>
                                <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                    <Users className="h-3.5 w-3.5 text-[#0078D4]" />
                                    1. Contact & Location Information
                                </h4>
                                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Email Address
                                        </span>
                                        <a href={`mailto:${selectedApp.email}`} className="mt-0.5 block truncate font-semibold text-[#0078D4] hover:underline">
                                            {selectedApp.email}
                                        </a>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Phone / WhatsApp
                                        </span>
                                        <a href={`tel:${selectedApp.phone}`} className="mt-0.5 block font-mono font-semibold text-[#242424] hover:text-[#0078D4]">
                                            {selectedApp.phone}
                                        </a>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Current City & State
                                        </span>
                                        <span className="mt-0.5 block font-medium text-[#242424]">{selectedApp.currentCity || "N/A"}</span>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Relocation Preference
                                        </span>
                                        <span className="mt-0.5 block font-medium text-[#242424]">{selectedApp.readyToRelocate || "Yes"}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Section 2: Experience & Qualifications */}
                            <div>
                                <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                    <GraduationCap className="h-3.5 w-3.5 text-[#0078D4]" />
                                    2. Professional & Academic Qualifications
                                </h4>
                                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Highest Qualification
                                        </span>
                                        <span className="mt-0.5 block font-semibold text-[#242424]">{selectedApp.highestQualification || "Graduate"}</span>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Total Work Experience
                                        </span>
                                        <span className="mt-0.5 block font-semibold text-[#242424]">{selectedApp.experience || selectedApp.totalExperience || "N/A"}</span>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Current Employer
                                        </span>
                                        <span className="mt-0.5 block font-medium text-[#242424]">{selectedApp.currentCompany || "N/A"}</span>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Current Role / Designation
                                        </span>
                                        <span className="mt-0.5 block font-medium text-[#242424]">{selectedApp.currentDesignation || "N/A"}</span>
                                    </div>
                                </div>

                                {selectedApp.keySkills && (
                                    <div className="mt-3 rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3 text-xs">
                                        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Key Skills & Technologies
                                        </span>
                                        <div className="flex flex-wrap gap-1.5">
                                            {selectedApp.keySkills.split(",").map((sk, idx) => (
                                                <span key={idx} className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 font-medium text-[#242424]">
                                                    {sk.trim()}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Section 3: Compensation & Notice Period */}
                            <div>
                                <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                    <DollarSign className="h-3.5 w-3.5 text-[#0078D4]" />
                                    3. Compensation & Availability
                                </h4>
                                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Current Annual CTC
                                        </span>
                                        <span className="mt-0.5 block font-semibold text-[#242424]">{selectedApp.currentCtc || "N/A"}</span>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Expected Annual CTC
                                        </span>
                                        <span className="mt-0.5 block font-semibold text-[#04163b]">{selectedApp.expectedCtc || "N/A"}</span>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-white p-3">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Notice Period
                                        </span>
                                        <span className="mt-0.5 block font-semibold text-emerald-700">{selectedApp.noticePeriod || "Immediate"}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Section 4: Cloud Resume & External Profiles */}
                            <div>
                                <h4 className="mb-2.5 flex items-center gap-1.5 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                    <Globe className="h-3.5 w-3.5 text-[#0078D4]" />
                                    4. Profiles & Links
                                </h4>
                                <div className="flex flex-wrap gap-2 text-xs">
                                    <a
                                        href={selectedApp.resumeLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 font-semibold text-emerald-800 transition hover:bg-emerald-100"
                                    >
                                        <FileText className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>Candidate Resume Link</span>
                                        <ExternalLink className="h-3 w-3 text-emerald-500" />
                                    </a>

                                    {selectedApp.linkedinUrl && (
                                        <a
                                            href={selectedApp.linkedinUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 rounded-full border border-[#0078D4]/25 bg-[#0078D4]/10 px-3.5 py-1.5 font-semibold text-[#0078D4] transition hover:bg-[#0078D4]/15"
                                        >
                                            <Globe className="h-3.5 w-3.5" />
                                            <span>LinkedIn Profile</span>
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    )}

                                    {selectedApp.portfolioUrl && (
                                        <a
                                            href={selectedApp.portfolioUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 font-semibold text-purple-800 transition hover:bg-purple-100"
                                        >
                                            <Award className="h-3.5 w-3.5 text-purple-600" />
                                            <span>Portfolio / GitHub</span>
                                            <ExternalLink className="h-3 w-3 text-purple-500" />
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Section 5: Cover Note */}
                            {selectedApp.coverNote && (
                                <div>
                                    <h4 className="mb-2 border-b border-gray-200/80 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                        5. Candidate Cover Note
                                    </h4>
                                    <div className="whitespace-pre-line rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 text-xs leading-relaxed text-[#242424]">
                                        {selectedApp.coverNote}
                                    </div>
                                </div>
                            )}

                            {/* Section 6: Recruitment Stage Pipeline Update */}
                            <div className="space-y-2.5 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-4">
                                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Update Recruitment Stage
                                </span>
                                <div className="flex flex-wrap gap-2">
                                    {(["new", "reviewed", "shortlisted", "rejected"] as const).map((st) => (
                                        <button
                                            key={st}
                                            type="button"
                                            onClick={() => handleUpdateStatus(selectedApp.id, st)}
                                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                                selectedApp.status === st
                                                    ? "bg-[#0078D4] text-white shadow-xs"
                                                    : "border border-gray-300 bg-white text-[#242424] hover:bg-gray-50"
                                            }`}
                                        >
                                            {st.toUpperCase()}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex shrink-0 justify-end border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={() => setSelectedApp(null)}
                                className="rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] cursor-pointer sm:text-sm"
                            >
                                Close Details
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* INTERVIEW SCHEDULE POPUP MODAL */}
            {interviewModalApp && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isSubmittingInterview) setInterviewModalApp(null);
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(92vh,820px)] w-full max-w-xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        {/* Modal Header */}
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-white/10 text-[#38bdf8]">
                                    <Calendar className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Interview Schedule
                                    </p>
                                    <h3 className="text-lg font-light tracking-tight text-white">
                                        Schedule Candidate Interview
                                    </h3>
                                    <p className="truncate text-xs text-slate-300">
                                        {interviewModalApp.fullName} • <span className="font-medium text-[#38bdf8]">{interviewModalApp.role}</span>
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInterviewModalApp(null)}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Modal Form Body */}
                        <form onSubmit={handleScheduleInterviewSubmit} className="flex min-h-0 flex-1 flex-col">
                            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm text-[#242424]">
                                {/* Candidate Summary Header */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/80 p-3 text-xs">
                                    <div>
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Candidate Email
                                        </span>
                                        <span className="font-semibold text-[#242424]">{interviewModalApp.email}</span>
                                    </div>
                                    <div>
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Phone
                                        </span>
                                        <span className="font-mono font-semibold text-[#242424]">{interviewModalApp.phone}</span>
                                    </div>
                                    <div>
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Experience
                                        </span>
                                        <span className="font-semibold text-[#242424]">{interviewModalApp.experience}</span>
                                    </div>
                                </div>

                                {/* 1. Interview Level Selection */}
                                <div>
                                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        1. Select Interview Level / Round (1 to 3) <span className="text-red-500">*</span>
                                    </label>
                                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                        {([
                                            { id: "Level 1", title: "Level 1", subtitle: "Initial Tech Screening / HR" },
                                            { id: "Level 2", title: "Level 2", subtitle: "Domain & Deep Tech Assessment" },
                                            { id: "Level 3", title: "Level 3", subtitle: "Final Leadership / Management" },
                                        ] as const).map((lvl) => (
                                            <button
                                                key={lvl.id}
                                                type="button"
                                                onClick={() => setInterviewForm(prev => ({ ...prev, level: lvl.id }))}
                                                className={`rounded-[10px] border p-3 text-left transition cursor-pointer ${
                                                    interviewForm.level === lvl.id
                                                        ? "border-[#0078D4] bg-[#0078D4]/5 ring-2 ring-[#0078D4]/15"
                                                        : "border-gray-200 bg-white text-[#616161] hover:bg-[#F5F5F7]"
                                                }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className={`text-xs font-semibold ${interviewForm.level === lvl.id ? "text-[#0078D4]" : "text-[#242424]"}`}>
                                                        {lvl.title}
                                                    </span>
                                                    {interviewForm.level === lvl.id && (
                                                        <span className="h-2 w-2 rounded-full bg-[#0078D4]" />
                                                    )}
                                                </div>
                                                <p className="mt-1 text-[11px] leading-tight text-[#616161]">{lvl.subtitle}</p>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* 2. Date and Time Selection */}
                                <div>
                                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        2. Date & Time <span className="text-red-500">*</span>
                                    </label>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <span className="mb-1 block text-[11px] font-medium text-[#616161]">Interview Date</span>
                                            <input
                                                type="date"
                                                required
                                                value={interviewForm.date}
                                                onChange={(e) => setInterviewForm(prev => ({ ...prev, date: e.target.value }))}
                                                className={inputClass}
                                            />
                                        </div>
                                        <div>
                                            <span className="mb-1 block text-[11px] font-medium text-[#616161]">Interview Time (IST)</span>
                                            <input
                                                type="time"
                                                required
                                                value={interviewForm.time}
                                                onChange={(e) => setInterviewForm(prev => ({ ...prev, time: e.target.value }))}
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* 3. Interview Format & Meeting Link */}
                                <div>
                                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        3. Mode & Meeting URL / Location
                                    </label>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="sm:col-span-1">
                                            <span className="mb-1 block text-[11px] font-medium text-[#616161]">Format</span>
                                            <select
                                                value={interviewForm.mode}
                                                onChange={(e) => setInterviewForm(prev => ({ ...prev, mode: e.target.value }))}
                                                className={`w-full ${inputClass}`}
                                            >
                                                <option value="Online">Online</option>
                                                <option value="Offline">Offline</option>
                                            </select>
                                        </div>
                                        <div className="sm:col-span-2">
                                            <span className="mb-1 block text-[11px] font-medium text-[#616161]">
                                                {interviewForm.mode === "Online" ? "Meeting Link (e.g. Google Meet / Zoom URL)" : "Office Address / Room Location"}
                                            </span>
                                            <input
                                                type="text"
                                                placeholder={interviewForm.mode === "Online" ? "e.g. https://meet.google.com/abc-defg-hij" : "e.g. Viros HQ Office, Sector 62, Noida (Lab 2)"}
                                                value={interviewForm.link}
                                                onChange={(e) => setInterviewForm(prev => ({ ...prev, link: e.target.value }))}
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* 4. Notes & Guidelines for Candidate */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        4. Instructions / Notes for Candidate
                                    </label>
                                    <textarea
                                        rows={3}
                                        placeholder="Enter topics to prepare, technical prerequisites, interviewer name, or custom instructions for the candidate..."
                                        value={interviewForm.notes}
                                        onChange={(e) => setInterviewForm(prev => ({ ...prev, notes: e.target.value }))}
                                        className={`${inputClass} resize-none`}
                                    />
                                    <p className="mt-1 text-[11px] text-[#616161]">
                                        This note will be formatted and included in the candidate&apos;s interview invitation email.
                                    </p>
                                </div>
                            </div>

                            {/* Modal Footer Buttons */}
                            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                                <button
                                    type="button"
                                    onClick={() => setInterviewModalApp(null)}
                                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 cursor-pointer sm:text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmittingInterview}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:opacity-50 cursor-pointer sm:text-sm"
                                >
                                    {isSubmittingInterview ? (
                                        <>
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            Scheduling & Sending Invite...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="h-3.5 w-3.5" />
                                            Schedule & Send Email Invite
                                        </>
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

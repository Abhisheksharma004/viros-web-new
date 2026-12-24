"use client";

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    Briefcase,
    MapPin,
    Search,
    Sparkles,
    TrendingUp,
    HeartPulse,
    GraduationCap,
    X,
    Building2,
    Laptop,
    Users,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { JobOpening } from "@/data/careersData";

const PERKS = [
    {
        icon: TrendingUp,
        title: "Career Growth",
        description: "Clear progression paths, merit appraisals, and mentorship to grow into leadership roles.",
    },
    {
        icon: Sparkles,
        title: "Modern Tech Stack",
        description: "Work on advanced AIDC devices, Machine Vision, AI defect detection, and modern cloud systems.",
    },
    {
        icon: HeartPulse,
        title: "Health & Wellbeing",
        description: "Medical insurance coverage for you and your family along with comprehensive health support.",
    },
    {
        icon: GraduationCap,
        title: "Sponsored Certifications",
        description: "Company-sponsored technical training and OEM certifications across Zebra, Honeywell, Cisco, and Dell.",
    },
    {
        icon: Laptop,
        title: "Quality Work Equipment",
        description: "High-performance laptops, dual-monitor workstations, and dedicated testing hardware labs.",
    },
];

const EVENT_GALLERY = [
    { src: "/event/4.jpeg", caption: "VIROS Leadership & Team Gathering" },
    { src: "/event/4.jpg", caption: "Annual Celebration & Rewards" },
    { src: "/event/1.jpeg", caption: "Team VIROS Engineering & Sales" },
    { src: "/event/3.jpeg", caption: "Team Collaboration Session" },
    { src: "/event/6.jpeg", caption: "Company Event Highlight" },
    { src: "/event/7.jpeg", caption: "Workshop & Training Moments" },
    { src: "/event/8.jpeg", caption: "Team Milestones" },
    { src: "/event/5.jpeg", caption: "Celebrations at VIROS" },
];

const HIRING_STEPS = [
    { step: "01", title: "Apply Online", description: "Submit your profile or resume for open positions." },
    { step: "02", title: "Initial Screen", description: "A quick introductory call to discuss background and fit." },
    { step: "03", title: "Technical Round", description: "Hands-on discussion on domain skills and problem solving." },
    { step: "04", title: "Culture & Team", description: "Meet leadership and align with team culture." },
    { step: "05", title: "Offer & Welcome", description: "Receive your offer letter and join the VIROS team." },
];

const FAQS = [
    {
        q: "What is the work culture like at Viros Entrepreneurs?",
        a: "We foster a collaborative, transparent, and problem-solving environment where team members have the autonomy to make meaningful impacts across enterprise IT and AIDC deployments.",
    },
    {
        q: "Where is the office located?",
        a: "Our corporate headquarters and solution testing lab are located in Badarpur, Delhi NCR.",
    },
    {
        q: "Does Viros hire freshers and interns?",
        a: "Yes, we actively recruit fresh graduates and interns for engineering, field support, sales, and software roles with strong full-time conversion opportunities.",
    },
    {
        q: "How soon can I expect a response after applying?",
        a: "Our talent acquisition team typically reviews applications and contacts shortlisted candidates within 2 to 3 business days.",
    },
];

const HERO_STATS = [
    { value: "500+", label: "Enterprise Clients" },
    { value: "1000+", label: "Deployments" },
    { value: "100%", label: "YoY Innovation" },
    { value: "4.9 / 5", label: "Team Satisfaction" },
];

export default function CareersPage() {
    const [isVisible, setIsVisible] = useState(false);
    const [jobs, setJobs] = useState<JobOpening[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedDepartment, setSelectedDepartment] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");
    const [galleryIdx, setGalleryIdx] = useState<number | null>(null);
    const [openFaqIndices, setOpenFaqIndices] = useState<number[]>([0]);

    useEffect(() => {
        setIsVisible(true);

        const fetchLiveJobs = async () => {
            setIsLoading(true);
            try {
                const res = await fetch("/api/careers/jobs?active=true");
                if (res.ok) {
                    const data = await res.json();
                    if (data.success && Array.isArray(data.jobs)) {
                        setJobs(data.jobs);
                    } else {
                        setJobs([]);
                    }
                }
            } catch (err) {
                console.error("Could not fetch live jobs:", err);
                setJobs([]);
            } finally {
                setIsLoading(false);
            }
        };
        fetchLiveJobs();
    }, []);

    useEffect(() => {
        if (galleryIdx === null) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setGalleryIdx(null);
            } else if (e.key === "ArrowRight") {
                setGalleryIdx((prev) => (prev === null ? null : (prev + 1) % EVENT_GALLERY.length));
            } else if (e.key === "ArrowLeft") {
                setGalleryIdx((prev) =>
                    prev === null ? null : (prev - 1 + EVENT_GALLERY.length) % EVENT_GALLERY.length
                );
            }
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [galleryIdx]);

    const departments = useMemo(() => {
        const set = new Set(jobs.map((j) => j.department).filter(Boolean));
        return ["All", ...Array.from(set)];
    }, [jobs]);

    const filteredJobs = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return jobs.filter((job) => {
            const matchesDept = selectedDepartment === "All" || job.department === selectedDepartment;
            const tags = Array.isArray(job.tags) ? job.tags : [];
            const matchesSearch =
                !q ||
                job.title.toLowerCase().includes(q) ||
                (job.summary || "").toLowerCase().includes(q) ||
                tags.some((t) => t.toLowerCase().includes(q));
            return matchesDept && matchesSearch;
        });
    }, [jobs, selectedDepartment, searchQuery]);

    const toggleFaq = (idx: number) => {
        setOpenFaqIndices((prev) =>
            prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
        );
    };

    return (
        <div className="min-h-screen bg-white text-black antialiased overflow-x-clip">
            {/* Deep Blue Surface Hero Split */}
            <section className="relative bg-[#04163b] text-white py-12 sm:py-16 lg:py-24 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
                <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div
                        className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 transition-all duration-700 ${
                            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                        }`}
                    >
                        {/* Left Editorial Copy */}
                        <div className="lg:col-span-6">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-3">
                                Careers at VIROS
                            </span>

                            <h1 className="text-3xl sm:text-5xl lg:text-[54px] xl:text-[62px] font-light text-white leading-[1.06] tracking-tight mb-4 sm:mb-5">
                                Shape the future of enterprise automation &amp; AIDC
                            </h1>

                            <p className="text-sm sm:text-lg lg:text-xl font-light text-white/80 leading-relaxed max-w-2xl mb-7 sm:mb-8">
                                At VIROS Entrepreneurs, ambitious engineers, infrastructure specialists, and account leaders build mission-critical barcode, RFID, server, and software solutions across India.
                            </p>

                            <div className="flex flex-col xs:flex-row sm:flex-wrap items-stretch xs:items-center gap-3 sm:gap-5">
                                <a
                                    href="#open-positions"
                                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all text-center"
                                >
                                    Explore Open Roles
                                </a>
                                <Link
                                    href="/careers/apply"
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                                >
                                    <span>Drop Your Resume</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>

                        {/* Right Frosted Team Showcase Image */}
                        <div className="lg:col-span-6">
                            <div className="rounded-[18px] sm:rounded-[22px] bg-white/[0.05] backdrop-blur-md border border-white/15 p-2.5 sm:p-3.5 shadow-2xl">
                                <div className="relative aspect-[16/10] w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-[#041b44]">
                                    <Image
                                        src="/event/1.jpeg"
                                        alt="VIROS Entrepreneurs Team"
                                        fill
                                        priority
                                        unoptimized
                                        sizes="(max-width: 1023px) 100vw, 50vw"
                                        className="object-cover object-top"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/60 via-transparent to-transparent pointer-events-none" />
                                    <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#04163b]/85 backdrop-blur-md border border-white/15 text-white text-xs font-medium">
                                        <Users className="w-4 h-4 text-[#38bdf8]" />
                                        <span>Growing Together in Delhi NCR &amp; Pan-India</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Warm Cream Stats Strip */}
            <section className="py-10 sm:py-16 bg-[#F9F7F1] border-b border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
                        {HERO_STATS.map((stat) => (
                            <div
                                key={stat.label}
                                className="bg-white rounded-[16px] sm:rounded-[20px] p-4 sm:p-7 border border-gray-200/70 flex flex-col justify-between"
                            >
                                <div className="text-2xl sm:text-4xl lg:text-5xl font-light text-[#0078D4] mb-1.5 sm:mb-2">
                                    {stat.value}
                                </div>
                                <div className="text-xs sm:text-sm font-medium text-[#262626]">
                                    {stat.label}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Why Join Us / Benefits (Zero-Orphan Grid) */}
            <section className="py-12 sm:py-20 lg:py-24 bg-white">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2.5">
                        <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                            Benefits &amp; Culture
                        </span>
                        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                            Why you&apos;ll love working here
                        </h2>
                        <p className="text-sm sm:text-lg font-light text-[#424242]">
                            We provide the environment, modern hardware, and OEM training you need to do your best work.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-4 sm:gap-6">
                        {PERKS.map((perk, idx) => {
                            const Icon = perk.icon;
                            const smSpan = idx === 4 ? "sm:col-span-6" : "sm:col-span-3";
                            const lgSpan = idx < 3 ? "lg:col-span-2" : "lg:col-span-3";
                            return (
                                <div
                                    key={perk.title}
                                    className={`bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-5 sm:p-7 border border-gray-200/60 hover:border-[#0078D4]/30 transition-colors flex flex-col justify-between ${smSpan} ${lgSpan}`}
                                >
                                    <div>
                                        <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center mb-4">
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <h3 className="text-lg sm:text-xl font-medium text-black mb-2">
                                            {perk.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                                            {perk.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Open Positions / Job Listings */}
            <section id="open-positions" className="py-12 sm:py-20 lg:py-24 bg-[#F9F7F1] border-y border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-7 sm:space-y-9">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
                        <div className="space-y-1.5">
                            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                                Current Opportunities
                            </span>
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                                Open Positions
                            </h2>
                            <p className="text-xs sm:text-sm text-[#424242]">
                                {filteredJobs.length} {filteredJobs.length === 1 ? "role" : "roles"} available
                            </p>
                        </div>

                        {/* Search Pill */}
                        <div className="relative w-full md:w-80">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#616161]" />
                            <input
                                type="text"
                                placeholder="Search roles, skills..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-9 py-2.5 bg-white border border-gray-200 rounded-full text-sm focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    aria-label="Clear role search"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#616161] hover:text-black cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Department Filter Pills */}
                    {departments.length > 1 && (
                        <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1 bg-white border border-gray-200/80 rounded-full">
                            {departments.map((dept) => (
                                <button
                                    key={dept}
                                    type="button"
                                    onClick={() => setSelectedDepartment(dept)}
                                    className={`px-4 py-1.5 min-h-[34px] rounded-full text-xs sm:text-sm font-normal whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                                        selectedDepartment === dept
                                            ? "bg-[#0078D4] text-white font-medium"
                                            : "text-[#424242] hover:text-black hover:bg-[#F5F5F7]"
                                    }`}
                                >
                                    {dept}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Job Cards List */}
                    {isLoading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="bg-white rounded-[18px] p-6 animate-pulse space-y-3 border border-gray-200/70">
                                    <div className="h-4 bg-gray-200 rounded w-32" />
                                    <div className="h-6 bg-gray-200 rounded w-1/2" />
                                    <div className="h-4 bg-gray-100 rounded w-2/3" />
                                </div>
                            ))}
                        </div>
                    ) : filteredJobs.length > 0 ? (
                        <div className="space-y-4">
                            {filteredJobs.map((job) => (
                                <div
                                    key={job.id}
                                    className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-5 sm:p-7 hover:border-[#0078D4]/45 hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-5"
                                >
                                    <div className="max-w-2xl space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#0078D4]/10 text-[#0078D4]">
                                                {job.department}
                                            </span>
                                            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#F5F5F7] text-[#424242]">
                                                {job.type}
                                            </span>
                                        </div>
                                        <h3 className="text-lg sm:text-xl font-medium text-black">
                                            {job.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-[#424242] line-clamp-2 leading-relaxed">
                                            {job.summary}
                                        </p>
                                        <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#616161]">
                                            <span className="inline-flex items-center gap-1.5">
                                                <MapPin className="w-3.5 h-3.5 text-[#0078D4]" /> {job.location}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5">
                                                <Briefcase className="w-3.5 h-3.5 text-[#0078D4]" /> {job.experience}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100">
                                        <Link
                                            href={`/careers/${job.id}`}
                                            className="inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-full text-xs sm:text-sm font-medium text-[#1a1a1a] bg-[#F5F5F7] hover:bg-gray-200 transition-colors"
                                        >
                                            View Details
                                        </Link>
                                        <Link
                                            href={`/careers/${job.id}/apply`}
                                            className="inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all"
                                        >
                                            Apply Now
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-white rounded-[20px] border border-gray-200/80 p-6 space-y-2.5">
                            <Building2 className="w-10 h-10 text-[#0078D4]/40 mx-auto" />
                            <h3 className="text-lg font-medium text-black">No open positions found</h3>
                            <p className="text-xs sm:text-sm text-[#616161] max-w-md mx-auto">
                                There are currently no active postings matching your filter criteria. You can drop your resume in our general talent pool below.
                            </p>
                            {(searchQuery || selectedDepartment !== "All") && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedDepartment("All");
                                        setSearchQuery("");
                                    }}
                                    className="mt-2 px-5 py-2 rounded-full bg-[#F5F5F7] hover:bg-gray-200 text-xs font-medium text-black cursor-pointer transition-colors"
                                >
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    )}

                    {/* General Talent Pool Deep-Blue Banner */}
                    <div className="bg-[#04163b] text-white rounded-[16px] sm:rounded-[20px] p-6 sm:p-9 lg:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.28),transparent_55%)] pointer-events-none" />
                        <div className="relative z-10 max-w-2xl">
                            <h3 className="text-lg sm:text-2xl font-light text-white">
                                Don&apos;t see a matching position?
                            </h3>
                            <p className="text-xs sm:text-sm font-light text-white/75 mt-1.5 leading-relaxed">
                                Send us your resume for future opportunities across engineering, hardware support, sales, and software. We&apos;ll reach out when a suitable role opens.
                            </p>
                        </div>
                        <Link
                            href="/careers/apply"
                            className="relative z-10 inline-flex items-center justify-center min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all shrink-0"
                        >
                            Drop Your Resume
                        </Link>
                    </div>
                </div>
            </section>

            {/* Our Hiring Process (Zero-Orphan Grid) */}
            <section className="py-12 sm:py-20 lg:py-24 bg-white">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2.5">
                        <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                            How We Hire
                        </span>
                        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                            Our Hiring Process
                        </h2>
                        <p className="text-sm sm:text-lg font-light text-[#424242]">
                            A straightforward and transparent 5-step journey from application to onboarding.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-6 xl:grid-cols-5 gap-4 sm:gap-5">
                        {HIRING_STEPS.map((item, idx) => {
                            const smSpan = idx === 4 ? "sm:col-span-6" : "sm:col-span-3";
                            const lgSpan = idx < 3 ? "lg:col-span-2" : "lg:col-span-3";
                            return (
                                <div
                                    key={item.step}
                                    className={`p-5 sm:p-6 rounded-[16px] sm:rounded-[20px] bg-[#F5F5F7] border border-gray-200/60 flex flex-col justify-between ${smSpan} ${lgSpan} xl:col-span-1`}
                                >
                                    <div>
                                        <span className="text-2xl sm:text-3xl font-light text-[#0078D4] block mb-2.5">
                                            {item.step}
                                        </span>
                                        <h3 className="text-base sm:text-lg font-medium text-black mb-1.5">
                                            {item.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Life at VIROS Photo Gallery */}
            <section className="py-12 sm:py-20 lg:py-24 bg-[#F9F7F1] border-y border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2.5">
                        <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                            Workplace &amp; Events
                        </span>
                        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                            Life at VIROS
                        </h2>
                        <p className="text-sm sm:text-lg font-light text-[#424242]">
                            Moments from our team summits, technical workshops, and annual celebrations.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                        {EVENT_GALLERY.map((item, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => setGalleryIdx(idx)}
                                className="group relative aspect-[4/3] w-full rounded-[14px] sm:rounded-[18px] overflow-hidden cursor-pointer border border-gray-200/80 bg-[#041b44] text-left focus:outline-none"
                            >
                                <Image
                                    src={item.src}
                                    alt={item.caption}
                                    fill
                                    unoptimized
                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                    sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                                    <span className="text-xs text-white font-medium line-clamp-1">
                                        {item.caption}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* Surface Style FAQs */}
            <section className="py-12 sm:py-20 lg:py-24 bg-white">
                <div className="max-w-4xl mx-auto px-4 sm:px-8 lg:px-10">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-5 sm:pb-8 border-b border-gray-200">
                        <h2 className="text-2xl sm:text-[32px] font-light text-black">
                            Frequently asked questions
                        </h2>
                        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-[#0078D4]">
                            <button
                                type="button"
                                onClick={() => setOpenFaqIndices(FAQS.map((_, i) => i))}
                                className="min-h-[40px] inline-flex items-center hover:underline cursor-pointer"
                            >
                                Expand all +
                            </button>
                            <span className="text-gray-300">|</span>
                            <button
                                type="button"
                                onClick={() => setOpenFaqIndices([])}
                                className="min-h-[40px] inline-flex items-center hover:underline cursor-pointer"
                            >
                                Collapse all &mdash;
                            </button>
                        </div>
                    </div>

                    <div className="divide-y divide-gray-200 border-b border-gray-200">
                        {FAQS.map((faq, idx) => {
                            const isOpen = openFaqIndices.includes(idx);
                            return (
                                <div key={idx} className="py-4 sm:py-5">
                                    <button
                                        type="button"
                                        onClick={() => toggleFaq(idx)}
                                        className="w-full min-h-[44px] flex items-center justify-between gap-4 sm:gap-6 text-left cursor-pointer group"
                                    >
                                        <span className="text-base sm:text-xl font-normal text-black group-hover:text-[#0078D4] transition-colors leading-snug">
                                            {faq.q}
                                        </span>
                                        <span className="text-2xl font-light text-[#424242] shrink-0">
                                            {isOpen ? "\u2212" : "+"}
                                        </span>
                                    </button>
                                    {isOpen && (
                                        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base font-light text-[#424242] leading-relaxed pr-2 sm:pr-8">
                                            {faq.a}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Light-Mode Surface Gallery Modal */}
            {galleryIdx !== null && EVENT_GALLERY[galleryIdx] && (
                <div
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#04163b]/65 backdrop-blur-xs p-0 sm:p-4"
                    onClick={() => setGalleryIdx(null)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-white rounded-t-2xl sm:rounded-[20px] shadow-2xl border border-gray-200 max-w-4xl w-full max-h-[92dvh] flex flex-col overflow-hidden animate-slideUp"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="h-[3px] w-full bg-[#0078D4] shrink-0" />
                        <div className="px-4 sm:px-6 py-3.5 bg-[#F5F5F7] border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
                            <span className="text-sm font-medium text-black truncate">
                                {EVENT_GALLERY[galleryIdx].caption}
                            </span>
                            <button
                                type="button"
                                onClick={() => setGalleryIdx(null)}
                                aria-label="Close photo"
                                className="p-1.5 min-w-[36px] min-h-[36px] rounded-full text-[#616161] hover:text-black hover:bg-gray-200/70 flex items-center justify-center cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 sm:p-6 bg-white flex-1 overflow-y-auto">
                            <div className="relative w-full h-[260px] sm:h-[420px] md:h-[500px] rounded-[14px] bg-[#F5F5F7] overflow-hidden">
                                <Image
                                    src={EVENT_GALLERY[galleryIdx].src}
                                    alt={EVENT_GALLERY[galleryIdx].caption}
                                    fill
                                    unoptimized
                                    className="object-contain"
                                    priority
                                />
                            </div>
                        </div>

                        <div className="px-4 sm:px-6 py-3 bg-[#F5F5F7] border-t border-gray-200 flex items-center justify-between gap-3 shrink-0">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setGalleryIdx(
                                            (galleryIdx - 1 + EVENT_GALLERY.length) % EVENT_GALLERY.length
                                        )
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-full bg-white border border-gray-200 hover:border-[#0078D4] text-xs font-medium text-[#1a1a1a] cursor-pointer"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    <span>Prev</span>
                                </button>
                                <span className="text-xs text-[#616161]">
                                    {galleryIdx + 1} / {EVENT_GALLERY.length}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setGalleryIdx((galleryIdx + 1) % EVENT_GALLERY.length)
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-full bg-white border border-gray-200 hover:border-[#0078D4] text-xs font-medium text-[#1a1a1a] cursor-pointer"
                                >
                                    <span>Next</span>
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => setGalleryIdx(null)}
                                className="px-5 py-1.5 min-h-[36px] rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

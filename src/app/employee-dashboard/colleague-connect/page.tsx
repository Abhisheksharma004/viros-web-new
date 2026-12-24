"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Building2,
    Check,
    Copy,
    Filter,
    Grid,
    List,
    Mail,
    MapPin,
    Phone,
    RefreshCw,
    Search,
    UserCheck,
    Users,
} from "lucide-react";

type Colleague = {
    id: number;
    employeeId: string;
    fullName: string;
    officialEmail: string;
    officialMobile: string;
    department: string;
    designation: string;
    employeeStatus: string;
    workLocation: string;
    profilePhotoUrl?: string;
};

export default function ColleagueConnectPage() {
    const [colleagues, setColleagues] = useState<Colleague[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedDepartment, setSelectedDepartment] = useState<string>("ALL");
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const fetchColleagues = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch("/api/employee/colleagues", { cache: "no-store" });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.message || "Failed to load colleagues directory");
            }
            const data = await res.json();
            setColleagues(data.colleagues || []);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Error fetching colleagues";
            setError(msg);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void fetchColleagues();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [fetchColleagues]);

    const departments = useMemo(() => {
        const set = new Set<string>();
        for (const c of colleagues) {
            if (c.department && c.department.trim()) {
                set.add(c.department.trim());
            }
        }
        return Array.from(set).sort();
    }, [colleagues]);

    const filteredColleagues = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return colleagues.filter((c) => {
            const matchesDept =
                selectedDepartment === "ALL" ||
                c.department.toLowerCase() === selectedDepartment.toLowerCase();

            if (!matchesDept) return false;
            if (!query) return true;

            return (
                c.fullName.toLowerCase().includes(query) ||
                c.officialEmail.toLowerCase().includes(query) ||
                c.officialMobile.toLowerCase().includes(query) ||
                c.department.toLowerCase().includes(query) ||
                c.designation.toLowerCase().includes(query) ||
                c.workLocation.toLowerCase().includes(query)
            );
        });
    }, [colleagues, searchQuery, selectedDepartment]);

    const stats = useMemo(() => {
        const total = colleagues.length;
        const deptsCount = departments.length;
        const withEmail = colleagues.filter((c) => Boolean(c.officialEmail)).length;
        const withMobile = colleagues.filter((c) => Boolean(c.officialMobile)).length;

        return { total, deptsCount, withEmail, withMobile };
    }, [colleagues, departments]);

    const handleCopy = (text: string, key: string) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => {
            setCopiedKey(null);
        }, 2000);
    };

    const getInitials = (name: string) => {
        const clean = name.trim();
        if (!clean) return "E";
        const parts = clean.split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return clean.substring(0, 2).toUpperCase();
    };

    return (
        <div className="w-full min-w-0 space-y-2.5 sm:space-y-3">
            {/* Dark Navy Fluent Hero Header */}
            <header className="relative overflow-hidden rounded-[10px] bg-[#04163b] text-white px-3.5 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,120,212,0.34),transparent_60%)]" />
                <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            <Users className="w-3 h-3" aria-hidden />
                            Team Directory
                        </div>
                        <h1 className="mt-1.5 text-lg sm:text-xl font-bold tracking-tight text-white">
                            Colleague Connect
                        </h1>
                        <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                            Access official email addresses and mobile numbers of active team members.
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                        <button
                            type="button"
                            onClick={() => void fetchColleagues()}
                            disabled={loading}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm touch-manipulation transition active:scale-[0.98] disabled:opacity-50"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
                            Refresh Directory
                        </button>
                    </div>
                </div>
            </header>

            {/* Stats Overview Grid */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
                <div className="flex flex-col justify-between rounded-[8px] border border-gray-200/80 bg-white p-2.5 sm:p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Total Colleagues
                        </p>
                        <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                            <Users className="w-4 h-4" aria-hidden />
                        </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold text-[#1a1a1a] mt-2 tabular-nums">{stats.total}</p>
                </div>

                <div className="flex flex-col justify-between rounded-[8px] border border-gray-200/80 bg-white p-2.5 sm:p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Departments
                        </p>
                        <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#04163b]/10 text-[#04163b]">
                            <Building2 className="w-4 h-4" aria-hidden />
                        </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold text-[#1a1a1a] mt-2 tabular-nums">{stats.deptsCount}</p>
                </div>

                <div className="flex flex-col justify-between rounded-[8px] border border-gray-200/80 bg-white p-2.5 sm:p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Official Email
                        </p>
                        <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-emerald-50 text-emerald-700">
                            <Mail className="w-4 h-4" aria-hidden />
                        </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold text-[#1a1a1a] mt-2 tabular-nums">{stats.withEmail}</p>
                </div>

                <div className="flex flex-col justify-between rounded-[8px] border border-gray-200/80 bg-white p-2.5 sm:p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Mobile Number
                        </p>
                        <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-amber-50 text-amber-700">
                            <Phone className="w-4 h-4" aria-hidden />
                        </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold text-[#1a1a1a] mt-2 tabular-nums">{stats.withMobile}</p>
                </div>
            </div>

            {/* Search & Filter Toolbar */}
            <div className="rounded-[8px] border border-gray-200/80 bg-white p-2.5 sm:p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-2.5">
                {/* Search Bar Input */}
                <div className="relative w-full sm:flex-1 sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#616161]" aria-hidden />
                    <input
                        type="text"
                        placeholder="Search by name, email, phone, designation..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-10 w-full rounded-[6px] border border-gray-200 bg-white pl-9 pr-14 text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#0078D4] hover:text-[#106ebe]"
                        >
                            Clear
                        </button>
                    )}
                </div>

                {/* Filter Dropdown & View Mode Buttons */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="flex items-center gap-2 rounded-[6px] border border-gray-200 bg-white px-3 h-10 flex-1 sm:flex-none focus-within:border-[#0078D4] focus-within:ring-2 focus-within:ring-[#0078D4]/20">
                        <Filter className="w-3.5 h-3.5 text-[#0078D4] shrink-0" aria-hidden />
                        <select
                            value={selectedDepartment}
                            onChange={(e) => setSelectedDepartment(e.target.value)}
                            className="w-full sm:w-auto bg-transparent text-xs sm:text-sm font-semibold text-[#262626] focus:outline-none cursor-pointer pr-1 truncate"
                        >
                            <option value="ALL">All Departments ({colleagues.length})</option>
                            {departments.map((dept) => (
                                <option key={dept} value={dept}>
                                    {dept}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Grid / List View Toggle */}
                    <div className="flex items-center rounded-[6px] border border-gray-200 bg-[#F5F5F7] p-1 shrink-0">
                        <button
                            type="button"
                            onClick={() => setViewMode("grid")}
                            className={`inline-flex items-center justify-center p-1.5 sm:px-2.5 sm:py-1.5 rounded-[6px] text-xs font-semibold transition-all touch-manipulation active:scale-95 ${
                                viewMode === "grid"
                                    ? "bg-[#0078D4] text-white shadow-xs"
                                    : "text-[#616161] hover:text-[#1a1a1a]"
                            }`}
                            title="Grid View"
                            aria-label="Grid View"
                        >
                            <Grid className="w-4 h-4" aria-hidden />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("list")}
                            className={`inline-flex items-center justify-center p-1.5 sm:px-2.5 sm:py-1.5 rounded-[6px] text-xs font-semibold transition-all touch-manipulation active:scale-95 ${
                                viewMode === "list"
                                    ? "bg-[#0078D4] text-white shadow-xs"
                                    : "text-[#616161] hover:text-[#1a1a1a]"
                            }`}
                            title="List View"
                            aria-label="List View"
                        >
                            <List className="w-4 h-4" aria-hidden />
                        </button>
                    </div>
                </div>
            </div>

            {/* Error Banner */}
            {error && (
                <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-red-700 text-xs sm:text-sm font-medium flex items-center justify-between gap-3">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => void fetchColleagues()}
                        className="font-semibold text-red-700 hover:underline shrink-0"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Loading Skeleton */}
            {loading && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div
                            key={n}
                            className="rounded-[8px] border border-gray-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] animate-pulse space-y-3"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-[6px] bg-gray-200 shrink-0" />
                                <div className="space-y-1.5 flex-1">
                                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                                </div>
                            </div>
                            <div className="space-y-2 pt-2 border-t border-gray-100">
                                <div className="h-9 bg-[#F5F5F7] rounded-[6px] w-full" />
                                <div className="h-9 bg-[#F5F5F7] rounded-[6px] w-full" />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Empty State */}
            {!loading && filteredColleagues.length === 0 && (
                <div className="rounded-[8px] border border-gray-200/80 bg-white p-8 sm:p-12 text-center shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <Users className="w-10 h-10 sm:w-11 sm:h-11 text-gray-300 mx-auto mb-3" aria-hidden />
                    <h3 className="text-base sm:text-lg font-bold text-[#1a1a1a]">No Colleagues Found</h3>
                    <p className="text-[#616161] text-xs sm:text-sm mt-1 max-w-md mx-auto">
                        {searchQuery || selectedDepartment !== "ALL"
                            ? "No team members matched your search criteria. Try adjusting your search term or department filter."
                            : "No active colleagues are currently listed."}
                    </p>
                </div>
            )}

            {/* Main Content */}
            {!loading && filteredColleagues.length > 0 && (
                <>
                    {/* GRID VIEW */}
                    {viewMode === "grid" && (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
                            {filteredColleagues.map((colleague) => {
                                const emailKey = `grid-email-${colleague.id}`;
                                const phoneKey = `grid-phone-${colleague.id}`;

                                return (
                                    <div
                                        key={colleague.id}
                                        className="group rounded-[8px] border border-gray-200/80 bg-white p-3 sm:p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] touch-manipulation transition hover:border-[#0078D4]/40 flex flex-col justify-between"
                                    >
                                        <div>
                                            {/* Header Info */}
                                            <div className="flex items-start gap-3">
                                                <div className="w-10 h-10 rounded-[6px] bg-[#04163b] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0 overflow-hidden">
                                                    {colleague.profilePhotoUrl ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            src={colleague.profilePhotoUrl}
                                                            alt={colleague.fullName}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        getInitials(colleague.fullName)
                                                    )}
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <h3 className="font-bold text-[#1a1a1a] text-sm sm:text-base group-hover:text-[#0078D4] transition-colors truncate">
                                                            {colleague.fullName}
                                                        </h3>
                                                        <span className="inline-flex shrink-0 items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                            <UserCheck className="w-3 h-3" aria-hidden /> Active
                                                        </span>
                                                    </div>
                                                    <p className="text-xs font-semibold text-[#0078D4] mt-0.5 truncate">
                                                        {colleague.designation || "Team Member"}
                                                    </p>
                                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#616161]">
                                                        <span className="inline-flex items-center gap-1 truncate">
                                                            <Building2 className="w-3.5 h-3.5 text-[#616161] shrink-0" aria-hidden />
                                                            <span className="truncate">{colleague.department || "General"}</span>
                                                        </span>
                                                        {colleague.workLocation ? (
                                                            <span className="inline-flex items-center gap-1 truncate">
                                                                <MapPin className="w-3 h-3 text-[#616161] shrink-0" aria-hidden />
                                                                <span className="truncate">{colleague.workLocation}</span>
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Contact Buttons / Detail Cards */}
                                        <div className="mt-3.5 pt-3 border-t border-gray-100 space-y-2">
                                            {/* Official Email */}
                                            <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#F5F5F7]/80 rounded-[6px] border border-gray-200/60">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <Mail className="w-3.5 h-3.5 text-[#0078D4] shrink-0" aria-hidden />
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#616161]">Official Email</p>
                                                        {colleague.officialEmail ? (
                                                            <a
                                                                href={`mailto:${colleague.officialEmail}`}
                                                                className="text-xs font-semibold text-[#1a1a1a] hover:text-[#0078D4] hover:underline truncate block"
                                                            >
                                                                {colleague.officialEmail}
                                                            </a>
                                                        ) : (
                                                            <span className="text-xs text-gray-400 italic">Not Provided</span>
                                                        )}
                                                    </div>
                                                </div>
                                                {colleague.officialEmail && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(colleague.officialEmail, emailKey)}
                                                        className="p-1.5 text-[#616161] hover:text-[#0078D4] hover:bg-white rounded-[6px] touch-manipulation active:scale-95 transition-all"
                                                        title="Copy Email"
                                                    >
                                                        {copiedKey === emailKey ? (
                                                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>
                                                )}
                                            </div>

                                            {/* Mobile Number */}
                                            <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#F5F5F7]/80 rounded-[6px] border border-gray-200/60">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden />
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#616161]">Mobile Number</p>
                                                        {colleague.officialMobile ? (
                                                            <a
                                                                href={`tel:${colleague.officialMobile}`}
                                                                className="text-xs font-semibold text-[#1a1a1a] hover:text-emerald-700 hover:underline truncate block"
                                                            >
                                                                {colleague.officialMobile}
                                                            </a>
                                                        ) : (
                                                            <span className="text-xs text-gray-400 italic">Not Provided</span>
                                                        )}
                                                    </div>
                                                </div>
                                                {colleague.officialMobile && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(colleague.officialMobile, phoneKey)}
                                                        className="p-1.5 text-[#616161] hover:text-emerald-700 hover:bg-white rounded-[6px] touch-manipulation active:scale-95 transition-all"
                                                        title="Copy Mobile"
                                                    >
                                                        {copiedKey === phoneKey ? (
                                                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* LIST / TABLE VIEW */}
                    {viewMode === "list" && (
                        <>
                            {/* Mobile List Cards */}
                            <div className="space-y-2.5 md:hidden">
                                {filteredColleagues.map((colleague) => {
                                    const emailKey = `mob-email-${colleague.id}`;
                                    const phoneKey = `mob-phone-${colleague.id}`;
                                    return (
                                        <div
                                            key={colleague.id}
                                            className="rounded-[8px] border border-gray-200/80 bg-white p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-2.5"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-[6px] bg-[#04163b] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                                    {colleague.profilePhotoUrl ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            src={colleague.profilePhotoUrl}
                                                            alt={colleague.fullName}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        getInitials(colleague.fullName)
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-bold text-sm text-[#1a1a1a] truncate">{colleague.fullName}</p>
                                                    <p className="text-xs text-[#0078D4] font-semibold truncate">
                                                        {colleague.designation} · {colleague.department}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                                                {colleague.officialEmail && (
                                                    <div className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#F5F5F7] px-2.5 py-1.5 text-xs font-medium text-[#1a1a1a] max-w-full">
                                                        <Mail className="w-3.5 h-3.5 text-[#0078D4] shrink-0" />
                                                        <a href={`mailto:${colleague.officialEmail}`} className="truncate hover:underline">
                                                            {colleague.officialEmail}
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopy(colleague.officialEmail, emailKey)}
                                                            className="text-[#616161] hover:text-[#0078D4] shrink-0 ml-1"
                                                            title="Copy Email"
                                                        >
                                                            {copiedKey === emailKey ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                                        </button>
                                                    </div>
                                                )}
                                                {colleague.officialMobile && (
                                                    <div className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#F5F5F7] px-2.5 py-1.5 text-xs font-medium text-[#1a1a1a]">
                                                        <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                        <a href={`tel:${colleague.officialMobile}`} className="hover:underline">
                                                            {colleague.officialMobile}
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopy(colleague.officialMobile, phoneKey)}
                                                            className="text-[#616161] hover:text-emerald-700 shrink-0 ml-1"
                                                            title="Copy Mobile"
                                                        >
                                                            {copiedKey === phoneKey ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Desktop List Table */}
                            <div className="hidden md:block overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-[#F5F5F7] border-b border-gray-200/80 text-[11px] font-bold text-[#616161] uppercase tracking-wider">
                                                <th className="py-3 px-4">Employee</th>
                                                <th className="py-3 px-4">Designation &amp; Dept</th>
                                                <th className="py-3 px-4">Official Email</th>
                                                <th className="py-3 px-4">Mobile Number</th>
                                                <th className="py-3 px-4 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 text-sm">
                                            {filteredColleagues.map((colleague) => {
                                                const emailKey = `tbl-email-${colleague.id}`;
                                                const phoneKey = `tbl-phone-${colleague.id}`;

                                                return (
                                                    <tr
                                                        key={colleague.id}
                                                        className="hover:bg-[#F5F5F7]/50 transition-colors"
                                                    >
                                                        {/* Name & Avatar */}
                                                        <td className="py-3 px-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-9 h-9 rounded-[6px] bg-[#04163b] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                                                    {colleague.profilePhotoUrl ? (
                                                                        // eslint-disable-next-line @next/next/no-img-element
                                                                        <img
                                                                            src={colleague.profilePhotoUrl}
                                                                            alt={colleague.fullName}
                                                                            className="h-full w-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        getInitials(colleague.fullName)
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <p className="font-semibold text-[#1a1a1a] truncate">
                                                                        {colleague.fullName}
                                                                    </p>
                                                                    {colleague.workLocation ? (
                                                                        <p className="text-xs text-[#616161] truncate">
                                                                            {colleague.workLocation}
                                                                        </p>
                                                                    ) : null}
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Designation & Dept */}
                                                        <td className="py-3 px-4">
                                                            <p className="font-semibold text-[#1a1a1a] truncate">
                                                                {colleague.designation}
                                                            </p>
                                                            <p className="text-xs text-[#616161] truncate">
                                                                {colleague.department}
                                                            </p>
                                                        </td>

                                                        {/* Official Email */}
                                                        <td className="py-3 px-4">
                                                            {colleague.officialEmail ? (
                                                                <a
                                                                    href={`mailto:${colleague.officialEmail}`}
                                                                    className="font-semibold text-[#0078D4] hover:underline truncate block"
                                                                >
                                                                    {colleague.officialEmail}
                                                                </a>
                                                            ) : (
                                                                <span className="text-gray-400 italic text-xs">
                                                                    Not Provided
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* Mobile Number */}
                                                        <td className="py-3 px-4">
                                                            {colleague.officialMobile ? (
                                                                <a
                                                                    href={`tel:${colleague.officialMobile}`}
                                                                    className="font-semibold text-emerald-700 hover:underline truncate block"
                                                                >
                                                                    {colleague.officialMobile}
                                                                </a>
                                                            ) : (
                                                                <span className="text-gray-400 italic text-xs">
                                                                    Not Provided
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* Copy Actions */}
                                                        <td className="py-3 px-4 text-right">
                                                            <div className="flex items-center justify-end gap-1">
                                                                {colleague.officialEmail && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleCopy(
                                                                                colleague.officialEmail,
                                                                                emailKey
                                                                            )
                                                                        }
                                                                        className="p-1.5 text-[#616161] hover:text-[#0078D4] hover:bg-gray-100 rounded-[6px] touch-manipulation active:scale-95 transition-all"
                                                                        title="Copy Email"
                                                                    >
                                                                        {copiedKey === emailKey ? (
                                                                            <Check className="w-4 h-4 text-emerald-600" />
                                                                        ) : (
                                                                            <Copy className="w-4 h-4" />
                                                                        )}
                                                                    </button>
                                                                )}
                                                                {colleague.officialMobile && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleCopy(
                                                                                colleague.officialMobile,
                                                                                phoneKey
                                                                            )
                                                                        }
                                                                        className="p-1.5 text-[#616161] hover:text-emerald-700 hover:bg-gray-100 rounded-[6px] touch-manipulation active:scale-95 transition-all"
                                                                        title="Copy Mobile"
                                                                    >
                                                                        {copiedKey === phoneKey ? (
                                                                            <Check className="w-4 h-4 text-emerald-600" />
                                                                        ) : (
                                                                            <Copy className="w-4 h-4" />
                                                                        )}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    Menu,
    ExternalLink,
    ChevronDown,
    LogOut,
    ShieldCheck,
    Globe,
} from "lucide-react";

const PAGE_LABELS: Record<string, string> = {
    "/dashboard": "Overview",
    "/dashboard/services": "Services",
    "/dashboard/testimonials": "Testimonials",
    "/dashboard/clients": "Clients",
    "/dashboard/partners": "Partners",
    "/dashboard/hero": "Hero Slider",
    "/dashboard/about": "About Page",
    "/dashboard/certificates": "Certificates",
    "/dashboard/contact": "Contact Page",
    "/dashboard/navbar": "Navbar",
    "/dashboard/footer": "Footer",
    "/dashboard/legal": "Legal Pages",
    "/dashboard/whats-new": "What's New",
    "/dashboard/table-size": "Table Size",
    "/dashboard/birthday-remainder": "Birthday Reminder",
    "/dashboard/settings": "Settings",
    "/dashboard/warranty": "Warranty",
};

function getSectionLabel(pathname: string | null): string {
    if (!pathname) return "Overview";
    if (PAGE_LABELS[pathname]) return PAGE_LABELS[pathname];
    const match = Object.keys(PAGE_LABELS)
        .filter((k) => k !== "/dashboard" && pathname.startsWith(`${k}/`))
        .sort((a, b) => b.length - a.length)[0];
    return match ? PAGE_LABELS[match] : "Website Management";
}

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const router = useRouter();
    const pathname = usePathname();
    const sectionLabel = getSectionLabel(pathname);

    const handleLogout = async () => {
        try {
            const response = await fetch("/api/logout", { method: "POST" });
            if (!response.ok) {
                throw new Error("Logout failed");
            }
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            setShowProfileMenu(false);
            router.replace("/login");
            router.refresh();
        }
    };

    return (
        <header className="bg-white/95 backdrop-blur-md border-b border-gray-200/80 sticky top-0 z-30">
            <div className="flex items-center justify-between px-3 sm:px-4 lg:px-5 h-14">
                {/* Left: Menu button for mobile + Title */}
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={onMenuClick}
                        aria-label="Open navigation menu"
                        className="lg:hidden p-2 -ml-2 rounded-[8px] text-[#262626] hover:text-black hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                    >
                        <Menu className="w-5 h-5" />
                    </button>

                    <div className="min-w-0">
                        <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-[#0078D4]">
                            Website Management
                        </span>
                        <h1 className="text-base sm:text-lg font-semibold text-[#1a1a1a] tracking-tight truncate">
                            {sectionLabel}
                        </h1>
                    </div>
                </div>

                {/* Right: View Site Pill & Profile */}
                <div className="flex items-center gap-3">
                    <Link
                        href="/"
                        className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-medium text-[#262626] hover:border-[#0078D4]/50 hover:text-[#0078D4] transition-colors"
                    >
                        <Globe className="w-3.5 h-3.5" />
                        <span>View Website</span>
                    </Link>

                    {/* Profile Dropdown */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setShowProfileMenu((prev) => !prev)}
                            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full border border-transparent hover:border-gray-200 hover:bg-[#F5F5F7] text-[#262626] transition-all cursor-pointer"
                        >
                            <div className="w-8 h-8 bg-[#0078D4] rounded-full flex items-center justify-center shadow-xs">
                                <span className="text-white text-xs font-semibold">A</span>
                            </div>
                            <span className="hidden sm:block text-sm font-medium text-[#1a1a1a]">
                                Admin
                            </span>
                            <ChevronDown
                                className={`w-4 h-4 text-[#616161] transition-transform duration-150 ${
                                    showProfileMenu ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {showProfileMenu && (
                            <>
                                <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setShowProfileMenu(false)}
                                />
                                <div className="absolute right-0 mt-2 w-56 bg-white rounded-[14px] shadow-lg border border-gray-200/80 py-1.5 z-20">
                                    <div className="px-4 py-2 border-b border-gray-100">
                                        <p className="text-xs font-semibold text-[#1a1a1a]">Administrator</p>
                                        <p className="text-[11px] text-[#616161]">VIROS Website CMS</p>
                                    </div>
                                    <Link
                                        href="/"
                                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#262626] hover:bg-[#F5F5F7] hover:text-[#0078D4] transition-colors"
                                        onClick={() => setShowProfileMenu(false)}
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                        <span>View Live Website</span>
                                    </Link>
                                    <Link
                                        href="/admin-dashboard"
                                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#262626] hover:bg-[#F5F5F7] hover:text-[#0078D4] transition-colors"
                                        onClick={() => setShowProfileMenu(false)}
                                    >
                                        <ShieldCheck className="w-4 h-4" />
                                        <span>VIROS ONE Operations</span>
                                    </Link>
                                    <hr className="my-1 border-gray-100" />
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                    >
                                        <LogOut className="w-4 h-4" />
                                        <span>Sign Out</span>
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}

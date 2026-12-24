"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
    Briefcase,
    Package,
    MessageSquareQuote,
    Users,
    Plus,
    Image as ImageIcon,
    Settings,
    Megaphone,
    Info,
    Award,
    Mail,
    Menu,
    PanelBottom,
    FileText,
    Building2,
    ArrowUpRight,
    Globe,
} from "lucide-react";

interface DashboardStats {
    services: number;
    products: number;
    testimonials: number;
    clientsAndPartners: number;
}

const statCards = [
    {
        title: "Total Services",
        key: "services" as const,
        change: "Active service offerings",
        icon: Briefcase,
        href: "/dashboard/services",
    },
    {
        title: "Total Products",
        key: "products" as const,
        change: "Listed hardware & solutions",
        icon: Package,
        href: "/admin-dashboard/products",
    },
    {
        title: "Testimonials",
        key: "testimonials" as const,
        change: "Customer stories",
        icon: MessageSquareQuote,
        href: "/dashboard/testimonials",
    },
    {
        title: "Clients & Partners",
        key: "clientsAndPartners" as const,
        change: "Active brand associations",
        icon: Users,
        href: "/dashboard/clients",
    },
];

const quickActions = [
    {
        title: "Manage Services",
        description: "Edit AIDC & IT service cards",
        href: "/dashboard/services",
        icon: Plus,
    },
    {
        title: "Manage Products",
        description: "Update catalog & datasheets",
        href: "/admin-dashboard/products",
        icon: Package,
    },
    {
        title: "Hero Slider",
        description: "Homepage banners & videos",
        href: "/dashboard/hero",
        icon: ImageIcon,
    },
    {
        title: "What's New",
        description: "Announcements & launches",
        href: "/dashboard/whats-new",
        icon: Megaphone,
    },
];

const contentSections = [
    { title: "About Page", href: "/dashboard/about", icon: Info, group: "Pages" },
    { title: "Clients", href: "/dashboard/clients", icon: Users, group: "Brands" },
    { title: "Partners", href: "/dashboard/partners", icon: Building2, group: "Brands" },
    { title: "Certificates", href: "/dashboard/certificates", icon: Award, group: "Trust" },
    { title: "Contact Page", href: "/dashboard/contact", icon: Mail, group: "Pages" },
    { title: "Navbar", href: "/dashboard/navbar", icon: Menu, group: "Layout" },
    { title: "Footer", href: "/dashboard/footer", icon: PanelBottom, group: "Layout" },
    { title: "Legal Pages", href: "/dashboard/legal", icon: FileText, group: "Compliance" },
    { title: "Site Settings", href: "/dashboard/settings", icon: Settings, group: "System" },
];

export default function DashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await fetch("/api/dashboard/stats");
                if (response.ok) {
                    const data = await response.json();
                    setStats({
                        services: Number(data.services ?? 0),
                        products: Number(data.products ?? 0),
                        testimonials: Number(data.testimonials ?? 0),
                        clientsAndPartners: Number(data.clientsAndPartners ?? 0),
                    });
                }
            } catch (error) {
                console.error("Failed to fetch dashboard stats", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Editorial Deep-Blue Banner (matched to HeroSection / Admin Login) */}
            <section className="relative overflow-hidden rounded-[14px] bg-[#04163b] text-white px-4 py-4 sm:px-5 sm:py-5 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_90%,rgba(56,189,248,0.12),transparent_55%)]" />

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium mb-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
                            VIROS Website CMS
                        </span>
                        <h1 className="text-xl sm:text-2xl lg:text-3xl font-light text-white tracking-tight">
                            Website Management Overview
                        </h1>
                        <p className="text-xs sm:text-sm font-light text-white/75 mt-1 leading-relaxed">
                            Manage homepage slides, AIDC services, partner brands, customer testimonials, and site navigation from one workspace.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <Link
                            href="/dashboard/hero"
                            className="inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-xs sm:text-sm font-medium rounded-full transition-all"
                        >
                            Edit Hero Slider
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-normal rounded-full transition-all"
                        >
                            <Globe className="w-3.5 h-3.5" />
                            <span>Live Website</span>
                        </Link>
                    </div>
                </div>
            </section>

            {/* KPI Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {statCards.map((stat) => {
                    const Icon = stat.icon;
                    const value = stats ? stats[stat.key] : 0;

                    return (
                        <Link
                            key={stat.key}
                            href={stat.href}
                            className="group bg-white rounded-[12px] p-3.5 sm:p-4 border border-gray-200/80 shadow-xs hover:border-[#0078D4]/40 hover:shadow-md transition-all duration-200"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        {stat.title}
                                    </p>
                                    <p className="text-2xl sm:text-[26px] font-light text-[#1a1a1a] tracking-tight mt-1 mb-0.5">
                                        {loading ? (
                                            <span className="inline-block w-10 h-7 bg-[#F5F5F7] animate-pulse rounded-[6px]" />
                                        ) : (
                                            value
                                        )}
                                    </p>
                                    <p className="text-[11px] text-[#616161]">{stat.change}</p>
                                </div>
                                <div className="w-9 h-9 rounded-[10px] bg-[#0078D4]/10 text-[#0078D4] group-hover:bg-[#0078D4] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                                    <Icon className="w-4 h-4" />
                                </div>
                            </div>
                            <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] font-medium text-[#0078D4]">
                                <span>Manage section</span>
                                <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Quick Actions & Content Sections Directory */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
                {/* Quick Actions */}
                <div className="bg-white rounded-[14px] p-4 border border-gray-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                                Shortcuts
                            </span>
                            <h2 className="text-base sm:text-lg font-normal text-[#1a1a1a] tracking-tight">
                                Quick Actions
                            </h2>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {quickActions.map((action) => {
                            const Icon = action.icon;
                            return (
                                <Link
                                    key={action.title}
                                    href={action.href}
                                    className="group flex items-start gap-3 p-3 rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 hover:bg-white hover:border-[#0078D4]/45 hover:shadow-xs transition-all"
                                >
                                    <div className="w-8 h-8 rounded-[8px] bg-white border border-gray-200/80 text-[#0078D4] group-hover:bg-[#0078D4] group-hover:text-white group-hover:border-[#0078D4] flex items-center justify-center shrink-0 transition-colors">
                                        <Icon className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs sm:text-sm font-semibold text-[#1a1a1a] group-hover:text-[#0078D4] transition-colors">
                                            {action.title}
                                        </p>
                                        <p className="text-[11px] text-[#616161] mt-0.5 leading-snug">
                                            {action.description}
                                        </p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>

                {/* Website Content Sections */}
                <div className="bg-white rounded-[14px] p-4 border border-gray-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                                Content Directory
                            </span>
                            <h2 className="text-base sm:text-lg font-normal text-[#1a1a1a] tracking-tight">
                                Website Sections
                            </h2>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {contentSections.map((section) => {
                            const Icon = section.icon;
                            return (
                                <Link
                                    key={section.href}
                                    href={section.href}
                                    className="group flex items-center gap-2 px-3 py-2 rounded-[8px] border border-gray-200/80 bg-white hover:border-[#0078D4]/45 hover:bg-[#0078D4]/[0.03] transition-all"
                                >
                                    <Icon className="w-3.5 h-3.5 text-[#0078D4] shrink-0" />
                                    <span className="text-xs sm:text-sm font-medium text-[#262626] group-hover:text-[#0078D4] truncate transition-colors">
                                        {section.title}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* System Status Strip */}
            <div className="bg-white rounded-[12px] px-4 py-3 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shrink-0" />
                    <div>
                        <p className="text-xs sm:text-sm font-semibold text-[#1a1a1a]">
                            Website &amp; Database Connected
                        </p>
                        <p className="text-[11px] text-[#616161]">
                            Changes saved in this CMS reflect directly on the public VIROS website.
                        </p>
                    </div>
                </div>
                <Link
                    href="/admin-dashboard"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0078D4] hover:underline shrink-0"
                >
                    <span>Open VIROS ONE Operations</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
            </div>
        </div>
    );
}

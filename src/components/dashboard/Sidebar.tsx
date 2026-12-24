"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
    LayoutDashboard,
    Layers,
    Briefcase,
    MessageSquareQuote,
    Users,
    Building2,
    Image as ImageIcon,
    Info,
    Award,
    Mail,
    Menu,
    PanelBottom,
    FileText,
    Megaphone,
    Table2,
    Cake,
    ChevronDown,
    X,
    ExternalLink,
    ShieldCheck,
} from "lucide-react";

/** Longest matching sub-route wins so nested paths highlight one item only. */
function pickActiveSubHref(pathname: string | null, subs: { href: string }[]): string | null {
    if (!pathname) return null;
    const candidates = subs.filter((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
    if (candidates.length === 0) return null;
    return candidates.reduce((a, b) => (a.href.length >= b.href.length ? a : b)).href;
}

const menuItems = [
    {
        title: "Dashboard",
        icon: <LayoutDashboard className="w-[18px] h-[18px] shrink-0" />,
        href: "/dashboard",
    },
    {
        title: "Content",
        icon: <Layers className="w-[18px] h-[18px] shrink-0" />,
        subItems: [
            {
                title: "Services",
                icon: <Briefcase className="w-4 h-4 shrink-0" />,
                href: "/dashboard/services",
            },
            {
                title: "Testimonials",
                icon: <MessageSquareQuote className="w-4 h-4 shrink-0" />,
                href: "/dashboard/testimonials",
            },
            {
                title: "Clients",
                icon: <Users className="w-4 h-4 shrink-0" />,
                href: "/dashboard/clients",
            },
            {
                title: "Partners",
                icon: <Building2 className="w-4 h-4 shrink-0" />,
                href: "/dashboard/partners",
            },
            {
                title: "Hero Slider",
                icon: <ImageIcon className="w-4 h-4 shrink-0" />,
                href: "/dashboard/hero",
            },
            {
                title: "About Page",
                icon: <Info className="w-4 h-4 shrink-0" />,
                href: "/dashboard/about",
            },
            {
                title: "Certificates",
                icon: <Award className="w-4 h-4 shrink-0" />,
                href: "/dashboard/certificates",
            },
            {
                title: "Contact",
                icon: <Mail className="w-4 h-4 shrink-0" />,
                href: "/dashboard/contact",
            },
            {
                title: "Navbar",
                icon: <Menu className="w-4 h-4 shrink-0" />,
                href: "/dashboard/navbar",
            },
            {
                title: "Footer",
                icon: <PanelBottom className="w-4 h-4 shrink-0" />,
                href: "/dashboard/footer",
            },
            {
                title: "Legal Pages",
                icon: <FileText className="w-4 h-4 shrink-0" />,
                href: "/dashboard/legal",
            },
            {
                title: "What's New",
                icon: <Megaphone className="w-4 h-4 shrink-0" />,
                href: "/dashboard/whats-new",
            },
        ],
    },
    {
        title: "Table Size",
        icon: <Table2 className="w-[18px] h-[18px] shrink-0" />,
        href: "/dashboard/table-size",
    },
    {
        title: "Birthday Remainder",
        icon: <Cake className="w-[18px] h-[18px] shrink-0" />,
        href: "/dashboard/birthday-remainder",
    },
];

function getActiveParentTitle(pathname: string | null): string | null {
    for (const item of menuItems) {
        if ("subItems" in item && item.subItems && pickActiveSubHref(pathname, item.subItems)) {
            return item.title;
        }
    }
    return null;
}

export default function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const pathname = usePathname();
    const activeParent = getActiveParentTitle(pathname);
    const [toggleState, setToggleState] = useState<{ path: string | null; title: string | null } | null>(null);

    const expandedTitle =
        toggleState && toggleState.path === pathname ? toggleState.title : activeParent;

    const toggleExpand = (title: string) => {
        setToggleState({
            path: pathname,
            title: expandedTitle === title ? null : title,
        });
    };

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-[#04163b]/60 backdrop-blur-xs z-40 lg:hidden"
                    onClick={onClose}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    fixed top-0 left-0 z-50 h-screen w-60 bg-[#04163b] text-white border-r border-white/10
                    flex flex-col transform transition-transform duration-300 ease-in-out
                    lg:translate-x-0 lg:static lg:z-auto
                    ${isOpen ? "translate-x-0" : "-translate-x-full"}
                `}
            >
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgba(0,120,212,0.24),transparent_55%)]" />

                {/* Brand Header — crisp white bar aligned with top header (56px) */}
                <div className="relative z-10 h-14 shrink-0 flex items-center justify-between px-4 bg-white border-b border-gray-200/80">
                    <Link href="/dashboard" onClick={onClose} className="flex items-center min-w-0">
                        <Image
                            src="/newlogo.png"
                            alt="VIROS Logo"
                            width={180}
                            height={52}
                            className="h-8 w-auto object-contain"
                            priority
                        />
                    </Link>

                    {/* Close button for mobile */}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close navigation menu"
                        className="lg:hidden p-1 rounded-[8px] text-[#262626] hover:text-black hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="relative z-10 flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto admin-sidebar-scroll">
                    <div className="px-2.5 pb-2 flex items-center justify-between">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-white/45">
                            Navigation
                        </p>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-semibold uppercase tracking-wider">
                            Website CMS
                        </span>
                    </div>
                    {menuItems.map((item) => {
                        const isExpanded = expandedTitle === item.title;
                        const hasSubItems = "subItems" in item && item.subItems;
                        const activeSubHref = hasSubItems ? pickActiveSubHref(pathname, item.subItems!) : null;
                        const isItemActive = item.href ? pathname === item.href : activeSubHref !== null;

                        return (
                            <div key={item.title}>
                                {hasSubItems ? (
                                    <button
                                        type="button"
                                        onClick={() => toggleExpand(item.title)}
                                        className={`w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-[13px] transition-all duration-200 cursor-pointer ${
                                            isItemActive
                                                ? "bg-[#0078D4] text-white shadow-sm"
                                                : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            {item.icon}
                                            <span className="font-medium">{item.title}</span>
                                        </div>
                                        <ChevronDown
                                            className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
                                                isExpanded ? "rotate-180" : ""
                                            }`}
                                        />
                                    </button>
                                ) : (
                                    <Link
                                        href={item.href!}
                                        onClick={onClose}
                                        className={`flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] transition-all duration-200 ${
                                            isItemActive
                                                ? "bg-[#0078D4] text-white shadow-sm"
                                                : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                    >
                                        {item.icon}
                                        <span className="font-medium">{item.title}</span>
                                    </Link>
                                )}

                                {hasSubItems && (
                                    <div
                                        className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
                                            isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                                        }`}
                                    >
                                        <div className="min-h-0 overflow-hidden">
                                            <div className="ml-3 pl-2.5 border-l border-white/15 mt-0.5 space-y-0.5 pb-0.5">
                                                {item.subItems.map((subItem) => {
                                                    const isActive = activeSubHref === subItem.href;
                                                    return (
                                                        <Link
                                                            key={subItem.href}
                                                            href={subItem.href}
                                                            onClick={onClose}
                                                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] transition-colors duration-150 ${
                                                                isActive
                                                                    ? "bg-[#0078D4] text-white font-medium shadow-xs"
                                                                    : "text-white/65 hover:bg-white/10 hover:text-white"
                                                            }`}
                                                        >
                                                            {subItem.icon}
                                                            <span>{subItem.title}</span>
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>

                {/* Bottom Portal Switcher & Site Link */}
                <div className="relative z-10 p-2.5 border-t border-white/10 space-y-1 bg-[#04163b]/90">
                    <Link
                        href="/admin-dashboard"
                        onClick={onClose}
                        className="flex items-center justify-between px-3 py-1.5 rounded-[8px] text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <span className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                            <span>VIROS ONE Operations</span>
                        </span>
                        <span className="text-white/40">&rarr;</span>
                    </Link>
                    <Link
                        href="/"
                        onClick={onClose}
                        className="flex items-center justify-between px-3 py-1.5 rounded-[8px] text-xs font-medium text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <span className="flex items-center gap-2">
                            <ExternalLink className="w-3.5 h-3.5 text-white/60" />
                            <span>View Live Website</span>
                        </span>
                    </Link>
                </div>
            </aside>
        </>
    );
}

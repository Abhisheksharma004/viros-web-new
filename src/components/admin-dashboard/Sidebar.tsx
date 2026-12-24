"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
    Award,
    Banknote,
    BarChart3,
    Building,
    Building2,
    Calculator,
    CalendarCheck2,
    CalendarClock,
    CalendarDays,
    CheckSquare,
    ChevronDown,
    ClipboardList,
    Clock,
    Cpu,
    FileBarChart2,
    FilePlus2,
    FileSpreadsheet,
    FileText,
    FileWarning,
    FolderKanban,
    Globe,
    HardDrive,
    History,
    IdCard,
    IndianRupee,
    KeyRound,
    LayoutDashboard,
    Mail,
    Package,
    PanelLeftClose,
    PanelLeftOpen,
    ScrollText,
    Shield,
    ShieldCheck,
    ShoppingBag,
    Target,
    UserCheck,
    UserCog,
    UserMinus,
    Users,
    Wallet,
    Wrench,
    X,
    Briefcase,
} from "lucide-react";

/** Pick the single best-matching sub-route (longest href) so nested paths do not highlight shorter parents. */
function pickActiveSubHref(pathname: string | null, subs: { href: string }[]): string | null {
    if (!pathname) return null;
    const candidates = subs.filter((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
    if (candidates.length === 0) return null;
    return candidates.reduce((a, b) => (a.href.length >= b.href.length ? a : b)).href;
}

export const menuItems = [
    {
        title: "Dashboard",
        icon: <LayoutDashboard className="w-5 h-5" />,
        href: "/admin-dashboard",
    },
    {
        title: "Asset Management",
        icon: <Cpu className="w-5 h-5" />,
        subItems: [
            {
                title: "Add Company",
                icon: <Building className="w-4 h-4" />,
                href: "/admin-dashboard/add-company",
            },
            {
                title: "Add Asset",
                icon: <HardDrive className="w-4 h-4" />,
                href: "/admin-dashboard/add-asset",
            },
            {
                title: "AMC Report",
                icon: <FileBarChart2 className="w-4 h-4" />,
                href: "/admin-dashboard/amc-report",
            },
            {
                title: "Without AMC Report",
                icon: <FileWarning className="w-4 h-4" />,
                href: "/admin-dashboard/without-amc-report",
            },
        ],
    },
    {
        title: "User Management",
        icon: <UserCog className="w-5 h-5" />,
        subItems: [
            {
                title: "User Access",
                icon: <KeyRound className="w-4 h-4" />,
                href: "/admin-dashboard/users",
            },
        ],
    },
    {
        title: "HRMS",
        icon: <IdCard className="w-5 h-5" />,
        subItems: [
            {
                title: "Employees",
                icon: <Users className="w-4 h-4" />,
                href: "/admin-dashboard/employees",
            },
            {
                title: "Employee Access",
                icon: <UserCheck className="w-4 h-4" />,
                href: "/admin-dashboard/employee-access",
            },
            {
                title: "Attendance",
                icon: <CalendarCheck2 className="w-4 h-4" />,
                href: "/admin-dashboard/attendance",
            },
            {
                title: "Leave Policy",
                icon: <ScrollText className="w-4 h-4" />,
                href: "/admin-dashboard/leave-policy",
            },
            {
                title: "Corporate Calendar",
                icon: <CalendarDays className="w-4 h-4" />,
                href: "/admin-dashboard/corporate-calendar",
            },
            {
                title: "Leave Request",
                icon: <CalendarClock className="w-4 h-4" />,
                href: "/admin-dashboard/leave-request",
            },
            {
                title: "Salary Setup",
                icon: <IndianRupee className="w-4 h-4" />,
                href: "/admin-dashboard/salary",
            },
            {
                title: "Advance Payment",
                icon: <Banknote className="w-4 h-4" />,
                href: "/admin-dashboard/advance-payment",
            },
            {
                title: "Payroll",
                icon: <Calculator className="w-4 h-4" />,
                href: "/admin-dashboard/payroll",
            },
            {
                title: "Expense Management",
                icon: <Wallet className="w-4 h-4" />,
                href: "/admin-dashboard/expense-management",
            },
            {
                title: "Emp. Shift",
                icon: <Clock className="w-4 h-4" />,
                href: "/admin-dashboard/shift",
            },
        ],
    },
    {
        title: "Careers",
        icon: <Briefcase className="w-5 h-5" />,
        subItems: [
            {
                title: "Job Post",
                icon: <FilePlus2 className="w-4 h-4" />,
                href: "/admin-dashboard/careers/job-post",
            },
            {
                title: "Applications",
                icon: <FileText className="w-4 h-4" />,
                href: "/admin-dashboard/careers/applications",
            },
        ],
    },
    {
        title: "Work Management",
        icon: <ClipboardList className="w-5 h-5" />,
        subItems: [
            {
                title: "Emp. Work Report",
                icon: <Wrench className="w-4 h-4" />,
                href: "/admin-dashboard/work-entries",
            },
            {
                title: "Task Management",
                icon: <CheckSquare className="w-4 h-4" />,
                href: "/admin-dashboard/tasks",
            },
        ],
    },
    {
        title: "Department",
        icon: <Building2 className="w-5 h-5" />,
        subItems: [
            {
                title: "Department",
                icon: <Building2 className="w-4 h-4" />,
                href: "/admin-dashboard/department",
            },
            {
                title: "Roles",
                icon: <Shield className="w-4 h-4" />,
                href: "/admin-dashboard/roles",
            },
        ],
    },
    {
        title: "Reports",
        icon: <BarChart3 className="w-5 h-5" />,
        subItems: [
            {
                title: "Leads",
                icon: <Target className="w-4 h-4" />,
                href: "/admin-dashboard/leads",
            },
            {
                title: "Activity Log",
                icon: <History className="w-4 h-4" />,
                href: "/admin-dashboard/activity",
            },
            {
                title: "Archived Employee",
                icon: <UserMinus className="w-4 h-4" />,
                href: "/admin-dashboard/delete-employee",
            },
        ],
    },
    {
        title: "Project",
        icon: <FolderKanban className="w-5 h-5" />,
        subItems: [
            {
                title: "Proposal",
                icon: <FileSpreadsheet className="w-4 h-4" />,
                href: "/admin-dashboard/proposal",
            },
            {
                title: "Letter",
                icon: <Mail className="w-4 h-4" />,
                href: "/admin-dashboard/letter",
            },
            {
                title: "Offer Letter",
                icon: <Award className="w-4 h-4" />,
                href: "/admin-dashboard/offer-letter",
            },
        ],
    },
    {
        title: "Products",
        icon: <Package className="w-5 h-5" />,
        href: "/admin-dashboard/products",
    },
    {
        title: "Orders & Bookings",
        icon: <ShoppingBag className="w-5 h-5" />,
        href: "/admin-dashboard/orders",
    },
    {
        title: "Warranty",
        icon: <ShieldCheck className="w-5 h-5" />,
        href: "/admin-dashboard/warranty",
    },
    {
        title: "Website Dashboard",
        icon: <Globe className="w-5 h-5" />,
        href: "/dashboard",
    },
];

function getActiveParentTitle(pathname: string | null): string | null {
    for (const item of menuItems) {
        if (item.subItems && pickActiveSubHref(pathname, item.subItems)) {
            return item.title;
        }
    }
    return null;
}

export default function AdminSidebar({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const pathname = usePathname();
    const activeParent = getActiveParentTitle(pathname);
    const [toggleState, setToggleState] = useState<{ path: string | null; title: string | null } | null>(null);
    const [collapsed, setCollapsed] = useState(true);
    const [flyout, setFlyout] = useState<{ title: string; top: number; path: string | null } | null>(null);
    const asideRef = useRef<HTMLElement>(null);
    const flyoutRef = useRef<HTMLDivElement>(null);

    const activeFlyout =
        collapsed && flyout && flyout.path === pathname ? flyout : null;
    const activeFlyoutItem = activeFlyout
        ? menuItems.find((item) => item.title === activeFlyout.title && item.subItems)
        : null;
    const activeFlyoutSubHref = activeFlyoutItem?.subItems
        ? pickActiveSubHref(pathname, activeFlyoutItem.subItems)
        : null;

    useEffect(() => {
        if (!activeFlyout) return;

        const handlePointerDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (
                asideRef.current?.contains(target) ||
                flyoutRef.current?.contains(target)
            ) {
                return;
            }
            setFlyout(null);
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setFlyout(null);
            }
        };

        document.addEventListener("mousedown", handlePointerDown);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [activeFlyout]);

    const openSection =
        toggleState && toggleState.path === pathname ? toggleState.title : activeParent;

    const toggleSection = (
        title: string,
        subItemCount: number,
        event: React.MouseEvent<HTMLButtonElement>,
    ) => {
        const isDesktop = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
        if (collapsed && isDesktop) {
            if (activeFlyout?.title === title) {
                setFlyout(null);
                return;
            }
            const rect = event.currentTarget.getBoundingClientRect();
            const estimatedHeight = Math.min(subItemCount * 34 + 52, 420);
            const clampedTop = Math.max(
                12,
                Math.min(rect.top, window.innerHeight - estimatedHeight - 12),
            );
            setFlyout({
                title,
                top: clampedTop,
                path: pathname,
            });
            return;
        }
        setToggleState({
            path: pathname,
            title: openSection === title ? null : title,
        });
    };

    const handleToggleCollapse = () => {
        setFlyout(null);
        setCollapsed((prev) => !prev);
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

            <aside
                ref={asideRef}
                className={`
                    fixed top-0 left-0 z-50 h-screen w-60 bg-[#04163b] text-white border-r border-white/10
                    flex flex-col transform transition-[width,transform] duration-200 ease-in-out
                    lg:translate-x-0 lg:static lg:z-auto
                    ${collapsed ? "lg:w-[68px]" : "lg:w-60"}
                    ${isOpen ? "translate-x-0" : "-translate-x-full"}
                `}
            >
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgba(0,120,212,0.24),transparent_55%)]" />

                {/* Brand Header — crisp white bar aligned with top header (56px) */}
                <div
                    className={`relative z-10 h-14 shrink-0 flex items-center bg-white border-b border-gray-200/80 ${collapsed ? "justify-between px-4 lg:justify-center lg:px-2" : "justify-between px-4"
                        }`}
                >
                    <Link
                        href="/admin-dashboard"
                        onClick={onClose}
                        className="flex items-center min-w-0"
                    >
                        <Image
                            src="/newlogo.png"
                            alt="VIROS Logo"
                            width={180}
                            height={52}
                            className={`h-8 w-auto object-contain ${collapsed ? "lg:hidden" : ""}`}
                            priority
                        />
                        {collapsed && (
                            <Image
                                src="/logo.png"
                                alt="VIROS Logo"
                                width={36}
                                height={36}
                                className="hidden lg:block h-8 w-8 object-contain"
                                priority
                            />
                        )}
                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close navigation menu"
                        className="lg:hidden p-1 rounded-[8px] text-[#262626] hover:text-black hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <nav
                    onScroll={() => {
                        if (flyout) setFlyout(null);
                    }}
                    className="relative z-10 flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto overflow-x-hidden admin-sidebar-scroll"
                >
                    {menuItems.map((item) => {
                        const activeSubHref = item.subItems ? pickActiveSubHref(pathname, item.subItems) : null;
                        const isItemActive = item.href ? pathname === item.href : activeSubHref !== null;

                        if (!item.subItems) {
                            return (
                                <Link
                                    key={item.title}
                                    href={item.href!}
                                    onClick={() => {
                                        setFlyout(null);
                                        onClose();
                                    }}
                                    title={collapsed ? item.title : undefined}
                                    aria-label={item.title}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] transition-all duration-200 ${collapsed ? "lg:justify-center lg:px-0" : ""
                                        } ${isItemActive
                                            ? "bg-[#0078D4] text-white shadow-sm"
                                            : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                >
                                    <span className="shrink-0">{item.icon}</span>
                                    <span className={`font-medium truncate ${collapsed ? "lg:hidden" : ""}`}>
                                        {item.title}
                                    </span>
                                </Link>
                            );
                        }

                        const sectionOpen = openSection === item.title;

                        return (
                            <div key={item.title}>
                                <button
                                    type="button"
                                    onClick={(e) => toggleSection(item.title, item.subItems.length, e)}
                                    title={collapsed ? item.title : undefined}
                                    aria-label={item.title}
                                    aria-expanded={collapsed ? activeFlyout?.title === item.title : sectionOpen}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-[13px] transition-all duration-200 cursor-pointer ${collapsed ? "lg:justify-center lg:px-0" : ""
                                        } ${isItemActive || activeFlyout?.title === item.title
                                            ? "bg-[#0078D4] text-white shadow-sm"
                                            : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span className="shrink-0">{item.icon}</span>
                                        <span className={`font-medium truncate ${collapsed ? "lg:hidden" : ""}`}>
                                            {item.title}
                                        </span>
                                    </div>
                                    <ChevronDown
                                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-in-out motion-reduce:transition-none ${sectionOpen ? "rotate-180" : ""
                                            } ${collapsed ? "lg:hidden" : ""}`}
                                    />
                                </button>

                                <div
                                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${sectionOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                                        } ${collapsed ? "lg:hidden" : ""}`}
                                >
                                    <div className="min-h-0 overflow-hidden">
                                        <div className="ml-3 pl-2.5 border-l border-white/15 mt-0.5 space-y-0.5 pb-0.5">
                                            {item.subItems.map((sub) => {
                                                const subActive = activeSubHref === sub.href;
                                                return (
                                                    <Link
                                                        key={sub.href}
                                                        href={sub.href}
                                                        onClick={onClose}
                                                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] transition-colors duration-150 ${subActive
                                                                ? "bg-[#0078D4] text-white font-medium shadow-xs"
                                                                : "text-white/65 hover:bg-white/10 hover:text-white"
                                                            }`}
                                                    >
                                                        {sub.icon}
                                                        <span>{sub.title}</span>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </nav>

                {/* Bottom Collapse Toggle (desktop lg+) */}
                <div className="hidden lg:block relative z-10 p-2.5 border-t border-white/10 bg-[#04163b]/90">
                    <button
                        type="button"
                        onClick={handleToggleCollapse}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        className={`flex w-full items-center px-3 py-1.5 rounded-[8px] text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ${collapsed ? "justify-center px-0" : "justify-between"
                            }`}
                    >
                        <span className="flex items-center gap-2">
                            {collapsed ? (
                                <PanelLeftOpen className="w-4 h-4 text-[#38bdf8] shrink-0" />
                            ) : (
                                <PanelLeftClose className="w-4 h-4 text-[#38bdf8] shrink-0" />
                            )}
                            <span className={collapsed ? "hidden" : ""}>Collapse Sidebar</span>
                        </span>
                    </button>
                </div>
            </aside>

            {/* Collapsed Icon-Rail Floating Sub-Menu Popover (desktop lg+) */}
            {activeFlyout && activeFlyoutItem?.subItems && (
                <div
                    ref={flyoutRef}
                    style={{ top: activeFlyout.top }}
                    className="hidden lg:block fixed left-[74px] z-[60] w-56 max-h-[calc(100vh-24px)] overflow-y-auto rounded-[12px] bg-[#04163b] text-white border border-white/15 shadow-2xl"
                >
                    <div className="px-3.5 py-2.5 border-b border-white/10 bg-white/[0.04] flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            {activeFlyoutItem.title}
                        </span>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                        {activeFlyoutItem.subItems.map((sub) => {
                            const subActive = activeFlyoutSubHref === sub.href;
                            return (
                                <Link
                                    key={sub.href}
                                    href={sub.href}
                                    onClick={() => {
                                        setFlyout(null);
                                        onClose();
                                    }}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] transition-colors ${subActive
                                            ? "bg-[#0078D4] text-white font-medium shadow-xs"
                                            : "text-white/80 hover:bg-white/10 hover:text-white"
                                        }`}
                                >
                                    <span className="shrink-0">{sub.icon}</span>
                                    <span className="truncate">{sub.title}</span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            )}
        </>
    );
}

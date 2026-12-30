"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
    Archive,
    BadgeCheck,
    Banknote,
    BarChart3,
    Briefcase,
    CalendarCheck2,
    CalendarClock,
    CalendarDays,
    CheckSquare,
    ChevronDown,
    ClipboardList,
    CreditCard,
    FileWarning,
    History,
    IdCard,
    IndianRupee,
    KeyRound,
    LayoutDashboard,
    PanelLeftClose,
    PanelLeftOpen,
    Receipt,
    User,
    Users,
    Wallet,
    Wrench,
    X,
    XCircle,
} from "lucide-react";
import { menuItems as adminMenuItems } from "@/components/admin-dashboard/Sidebar";

/** Longest matching sub-route wins so nested paths highlight one item only. */
function pickActiveSubHref(pathname: string | null, subs: { href: string }[]): string | null {
    if (!pathname) return null;
    const candidates = subs.filter((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
    if (candidates.length === 0) return null;
    return candidates.reduce((a, b) => (a.href.length >= b.href.length ? a : b)).href;
}

/** Set true to show Payroll nav in employee sidebar. */
const SHOW_PAYROLL_NAV = false;

const menuItems = [
    {
        title: "Dashboard",
        icon: <LayoutDashboard className="w-5 h-5" />,
        href: "/employee-dashboard",
    },
    {
        title: "My Profile",
        icon: <User className="w-5 h-5" />,
        subItems: [
            {
                title: "Personal Info",
                icon: <IdCard className="w-4 h-4" />,
                href: "/employee-dashboard/profile",
            },
            {
                title: "Change Password",
                icon: <KeyRound className="w-4 h-4" />,
                href: "/employee-dashboard/change-password",
            },
        ],
    },
    {
        title: "Attendance",
        icon: <CalendarCheck2 className="w-5 h-5" />,
        subItems: [
            {
                title: "My Attendance",
                icon: <CalendarDays className="w-4 h-4" />,
                href: "/employee-dashboard/attendance",
            },
            {
                title: "Leave Request",
                icon: <CalendarClock className="w-4 h-4" />,
                href: "/employee-dashboard/leave",
            },
            {
                title: "Leave History",
                icon: <History className="w-4 h-4" />,
                href: "/employee-dashboard/history",
            },
        ],
    },
    {
        title: "Payroll",
        icon: <Banknote className="w-5 h-5" />,
        subItems: [
            {
                title: "Salary Slip",
                icon: <Receipt className="w-4 h-4" />,
                href: "/employee-dashboard/payroll/slip",
            },
            {
                title: "Payment History",
                icon: <CreditCard className="w-4 h-4" />,
                href: "/employee-dashboard/payroll/history",
            },
        ],
    },
    {
        title: "Tasks",
        icon: <ClipboardList className="w-5 h-5" />,
        subItems: [
            {
                title: "My Task",
                icon: <CheckSquare className="w-4 h-4" />,
                href: "/employee-dashboard/tasks",
            },
            {
                title: "Task History",
                icon: <Archive className="w-4 h-4" />,
                href: "/employee-dashboard/task-history",
            },
        ],
    },
    {
        title: "Expense",
        icon: <Wallet className="w-5 h-5" />,
        subItems: [
            {
                title: "Monthly Expenses",
                icon: <IndianRupee className="w-4 h-4" />,
                href: "/employee-dashboard/add-expense",
            },
            {
                title: "Approved Expense",
                icon: <BadgeCheck className="w-4 h-4" />,
                href: "/employee-dashboard/approved-expense",
            },
            {
                title: "Monthly History",
                icon: <BarChart3 className="w-4 h-4" />,
                href: "/employee-dashboard/monthly-history",
            },
            {
                title: "Reject Expense",
                icon: <XCircle className="w-4 h-4" />,
                href: "/employee-dashboard/reject-expense",
            },
        ],
    },
    {
        title: "My Work",
        icon: <Briefcase className="w-5 h-5" />,
        href: "/employee-dashboard/my-work",
    },
    {
        title: "AMC Work",
        icon: <Wrench className="w-5 h-5" />,
        href: "/employee-dashboard/amc-work",
    },
    {
        title: "Without AMC Work",
        icon: <FileWarning className="w-5 h-5" />,
        href: "/employee-dashboard/without-amc-work",
    },
    {
        title: "Colleague Connect",
        icon: <Users className="w-5 h-5" />,
        href: "/employee-dashboard/colleague-connect",
    },
].filter((item) => SHOW_PAYROLL_NAV || item.title !== "Payroll");

const MODULE_ROUTE_MAP: Record<string, string> = {
    "Dashboard": "/employee-dashboard",
    "Add Company": "/employee-dashboard/granted/add-company",
    "Add Asset": "/employee-dashboard/granted/add-asset",
    "AMC Report": "/employee-dashboard/granted/amc-report",
    "Without AMC Report": "/employee-dashboard/granted/without-amc-report",
    "User Access": "/employee-dashboard/granted/users",
    "All Employees": "/employee-dashboard/granted/employees",
    "Employee Access": "/employee-dashboard/granted/employee-access",
    "Attendance": "/employee-dashboard/granted/attendance",
    "Leave Policy": "/employee-dashboard/granted/leave-policy",
    "Corporate Calendar": "/employee-dashboard/granted/corporate-calendar",
    "Leave Request": "/employee-dashboard/granted/leave-request",
    "Salary Setup": "/employee-dashboard/granted/salary",
    "Advance Payment": "/employee-dashboard/granted/advance-payment",
    "Advance Paymet": "/employee-dashboard/granted/advance-payment",
    "Payroll": "/employee-dashboard/granted/payroll",
    "Expense Management": "/employee-dashboard/granted/expense-management",
    "Emp. Shift": "/employee-dashboard/granted/shift",
    "Emp. Work Report": "/employee-dashboard/granted/work-entries",
    "Task Management": "/employee-dashboard/granted/tasks",
    "Department": "/employee-dashboard/granted/department",
    "Roles": "/employee-dashboard/granted/roles",
    "Activity Log": "/employee-dashboard/granted/activity",
    "Archived Employee": "/employee-dashboard/granted/delete-employee",
    "Proposal": "/employee-dashboard/granted/proposal",
    "Letter": "/employee-dashboard/granted/letter",
    "Offer Letter": "/employee-dashboard/granted/offer-letter",
    "Products": "/employee-dashboard/granted/products",
    "Warranty": "/employee-dashboard/granted/warranty",
    "Website Dashboard": "/employee-dashboard/granted/website-dashboard",
    "Job Post": "/employee-dashboard/granted/job-post",
    "Applications": "/employee-dashboard/granted/applications",
};

export default function EmployeeSidebar({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const pathname = usePathname();
    const [toggleState, setToggleState] = useState<{ path: string | null; title: string | null } | null>(null);
    const [collapsed, setCollapsed] = useState(true);
    const [flyout, setFlyout] = useState<{ title: string; top: number; path: string | null } | null>(null);
    const [grantedModules, setGrantedModules] = useState<Array<{ name: string; href: string; category: string }>>([]);
    const asideRef = useRef<HTMLElement>(null);
    const flyoutRef = useRef<HTMLDivElement>(null);

    // Dynamic granted admin modules (both expandable categories & single top-level items)
    const dynamicGrantedItems = useMemo(() => {
        if (!grantedModules || grantedModules.length === 0) return [];
        const grantedSet = new Set(grantedModules.map((m) => m.name.toLowerCase()));

        const items: Array<
            | {
                type: "category";
                title: string;
                icon: React.ReactNode;
                subItems: Array<{
                    title: string;
                    icon: React.ReactNode;
                    href: string;
                }>;
            }
            | {
                type: "single";
                title: string;
                icon: React.ReactNode;
                href: string;
            }
        > = [];

        for (const item of adminMenuItems) {
            if (item.title === "Dashboard") continue;

            if (item.subItems && item.subItems.length > 0) {
                const validSubs = item.subItems
                    .filter((sub) => grantedSet.has(sub.title.toLowerCase()))
                    .map((sub) => {
                        const slug = sub.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                        const targetHref = MODULE_ROUTE_MAP[sub.title] || (slug ? `/employee-dashboard/granted/${slug}` : "/employee-dashboard/granted");
                        return {
                            title: sub.title,
                            icon: sub.icon,
                            href: targetHref,
                        };
                    });

                if (validSubs.length > 0) {
                    items.push({
                        type: "category",
                        title: item.title,
                        icon: item.icon,
                        subItems: validSubs,
                    });
                }
            } else {
                if (grantedSet.has(item.title.toLowerCase())) {
                    const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                    const targetHref = MODULE_ROUTE_MAP[item.title] || (slug ? `/employee-dashboard/granted/${slug}` : "/employee-dashboard/granted");
                    items.push({
                        type: "single",
                        title: item.title,
                        icon: item.icon,
                        href: targetHref,
                    });
                }
            }
        }

        return items;
    }, [grantedModules]);

    useEffect(() => {
        let active = true;

        async function loadPermissions() {
            try {
                const resp = await fetch("/api/employee/permissions", { cache: "no-store" });
                if (!resp.ok || !active) return;
                const data = await resp.json();
                if (active && Array.isArray(data.permissions)) {
                    const activeMods = data.permissions
                        .filter((p: { read?: boolean; write?: boolean; admin?: boolean }) => p.read || p.write || p.admin)
                        .map((p: { module: string; category: string }) => {
                            const slug = p.module.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                            return {
                                name: p.module,
                                category: p.category,
                                href: MODULE_ROUTE_MAP[p.module] || (slug ? `/employee-dashboard/granted/${slug}` : "/employee-dashboard/granted"),
                            };
                        });
                    setGrantedModules(activeMods);
                }
            } catch (e) {
                console.error("Error loading granted permissions for employee sidebar:", e);
            }
        }
        void loadPermissions();
        return () => {
            active = false;
        };
    }, []);

    const activeParent = useMemo(() => {
        for (const item of menuItems) {
            if ("subItems" in item && item.subItems && pickActiveSubHref(pathname, item.subItems)) {
                return item.title;
            }
        }
        for (const cat of dynamicGrantedItems) {
            if (cat.type === "category" && pickActiveSubHref(pathname, cat.subItems)) {
                return cat.title;
            }
        }
        return null;
    }, [pathname, dynamicGrantedItems]);

    const openSection =
        toggleState && toggleState.path === pathname ? toggleState.title : activeParent;

    const activeFlyout =
        collapsed && flyout && flyout.path === pathname ? flyout : null;

    const activeFlyoutItem: {
        title: string;
        subItems: Array<{ title: string; icon: React.ReactNode; href: string }>;
    } | null = (() => {
        if (!activeFlyout) return null;
        for (const item of menuItems) {
            if ("subItems" in item && item.subItems && item.title === activeFlyout.title) {
                return { title: item.title, subItems: item.subItems };
            }
        }
        for (const cat of dynamicGrantedItems) {
            if (cat.type === "category" && cat.title === activeFlyout.title) {
                return { title: cat.title, subItems: cat.subItems };
            }
        }
        return null;
    })();

    const activeFlyoutSubHref = activeFlyoutItem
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
            const estimatedHeight = Math.min(subItemCount * 36 + 52, 420);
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

    const isActive = (href: string) => {
        if (!pathname) return false;
        if (href === "/employee-dashboard") {
            return pathname === "/employee-dashboard";
        }
        return pathname === href || pathname.startsWith(`${href}/`);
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
                    className={`relative z-10 h-14 shrink-0 flex items-center bg-white border-b border-gray-200/80 ${
                        collapsed ? "justify-between px-4 lg:justify-center lg:px-2" : "justify-between px-4"
                    }`}
                >
                    <Link
                        href="/employee-dashboard"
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
                        className="lg:hidden p-1 rounded-[6px] text-[#262626] hover:text-black hover:bg-[#F5F5F7] transition-colors cursor-pointer"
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
                        const activeSubHref = "subItems" in item && item.subItems
                            ? pickActiveSubHref(pathname, item.subItems)
                            : null;
                        const isItemActive = item.href ? isActive(item.href) : activeSubHref !== null;

                        if (!("subItems" in item) || !item.subItems) {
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
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-[13px] transition-all duration-200 ${
                                        collapsed ? "lg:justify-center lg:px-0" : ""
                                    } ${
                                        isItemActive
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
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[6px] text-[13px] transition-all duration-200 cursor-pointer ${
                                        collapsed ? "lg:justify-center lg:px-0" : ""
                                    } ${
                                        isItemActive || activeFlyout?.title === item.title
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
                                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
                                            sectionOpen ? "rotate-180" : ""
                                        } ${collapsed ? "lg:hidden" : ""}`}
                                    />
                                </button>

                                <div
                                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
                                        sectionOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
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
                                                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[5px] text-[12.5px] transition-colors duration-150 ${
                                                            subActive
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

                    {/* DYNAMIC GRANTED ADMIN MODULES */}
                    {dynamicGrantedItems.length > 0 && (
                        <>
                            <div className={`pt-2.5 pb-1 px-2.5 ${collapsed ? "lg:hidden" : ""}`}>
                                <p className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8]/80">
                                    Granted Access
                                </p>
                            </div>
                            <div className={`hidden ${collapsed ? "lg:block" : ""} my-2 border-t border-white/10`} />
                        </>
                    )}

                    {dynamicGrantedItems.map((item) => {
                        if (item.type === "single") {
                            const itemActive = isActive(item.href);
                            return (
                                <Link
                                    key={item.title}
                                    href={item.href}
                                    onClick={() => {
                                        setFlyout(null);
                                        onClose();
                                    }}
                                    title={collapsed ? item.title : undefined}
                                    aria-label={item.title}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-[13px] transition-all duration-200 ${
                                        collapsed ? "lg:justify-center lg:px-0" : ""
                                    } ${
                                        itemActive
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

                        const activeSubHref = pickActiveSubHref(pathname, item.subItems);
                        const sectionOpen = openSection === item.title;
                        const sectionActive = activeSubHref !== null;

                        return (
                            <div key={item.title}>
                                <button
                                    type="button"
                                    onClick={(e) => toggleSection(item.title, item.subItems.length, e)}
                                    title={collapsed ? item.title : undefined}
                                    aria-label={item.title}
                                    aria-expanded={collapsed ? activeFlyout?.title === item.title : sectionOpen}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[6px] text-[13px] transition-all duration-200 cursor-pointer ${
                                        collapsed ? "lg:justify-center lg:px-0" : ""
                                    } ${
                                        sectionActive || activeFlyout?.title === item.title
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
                                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
                                            sectionOpen ? "rotate-180" : ""
                                        } ${collapsed ? "lg:hidden" : ""}`}
                                    />
                                </button>

                                <div
                                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
                                        sectionOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                                    } ${collapsed ? "lg:hidden" : ""}`}
                                >
                                    <div className="min-h-0 overflow-hidden">
                                        <div className="ml-3 pl-2.5 border-l border-white/15 mt-0.5 space-y-0.5 pb-0.5">
                                            {item.subItems.map((sub) => {
                                                const subActive = activeSubHref === sub.href;
                                                return (
                                                    <Link
                                                        key={sub.title}
                                                        href={sub.href}
                                                        onClick={onClose}
                                                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[5px] text-[12.5px] transition-colors duration-150 ${
                                                            subActive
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
                        className={`flex w-full items-center px-3 py-1.5 rounded-[6px] text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ${
                            collapsed ? "justify-center px-0" : "justify-between"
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
                    className="hidden lg:block fixed left-[74px] z-[60] w-56 max-h-[calc(100vh-24px)] overflow-y-auto rounded-[8px] bg-[#04163b] text-white border border-white/15 shadow-2xl"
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
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-[13px] transition-colors ${
                                        subActive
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

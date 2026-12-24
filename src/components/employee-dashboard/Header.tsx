"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Calendar, ChevronDown, LogOut, Menu, Monitor, Moon, Sun, User } from "lucide-react";
import { useEmployeeTheme, type EmployeeThemeMode } from "@/context/EmployeeThemeContext";

const PAGE_HEADERS: Record<string, { title: string; subtitle?: string }> = {
    "/employee-dashboard": {
        title: "Dashboard",
        subtitle: "Your work summary",
    },
    "/employee-dashboard/profile": {
        title: "My Profile",
        subtitle: "Your personal and work information on file",
    },
    "/employee-dashboard/change-password": {
        title: "Change Password",
        subtitle: "Update your portal login password",
    },
    "/employee-dashboard/attendance": {
        title: "My Attendance",
        subtitle: "Check in, view calendar, and track your monthly record",
    },
    "/employee-dashboard/leave": {
        title: "Leave Request",
        subtitle: "Apply for leave and view your balance",
    },
    "/employee-dashboard/history": {
        title: "Leave History",
        subtitle: "Past, rejected, and withdrawn leave requests",
    },
    "/employee-dashboard/tasks": {
        title: "My Tasks",
    },
    "/employee-dashboard/my-work": {
        title: "My Work",
        subtitle: "Your assigned work and activity",
    },
    "/employee-dashboard/amc-work": {
        title: "AMC Work",
        subtitle: "Assigned AMC service visits and updates",
    },
    "/employee-dashboard/without-amc-work": {
        title: "Without AMC Work",
        subtitle: "On-demand service jobs and field tasks",
    },
    "/employee-dashboard/colleague-connect": {
        title: "Colleague Connect",
        subtitle: "Team directory and announcements",
    },
    "/employee-dashboard/task-history": {
        title: "Task History",
        subtitle: "Completed tasks assigned to you",
    },
    "/employee-dashboard/add-expense": {
        title: "Monthly Expenses",
        subtitle: "Add expenses for the month and submit in one batch for approval",
    },
    "/employee-dashboard/approved-expense": {
        title: "Approved Expense",
        subtitle: "Claimed and approved amounts for admin-approved expenses",
    },
    "/employee-dashboard/expense-history": {
        title: "Approved Expense",
        subtitle: "Claimed and approved amounts for admin-approved expenses",
    },
    "/employee-dashboard/monthly-history": {
        title: "Monthly History",
        subtitle: "Month-wise total, approved and rejected expenses",
    },
    "/employee-dashboard/reject-expense": {
        title: "Reject Expense",
        subtitle: "Expenses that were rejected for this month",
    },
    "/employee-dashboard/granted": {
        title: "Granted Workspace",
        subtitle: "Admin modules enabled for your role",
    },
};

function getPageHeader(pathname: string) {
    if (PAGE_HEADERS[pathname]) return PAGE_HEADERS[pathname];

    const match = Object.entries(PAGE_HEADERS)
        .filter(([path]) => path !== "/employee-dashboard")
        .sort((a, b) => b[0].length - a[0].length)
        .find(([path]) => pathname === path || pathname.startsWith(`${path}/`));

    return match?.[1] ?? PAGE_HEADERS["/employee-dashboard"];
}

type EmployeeSession = {
    name: string;
    employeeId: string;
    email: string;
    profilePhotoUrl?: string;
};

type EmployeeNotification = {
    id: number;
    type: string;
    title: string;
    message: string;
    href: string | null;
    isRead: boolean;
    createdAt: string;
};

function formatNotificationRelativeTime(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin} min ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hr ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay === 1) return "Yesterday";
    if (diffDay < 7) return `${diffDay} days ago`;
    return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function displayName(session: EmployeeSession | null): string {
    if (!session) return "Employee";
    const name = session.name.trim();
    if (name) return name;
    if (session.employeeId.trim()) return session.employeeId;
    return "Employee";
}

function avatarInitial(session: EmployeeSession | null): string {
    const label = displayName(session);
    return label.charAt(0).toUpperCase() || "E";
}

export default function EmployeeHeader({ onMenuClick }: { onMenuClick: () => void }) {
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [employee, setEmployee] = useState<EmployeeSession | null>(null);
    const [notifications, setNotifications] = useState<EmployeeNotification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notificationsLoading, setNotificationsLoading] = useState(false);
    const [markingAllRead, setMarkingAllRead] = useState(false);
    const { mode: themeMode, setMode: setThemeMode } = useEmployeeTheme();
    const router = useRouter();
    const pathname = usePathname();
    const pageHeader = useMemo(() => getPageHeader(pathname), [pathname]);

    useEffect(() => {
        let active = true;

        const loadEmployee = async () => {
            try {
                const response = await fetch("/api/employee-auth/me", { cache: "no-store" });
                if (!active) return;

                if (response.status === 403) {
                    const data = await response.json().catch(() => ({}));
                    if (data.portalBlocked) {
                        await fetch("/api/logout", { method: "POST" }).catch(() => undefined);
                        router.replace("/admin-login");
                        router.refresh();
                    }
                    return;
                }

                if (!response.ok) return;

                const data = await response.json();
                setEmployee({
                    name: typeof data.name === "string" ? data.name : "",
                    employeeId: typeof data.employeeId === "string" ? data.employeeId : "",
                    email: typeof data.email === "string" ? data.email : "",
                    profilePhotoUrl: typeof data.profilePhotoUrl === "string" ? data.profilePhotoUrl : "",
                });
            } catch {
                // Keep fallback label if session fetch fails.
            }
        };

        void loadEmployee();
        return () => {
            active = false;
        };
    }, [router]);

    const loadNotifications = useCallback(async (silent = false) => {
        if (!silent) setNotificationsLoading(true);
        try {
            const response = await fetch("/api/employee/notifications", { cache: "no-store" });
            if (!response.ok) return;
            const data = await response.json();
            setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
            setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
        } catch {
            // Keep previous notifications on transient failures.
        } finally {
            if (!silent) setNotificationsLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;

        const fetchInitialNotifications = async () => {
            try {
                const response = await fetch("/api/employee/notifications", { cache: "no-store" });
                if (!response.ok) return;
                const data = await response.json();
                if (active) {
                    setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
                    setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
                }
            } catch {
                // Keep previous notifications on transient failures.
            }
        };

        void fetchInitialNotifications();
        const interval = window.setInterval(() => {
            if (active) {
                void loadNotifications(true);
            }
        }, 60_000);

        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [loadNotifications]);

    const handleToggleNotifications = () => {
        const nextOpen = !showNotifications;
        setShowNotifications(nextOpen);
        setShowProfileMenu(false);
        if (nextOpen) {
            void loadNotifications(true);
        }
    };

    const handleMarkAllRead = async () => {
        if (unreadCount === 0 || markingAllRead) return;
        try {
            setMarkingAllRead(true);
            const response = await fetch("/api/employee/notifications", { method: "PATCH" });
            if (!response.ok) return;
            const data = await response.json();
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
        } catch {
            // Ignore — user can retry.
        } finally {
            setMarkingAllRead(false);
        }
    };

    const handleNotificationClick = async (notification: EmployeeNotification) => {
        if (!notification.isRead) {
            try {
                const response = await fetch(`/api/employee/notifications/${notification.id}`, {
                    method: "PATCH",
                });
                if (response.ok) {
                    const data = await response.json();
                    setNotifications((prev) =>
                        prev.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n)),
                    );
                    setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
                }
            } catch {
                // Still navigate even if mark-read fails.
            }
        }

        setShowNotifications(false);
        if (notification.href) {
            router.push(notification.href);
        }
    };

    const employeeName = useMemo(() => displayName(employee), [employee]);
    const initial = useMemo(() => avatarInitial(employee), [employee]);

    useEffect(() => {
        const handlePhotoUpdated = (event: Event) => {
            const detail = (event as CustomEvent<{ profilePhotoUrl?: string }>).detail;
            const nextUrl = typeof detail?.profilePhotoUrl === "string" ? detail.profilePhotoUrl : "";
            setEmployee((prev) => (prev ? { ...prev, profilePhotoUrl: nextUrl } : prev));
        };
        window.addEventListener("employee-profile-photo-updated", handlePhotoUpdated);
        return () => window.removeEventListener("employee-profile-photo-updated", handlePhotoUpdated);
    }, []);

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
            setShowNotifications(false);
            router.replace("/admin-login");
            router.refresh();
        }
    };

    return (
        <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#0f172a]/95 transition-colors">
            <div className="flex items-center justify-between gap-2.5 px-3 sm:px-4 lg:px-5 h-14">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <button
                        type="button"
                        onClick={onMenuClick}
                        className="lg:hidden p-2 -ml-1.5 rounded-[6px] text-[#262626] hover:text-black hover:bg-[#F5F5F7] dark:text-slate-200 dark:hover:text-white dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer shrink-0"
                        aria-label="Open menu"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    <div className="min-w-0">
                        <span className="block text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] dark:text-[#38bdf8] truncate">
                            {pathname === "/employee-dashboard/tasks" && employee && employeeName !== "Employee"
                                ? `Tasks — ${employeeName}`
                                : "VIROS ONE Workspace"}
                        </span>
                        <h1 className="truncate text-[15px] sm:text-lg font-semibold text-[#1a1a1a] dark:text-white leading-tight tracking-tight">
                            {pageHeader.title}
                        </h1>
                    </div>
                </div>

                {/* Right */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {/* Notifications */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={handleToggleNotifications}
                            aria-label="Notifications"
                            className="relative p-2 rounded-full text-[#262626] hover:text-[#0078D4] hover:bg-[#F5F5F7] dark:text-slate-200 dark:hover:text-[#38bdf8] dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                            <Bell className="w-5 h-5" />
                            {unreadCount > 0 && (
                                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 bg-red-500 text-white text-[10px] font-semibold rounded-full flex items-center justify-center">
                                    {unreadCount > 9 ? "9+" : unreadCount}
                                </span>
                            )}
                        </button>

                        {showNotifications && (
                            <>
                                <div
                                    className="fixed inset-0 z-10 bg-black/20 sm:bg-transparent"
                                    onClick={() => setShowNotifications(false)}
                                />
                                <div className="fixed left-1/2 top-[4.5rem] z-20 w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 rounded-[8px] border border-gray-200/80 bg-white shadow-lg overflow-hidden dark:border-white/15 dark:bg-[#111a2e] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-84 sm:max-w-none sm:translate-x-0">
                                    <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
                                        <p className="text-sm font-semibold text-[#1a1a1a] dark:text-white">Notifications</p>
                                        {unreadCount > 0 ? (
                                            <button
                                                type="button"
                                                onClick={() => void handleMarkAllRead()}
                                                disabled={markingAllRead}
                                                className="text-xs text-[#0078D4] dark:text-[#38bdf8] font-medium hover:underline disabled:opacity-50 cursor-pointer"
                                            >
                                                {markingAllRead ? "Updating…" : "Mark all read"}
                                            </button>
                                        ) : null}
                                    </div>
                                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-white/10">
                                        {notificationsLoading && notifications.length === 0 ? (
                                            <p className="px-4 py-6 text-sm text-[#616161] dark:text-slate-400 text-center">Loading…</p>
                                        ) : notifications.length === 0 ? (
                                            <p className="px-4 py-6 text-sm text-[#616161] dark:text-slate-400 text-center">
                                                No notifications yet
                                            </p>
                                        ) : (
                                            notifications.map((n) => (
                                                <button
                                                    key={n.id}
                                                    type="button"
                                                    onClick={() => void handleNotificationClick(n)}
                                                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#F5F5F7] dark:hover:bg-white/[0.05] transition-colors cursor-pointer ${
                                                        n.isRead ? "" : "bg-[#0078D4]/[0.04] dark:bg-[#0078D4]/15"
                                                    }`}
                                                >
                                                    <div
                                                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                                            n.isRead ? "bg-gray-300 dark:bg-slate-600" : "bg-[#0078D4] dark:bg-[#38bdf8]"
                                                        }`}
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium text-[#1a1a1a] dark:text-white">{n.title}</p>
                                                        <p className="text-xs text-[#616161] dark:text-slate-300 mt-0.5 line-clamp-2">
                                                            {n.message}
                                                        </p>
                                                        <p className="text-[11px] text-[#616161]/80 dark:text-slate-400 mt-1">
                                                            {formatNotificationRelativeTime(n.createdAt)}
                                                        </p>
                                                    </div>
                                                </button>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Profile */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => {
                                setShowProfileMenu(!showProfileMenu);
                                setShowNotifications(false);
                            }}
                            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full border border-transparent hover:border-gray-200 hover:bg-[#F5F5F7] text-[#262626] dark:text-slate-200 dark:hover:border-white/15 dark:hover:bg-white/10 transition-all cursor-pointer"
                        >
                            <div className="w-8 h-8 bg-[#0078D4] rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0 shadow-xs overflow-hidden">
                                {employee?.profilePhotoUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={employee.profilePhotoUrl}
                                        alt={employeeName}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    initial
                                )}
                            </div>
                            <span className="hidden sm:block text-sm font-medium text-[#1a1a1a] dark:text-white max-w-[140px] truncate">
                                {employeeName}
                            </span>
                            <ChevronDown
                                className={`w-4 h-4 text-[#616161] dark:text-slate-400 transition-transform duration-150 ${
                                    showProfileMenu ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {showProfileMenu && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setShowProfileMenu(false)} />
                                <div className="absolute right-0 mt-2 w-60 bg-white rounded-[8px] shadow-lg border border-gray-200/80 py-1.5 z-20 dark:bg-[#111a2e] dark:border-white/15">
                                    <div className="px-4 py-2 border-b border-gray-100 dark:border-white/10">
                                        <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white truncate">
                                            {employeeName}
                                        </p>
                                        <p className="text-[11px] text-[#616161] dark:text-slate-400 truncate">
                                            {employee?.employeeId || "Staff Member"}
                                        </p>
                                    </div>

                                    {/* Theme Switcher */}
                                    <div className="px-3 py-2 border-b border-gray-100 dark:border-white/10">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161] dark:text-slate-400 mb-1.5 px-1">
                                            Appearance
                                        </p>
                                        <div className="grid grid-cols-3 gap-1 rounded-[6px] bg-[#F5F5F7] p-1 dark:bg-white/[0.06]">
                                            {(
                                                [
                                                    { id: "light", label: "Light", icon: Sun },
                                                    { id: "dark", label: "Dark", icon: Moon },
                                                    { id: "system", label: "Auto", icon: Monitor },
                                                ] as Array<{ id: EmployeeThemeMode; label: string; icon: typeof Sun }>
                                            ).map((opt) => {
                                                const Icon = opt.icon;
                                                const active = themeMode === opt.id;
                                                return (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() => setThemeMode(opt.id)}
                                                        className={`flex items-center justify-center gap-1 rounded-[5px] py-1 text-[11px] font-medium transition-all cursor-pointer ${
                                                            active
                                                                ? "bg-white text-[#0078D4] shadow-2xs dark:bg-[#0078D4] dark:text-white"
                                                                : "text-[#616161] hover:text-[#1a1a1a] dark:text-slate-300 dark:hover:text-white"
                                                        }`}
                                                    >
                                                        <Icon className="w-3 h-3" aria-hidden />
                                                        <span>{opt.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <Link
                                        href="/employee-dashboard/profile"
                                        onClick={() => setShowProfileMenu(false)}
                                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#262626] hover:bg-[#F5F5F7] hover:text-[#0078D4] dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-[#38bdf8] transition-colors"
                                    >
                                        <User className="w-4 h-4" />
                                        <span>My Profile</span>
                                    </Link>
                                    <Link
                                        href="/employee-dashboard/attendance"
                                        onClick={() => setShowProfileMenu(false)}
                                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#262626] hover:bg-[#F5F5F7] hover:text-[#0078D4] dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-[#38bdf8] transition-colors"
                                    >
                                        <Calendar className="w-4 h-4" />
                                        <span>Attendance</span>
                                    </Link>
                                    <div className="border-t border-gray-100 dark:border-white/10 mt-1 pt-1">
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-rose-400 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                                        >
                                            <LogOut className="w-4 h-4" />
                                            <span>Sign Out</span>
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}

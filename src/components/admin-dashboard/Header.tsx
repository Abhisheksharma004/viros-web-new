"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    Menu,
    Bell,
    ChevronDown,
    Settings,
    ExternalLink,
    LogOut,
    Globe,
    Sun,
    Moon,
    Monitor,
} from "lucide-react";
import { getAdminPageMeta } from "@/lib/adminPageMeta";
import type { AdminNotificationRow } from "@/lib/adminNotifications";
import { useAdminTheme, type AdminThemeMode } from "@/context/AdminThemeContext";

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

export default function AdminHeader({ onMenuClick }: { onMenuClick: () => void }) {
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [adminEmail, setAdminEmail] = useState("");
    const [adminName, setAdminName] = useState("");
    const { mode: themeMode, setMode: setThemeMode } = useAdminTheme();

    const [notifications, setNotifications] = useState<AdminNotificationRow[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notificationsLoading, setNotificationsLoading] = useState(false);
    const [markingAllRead, setMarkingAllRead] = useState(false);

    const router = useRouter();
    const pathname = usePathname();
    const pageMeta = getAdminPageMeta(pathname);

    const avatarLetter = (adminName?.[0] || adminEmail?.[0] || "A").toUpperCase();

    const loadNotifications = useCallback(async (silent = false) => {
        if (!silent) setNotificationsLoading(true);
        try {
            const resp = await fetch("/api/admin/notifications", { cache: "no-store" });
            if (!resp.ok) return;
            const data = (await resp.json()) as { notifications: AdminNotificationRow[]; unreadCount: number };
            setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
            setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
        } catch (err) {
            console.error("Error loading admin notifications:", err);
        } finally {
            if (!silent) setNotificationsLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;

        const fetchCurrentAdmin = async () => {
            try {
                const response = await fetch("/api/auth/me", { method: "GET" });
                if (!response.ok) return;
                const data = await response.json();
                if (active) {
                    setAdminEmail(data.email || "");
                    setAdminName(data.name || "");
                }
            } catch {
                // Keep fallback label when request fails.
            }
        };

        const fetchInitialNotifications = async () => {
            try {
                const resp = await fetch("/api/admin/notifications", { cache: "no-store" });
                if (!resp.ok) return;
                const data = (await resp.json()) as { notifications: AdminNotificationRow[]; unreadCount: number };
                if (active) {
                    setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
                    setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
                }
            } catch (err) {
                console.error("Error loading admin notifications:", err);
            }
        };

        void fetchCurrentAdmin();
        void fetchInitialNotifications();

        const timer = setInterval(() => {
            if (active) {
                void loadNotifications(true);
            }
        }, 30_000);

        return () => {
            active = false;
            clearInterval(timer);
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
            const resp = await fetch("/api/admin/notifications", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "mark_all_read" }),
            });
            if (resp.ok) {
                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })).slice(0, 10));
                setUnreadCount(0);
            }
        } catch (err) {
            console.error("Error marking all read:", err);
        } finally {
            setMarkingAllRead(false);
        }
    };

    const handleNotificationClick = async (n: AdminNotificationRow) => {
        if (!n.isRead) {
            setNotifications((prev) =>
                prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)),
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
            void fetch(`/api/admin/notifications/${n.id}`, { method: "PATCH" }).catch(() => {});
        }

        setShowNotifications(false);
        if (n.href) {
            router.push(n.href);
        }
    };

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
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                        type="button"
                        onClick={onMenuClick}
                        className="lg:hidden p-2 -ml-2 rounded-[8px] text-[#262626] hover:text-black hover:bg-[#F5F5F7] dark:text-slate-200 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                        aria-label="Open menu"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    <div className="min-w-0">
                        <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] dark:text-[#38bdf8]">
                            VIROS ONE Operations
                        </span>
                        <h1 className="truncate text-base sm:text-lg font-semibold text-[#1a1a1a] dark:text-white tracking-tight">
                            {pageMeta.title}
                        </h1>
                    </div>
                </div>

                {/* Right */}
                <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                    <Link
                        href="/dashboard"
                        className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-medium text-[#262626] hover:border-[#0078D4]/50 hover:text-[#0078D4] dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-[#38bdf8]/50 dark:hover:text-[#38bdf8] transition-colors"
                    >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Website CMS</span>
                    </Link>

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
                                <div className="fixed left-1/2 top-[4.5rem] z-20 w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 rounded-[14px] border border-gray-200/80 bg-white shadow-lg overflow-hidden sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-84 sm:max-w-none sm:translate-x-0">
                                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                                        <p className="text-sm font-semibold text-[#1a1a1a]">Notifications</p>
                                        {unreadCount > 0 ? (
                                            <button
                                                type="button"
                                                onClick={() => void handleMarkAllRead()}
                                                disabled={markingAllRead}
                                                className="text-xs text-[#0078D4] font-medium hover:underline disabled:opacity-50 cursor-pointer"
                                            >
                                                {markingAllRead ? "Updating…" : "Mark all read"}
                                            </button>
                                        ) : null}
                                    </div>
                                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                                        {notificationsLoading && notifications.length === 0 ? (
                                            <p className="px-4 py-6 text-sm text-[#616161] text-center">Loading…</p>
                                        ) : notifications.length === 0 ? (
                                            <p className="px-4 py-6 text-sm text-[#616161] text-center">
                                                No notifications yet
                                            </p>
                                        ) : (
                                            notifications.map((n) => (
                                                <button
                                                    key={n.id}
                                                    type="button"
                                                    onClick={() => void handleNotificationClick(n)}
                                                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#F5F5F7] transition-colors cursor-pointer ${
                                                        n.isRead ? "" : "bg-[#0078D4]/[0.04]"
                                                    }`}
                                                >
                                                    <div
                                                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                                            n.isRead ? "bg-gray-300" : "bg-[#0078D4]"
                                                        }`}
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium text-[#1a1a1a]">{n.title}</p>
                                                        <p className="text-xs text-[#616161] mt-0.5 line-clamp-2">
                                                            {n.message}
                                                        </p>
                                                        <p className="text-[11px] text-[#616161]/80 mt-1">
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
                            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full border border-transparent hover:border-gray-200 hover:bg-[#F5F5F7] text-[#262626] transition-all cursor-pointer"
                        >
                            <div className="w-8 h-8 bg-[#0078D4] rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0 shadow-xs">
                                {avatarLetter}
                            </div>
                            <span className="hidden sm:block text-sm font-medium text-[#1a1a1a] max-w-[140px] truncate">
                                {adminName || "Administrator"}
                            </span>
                            <ChevronDown
                                className={`w-4 h-4 text-[#616161] transition-transform duration-150 ${
                                    showProfileMenu ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {showProfileMenu && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setShowProfileMenu(false)} />
                                <div className="absolute right-0 mt-2 w-60 bg-white rounded-[14px] shadow-lg border border-gray-200/80 py-1.5 z-20 dark:bg-[#111a2e] dark:border-white/15">
                                    <div className="px-4 py-2 border-b border-gray-100 dark:border-white/10">
                                        <p className="text-xs font-semibold text-[#1a1a1a] dark:text-white truncate">
                                            {adminName || "Administrator"}
                                        </p>
                                        <p className="text-[11px] text-[#616161] dark:text-slate-400 truncate">
                                            {adminEmail || "Super Admin"}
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
                                                ] as Array<{ id: AdminThemeMode; label: string; icon: typeof Sun }>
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
                                        href="/admin-dashboard/settings"
                                        onClick={() => setShowProfileMenu(false)}
                                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#262626] hover:bg-[#F5F5F7] hover:text-[#0078D4] dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-[#38bdf8] transition-colors"
                                    >
                                        <Settings className="w-4 h-4" />
                                        <span>Settings</span>
                                    </Link>
                                    <Link
                                        href="/dashboard"
                                        onClick={() => setShowProfileMenu(false)}
                                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#262626] hover:bg-[#F5F5F7] hover:text-[#0078D4] dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-[#38bdf8] transition-colors"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                        <span>Website CMS</span>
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

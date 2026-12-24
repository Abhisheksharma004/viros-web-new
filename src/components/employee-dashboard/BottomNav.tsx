"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck2, ClipboardList, Home, LayoutGrid, Wallet } from "lucide-react";

const navItems = [
    {
        title: "Home",
        href: "/employee-dashboard",
        match: (path: string) => path === "/employee-dashboard",
        icon: Home,
    },
    {
        title: "Attend",
        href: "/employee-dashboard/attendance",
        match: (path: string) =>
            path === "/employee-dashboard/attendance" ||
            path.startsWith("/employee-dashboard/leave") ||
            path.startsWith("/employee-dashboard/history"),
        icon: CalendarCheck2,
    },
    {
        title: "Tasks",
        href: "/employee-dashboard/tasks",
        match: (path: string) =>
            path.startsWith("/employee-dashboard/tasks") ||
            path.startsWith("/employee-dashboard/task-history"),
        icon: ClipboardList,
    },
    {
        title: "Expense",
        href: "/employee-dashboard/add-expense",
        match: (path: string) =>
            path.startsWith("/employee-dashboard/add-expense") ||
            path.startsWith("/employee-dashboard/approved-expense") ||
            path.startsWith("/employee-dashboard/expense-history") ||
            path.startsWith("/employee-dashboard/monthly-history") ||
            path.startsWith("/employee-dashboard/reject-expense"),
        icon: Wallet,
    },
];

export default function EmployeeBottomNav({ onMoreClick }: { onMoreClick?: () => void }) {
    const pathname = usePathname() ?? "";
    const isPrimaryActive = navItems.some((item) => item.match(pathname));
    const isMoreActive = !isPrimaryActive && pathname.startsWith("/employee-dashboard/");

    return (
        <nav
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
            aria-label="Mobile navigation"
        >
            <div className="pointer-events-auto relative mx-auto max-w-md overflow-hidden rounded-full border border-white/65 bg-[linear-gradient(135deg,rgba(255,255,255,0.52)_0%,rgba(255,255,255,0.18)_48%,rgba(255,255,255,0.34)_100%)] p-1.5 backdrop-blur-xl backdrop-saturate-200 backdrop-contrast-[1.06] shadow-[0_16px_42px_rgba(4,22,59,0.18),0_2px_10px_rgba(4,22,59,0.08),inset_0_2px_2px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(255,255,255,0.38)] dark:border-white/20 dark:bg-[linear-gradient(135deg,rgba(15,23,42,0.72)_0%,rgba(15,23,42,0.46)_48%,rgba(30,41,59,0.62)_100%)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45),inset_0_1.5px_1px_rgba(255,255,255,0.22),inset_0_-1.5px_3px_rgba(255,255,255,0.08)]">
                {/* Top & bottom liquid-glass specular rim */}
                <div
                    className="pointer-events-none absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white to-transparent opacity-90 dark:opacity-35"
                    aria-hidden
                />
                <div
                    className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/20"
                    aria-hidden
                />
                <div className="relative grid grid-cols-5 items-stretch gap-1">
                    {navItems.map((item) => {
                        const active = item.match(pathname);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-label={item.title}
                                title={item.title}
                                className={`flex min-w-0 items-center justify-center rounded-full py-2.5 transition-all duration-200 touch-manipulation active:scale-[0.93] ${active
                                    ? "border border-white/80 bg-white/45 text-[#0078D4] backdrop-blur-md shadow-[0_4px_14px_rgba(4,22,59,0.10),inset_0_1.5px_1px_rgba(255,255,255,1),inset_0_-1px_2px_rgba(4,22,59,0.04)] dark:border-white/25 dark:bg-white/15 dark:text-[#38bdf8] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.3)]"
                                    : "border border-transparent text-[#04163b]/75 hover:bg-white/25 hover:text-[#04163b] dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white"
                                    }`}
                            >
                                <Icon
                                    className="h-5 w-5 shrink-0"
                                    strokeWidth={active ? 2.25 : 1.85}
                                    aria-hidden
                                />
                            </Link>
                        );
                    })}

                    <button
                        type="button"
                        onClick={onMoreClick}
                        title="More"
                        className={`flex min-w-0 items-center justify-center rounded-full py-2.5 transition-all duration-200 touch-manipulation active:scale-[0.93] cursor-pointer ${isMoreActive
                            ? "border border-white/80 bg-white/45 text-[#0078D4] backdrop-blur-md shadow-[0_4px_14px_rgba(4,22,59,0.10),inset_0_1.5px_1px_rgba(255,255,255,1),inset_0_-1px_2px_rgba(4,22,59,0.04)] dark:border-white/25 dark:bg-white/15 dark:text-[#38bdf8] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.3)]"
                            : "border border-transparent text-[#04163b]/75 hover:bg-white/25 hover:text-[#04163b] dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white"
                            }`}
                        aria-label="Open all modules menu"
                    >
                        <LayoutGrid
                            className="h-5 w-5 shrink-0"
                            strokeWidth={isMoreActive ? 2.25 : 1.85}
                            aria-hidden
                        />
                    </button>
                </div>
            </div>
        </nav>
    );
}

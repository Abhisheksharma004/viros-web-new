"use client";

import { useState } from "react";
import EmployeeSidebar from "@/components/employee-dashboard/Sidebar";
import EmployeeHeader from "@/components/employee-dashboard/Header";
import EmployeeBottomNav from "@/components/employee-dashboard/BottomNav";
import { EmployeeThemeProvider, useEmployeeTheme } from "@/context/EmployeeThemeContext";

function EmployeeDashboardShell({ children }: { children: React.ReactNode }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { resolvedTheme } = useEmployeeTheme();

    return (
        <div
            className={`flex h-dvh bg-[#F5F5F7] text-[#1a1a1a] overflow-hidden transition-colors duration-200 ${resolvedTheme === "dark" ? "emp-dark dark:bg-[#090f1d] dark:text-slate-100" : ""
                }`}
        >
            <EmployeeSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <EmployeeHeader onMenuClick={() => setSidebarOpen(true)} />
                <main className="flex-1 overflow-y-auto overflow-x-hidden p-2 pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:p-3 sm:pb-20 lg:p-3.5 lg:pb-3.5">
                    {children}
                </main>
                <EmployeeBottomNav onMoreClick={() => setSidebarOpen(true)} />
            </div>
        </div>
    );
}

export default function EmployeeDashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <EmployeeThemeProvider>
            <EmployeeDashboardShell>{children}</EmployeeDashboardShell>
        </EmployeeThemeProvider>
    );
}

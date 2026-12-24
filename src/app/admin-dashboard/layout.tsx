"use client";

import { useState } from "react";
import AdminSidebar from "@/components/admin-dashboard/Sidebar";
import AdminHeader from "@/components/admin-dashboard/Header";
import { AdminPermissionBypass } from "@/context/ModulePermissionContext";
import { AdminThemeProvider, useAdminTheme } from "@/context/AdminThemeContext";

function AdminDashboardShell({ children }: { children: React.ReactNode }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { resolvedTheme } = useAdminTheme();

    return (
        <div
            className={`flex h-screen bg-[#F5F5F7] text-[#1a1a1a] overflow-hidden antialiased transition-colors duration-200 ${
                resolvedTheme === "dark" ? "adm-dark dark:bg-[#090f1d] dark:text-slate-100" : ""
            }`}
        >
            <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <AdminHeader onMenuClick={() => setSidebarOpen(true)} />
                <main className="flex-1 overflow-y-auto p-2.5 sm:p-3.5 lg:p-4">
                    <div className="max-w-[1600px] mx-auto w-full">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}

export default function AdminDashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <AdminPermissionBypass>
            <AdminThemeProvider>
                <AdminDashboardShell>{children}</AdminDashboardShell>
            </AdminThemeProvider>
        </AdminPermissionBypass>
    );
}

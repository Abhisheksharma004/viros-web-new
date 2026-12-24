"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useModulePermission } from "@/context/ModulePermissionContext";
import {
    Users,
    UserPlus,
    Shield,
    ShieldCheck,
    Search,
    Filter,
    Key,
    Eye,
    Trash2,
    CheckCircle2,
    Clock,
    X,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    AlertCircle,
    UserCheck,
    UserX,
    Check,
    Loader2,
} from "lucide-react";

import { menuItems } from "@/components/admin-dashboard/Sidebar";

type UserRole = "Super Admin" | "System Admin" | "HR Manager" | "Asset Manager" | "Standard User";
type UserStatus = "Active" | "Suspended" | "Pending Invite";

interface SidebarModuleItem {
    name: string;
    category: string;
}

const SIDEBAR_MODULES: SidebarModuleItem[] = (() => {
    const list: SidebarModuleItem[] = [];
    menuItems.forEach((item) => {
        if (item.subItems && item.subItems.length > 0) {
            item.subItems.forEach((sub) => {
                list.push({
                    name: sub.title,
                    category: item.title,
                });
            });
        } else {
            list.push({
                name: item.title,
                category: item.title,
            });
        }
    });
    return list;
})();

interface PermissionScope {
    module: string;
    category: string;
    read: boolean;
    write: boolean;
    delete?: boolean;
    admin: boolean;
}

interface UserAccessItem {
    id: string;
    fullName: string;
    email: string;
    username: string;
    role: UserRole;
    status: UserStatus;
    department: string;
    lastActive: string;
    createdAt: string;
    permissions: PermissionScope[];
}

function createDefaultPermissions(): PermissionScope[] {
    return SIDEBAR_MODULES.map((m) => ({
        module: m.name,
        category: m.category,
        read: false,
        write: false,
        delete: false,
        admin: false,
    }));
}

function groupPermissionsByCategory(permissions: PermissionScope[]): Record<string, PermissionScope[]> {
    const map: Record<string, PermissionScope[]> = {};
    for (const p of permissions) {
        if (!map[p.category]) map[p.category] = [];
        map[p.category].push(p);
    }
    return map;
}

const INPUT_CLASS =
    "w-full px-3.5 py-2 rounded-[10px] border border-gray-300 bg-white text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all";

const FILTER_CONTROL_CLASS =
    "rounded-[10px] border border-gray-200 bg-[#F5F5F7]/70 px-3 py-1.5 text-xs sm:text-sm text-[#1a1a1a] placeholder:text-[#616161] outline-none transition focus:bg-white focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";

function PermissionMatrix({
    permissions,
    onChange,
}: {
    permissions: PermissionScope[];
    onChange: (updated: PermissionScope[]) => void;
}) {
    const grouped = useMemo(() => groupPermissionsByCategory(permissions), [permissions]);

    const updateFlag = (
        moduleName: string,
        flag: "read" | "write" | "delete" | "admin",
        checked: boolean,
    ) => {
        const updated = permissions.map((p) => {
            if (p.module !== moduleName) return p;
            if (flag === "admin" && checked) {
                return { ...p, admin: true, read: true, write: true, delete: true };
            }
            return { ...p, [flag]: checked };
        });
        onChange(updated);
    };

    return (
        <div className="overflow-y-auto rounded-[12px] border border-gray-200/80 divide-y divide-gray-100 text-sm flex-1 max-h-[270px]">
            {Object.entries(grouped).map(([category, items]) => (
                <div key={category} className="bg-white">
                    <div className="bg-[#F5F5F7] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0078D4] border-y border-gray-200/70 sticky top-0 z-10">
                        {category}
                    </div>
                    <div className="divide-y divide-gray-100">
                        {items.map((perm) => (
                            <div
                                key={perm.module}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3.5 py-2.5 hover:bg-[#F5F5F7]/50"
                            >
                                <span className="font-medium text-[#1a1a1a] text-xs sm:text-sm">{perm.module}</span>
                                <div className="flex flex-wrap items-center gap-4 text-xs">
                                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={perm.read}
                                            onChange={(e) => updateFlag(perm.module, "read", e.target.checked)}
                                            className="h-3.5 w-3.5 rounded accent-[#0078D4] cursor-pointer"
                                        />
                                        <span className="font-medium text-[#262626]">Read</span>
                                    </label>
                                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={perm.write}
                                            onChange={(e) => updateFlag(perm.module, "write", e.target.checked)}
                                            className="h-3.5 w-3.5 rounded accent-[#0078D4] cursor-pointer"
                                        />
                                        <span className="font-medium text-[#262626]">Write</span>
                                    </label>
                                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(perm.delete)}
                                            onChange={(e) => updateFlag(perm.module, "delete", e.target.checked)}
                                            className="h-3.5 w-3.5 rounded accent-rose-600 cursor-pointer"
                                        />
                                        <span className="font-medium text-[#262626]">Delete</span>
                                    </label>
                                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={perm.admin}
                                            onChange={(e) => updateFlag(perm.module, "admin", e.target.checked)}
                                            className="h-3.5 w-3.5 rounded accent-[#04163b] cursor-pointer"
                                        />
                                        <span className="font-medium text-[#262626]">Admin</span>
                                    </label>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function UserAccessPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [users, setUsers] = useState<UserAccessItem[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState<string>("All");
    const [statusFilter, setStatusFilter] = useState<string>("All");
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

    // Modal state
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [viewingUser, setViewingUser] = useState<UserAccessItem | null>(null);
    const [editingUser, setEditingUser] = useState<UserAccessItem | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Form state for adding user via single Employee ID Search
    const [searchEmployeeId, setSearchEmployeeId] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [searchedEmployee, setSearchedEmployee] = useState<{
        employeeId: string;
        fullName: string;
        email: string;
        username: string;
        department: string;
    } | null>(null);
    const [lookupError, setLookupError] = useState("");

    const [newUserPermissions, setNewUserPermissions] = useState<PermissionScope[]>(createDefaultPermissions);

    const showToast = (msg: string) => {
        setToastMessage(msg);
        setTimeout(() => {
            setToastMessage(null);
        }, 3500);
    };

    const loadGrantedUsers = useCallback(async () => {
        try {
            const resp = await fetch("/api/admin/users", { cache: "no-store" });
            if (resp.ok) {
                const records: UserAccessItem[] = await resp.json();
                setUsers(records || []);
            }
        } catch (error) {
            console.error("Error loading granted users:", error);
        }
    }, []);

    useEffect(() => {
        let active = true;
        const fetchInitial = async () => {
            try {
                const resp = await fetch("/api/admin/users", { cache: "no-store" });
                if (resp.ok && active) {
                    const records: UserAccessItem[] = await resp.json();
                    if (active) setUsers(records || []);
                }
            } catch (error) {
                console.error("Error loading granted users:", error);
            }
        };
        void fetchInitial();
        return () => {
            active = false;
        };
    }, []);

    const handleEmployeeLookup = async (empId: string) => {
        const query = empId.trim();
        setSearchEmployeeId(query);
        setLookupError("");

        if (!query) {
            setSearchedEmployee(null);
            return;
        }

        setIsSearching(true);
        try {
            const resp = await fetch(`/api/admin/employees/lookup?employee_id=${encodeURIComponent(query)}`, {
                cache: "no-store",
            });

            if (resp.ok) {
                const data = await resp.json();
                setSearchedEmployee({
                    employeeId: data.employee_id,
                    fullName: data.full_name || `Employee ${data.employee_id}`,
                    email: data.official_email || `${data.employee_id.toLowerCase()}@viros.in`,
                    username: data.official_email ? data.official_email.split("@")[0] : data.employee_id.toLowerCase(),
                    department: data.department || "General",
                });
                setLookupError("");
            } else {
                const matchedUser = users.find(
                    (u) => u.id.toLowerCase() === query.toLowerCase() || u.username.toLowerCase() === query.toLowerCase(),
                );

                if (matchedUser) {
                    setSearchedEmployee({
                        employeeId: matchedUser.id,
                        fullName: matchedUser.fullName,
                        email: matchedUser.email,
                        username: matchedUser.username,
                        department: matchedUser.department,
                    });
                } else {
                    setSearchedEmployee(null);
                    setLookupError(`No employee found with ID "${query}" in database.`);
                }
            }
        } catch (err) {
            console.error("Employee lookup error:", err);
            setSearchedEmployee(null);
            setLookupError("Failed to lookup employee details. Check network connection.");
        } finally {
            setIsSearching(false);
        }
    };

    const filteredUsers = useMemo(() => {
        const q = searchQuery.toLowerCase();
        return users.filter((u) => {
            const matchesSearch =
                u.fullName.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.username.toLowerCase().includes(q) ||
                u.id.toLowerCase().includes(q);

            const matchesRole = roleFilter === "All" || u.role === roleFilter;
            const matchesStatus = statusFilter === "All" || u.status === statusFilter;

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, searchQuery, roleFilter, statusFilter]);

    const stats = useMemo(() => {
        const total = users.length;
        const active = users.filter((u) => u.status === "Active").length;
        const superAdmins = users.filter((u) => u.role === "Super Admin" || u.role === "System Admin").length;
        const suspended = users.filter((u) => u.status === "Suspended").length;
        return { total, active, superAdmins, suspended };
    }, [users]);

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedUserIds(filteredUsers.map((u) => u.id));
        } else {
            setSelectedUserIds([]);
        }
    };

    const handleSelectRow = (id: string) => {
        setSelectedUserIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const handleToggleStatus = async (userId: string) => {
        const target = users.find((u) => u.id === userId);
        if (!target) return;

        const newStatus: UserStatus = target.status === "Active" ? "Suspended" : "Active";
        const updatedRecord = { ...target, status: newStatus };

        try {
            await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedRecord),
            });
            showToast(`Access status for ${target.fullName} changed to ${newStatus}`);
            await loadGrantedUsers();
        } catch (e) {
            console.error("Failed to update status:", e);
        }
    };

    const handleDeleteUser = async (userId: string, name: string) => {
        if (confirm(`Are you sure you want to revoke access for ${name}?`)) {
            try {
                await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
                    method: "DELETE",
                });
                showToast(`User access for ${name} has been revoked.`);
                await loadGrantedUsers();
                setSelectedUserIds((prev) => prev.filter((id) => id !== userId));
            } catch (e) {
                console.error("Failed to revoke access:", e);
            }
        }
    };

    const handleBulkStatus = async (nextStatus: "Active" | "Suspended") => {
        try {
            await Promise.all(
                selectedUserIds.map((id) => {
                    const u = users.find((item) => item.id === id);
                    if (!u) return Promise.resolve();
                    return fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ ...u, status: nextStatus }),
                    });
                }),
            );
            showToast(
                nextStatus === "Active"
                    ? `Activated access for ${selectedUserIds.length} selected user(s).`
                    : `Suspended ${selectedUserIds.length} selected user(s).`,
            );
            await loadGrantedUsers();
            setSelectedUserIds([]);
        } catch (e) {
            console.error("Bulk status update error:", e);
        }
    };

    const handleAddUserSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchEmployeeId.trim()) {
            setLookupError("Please enter an Employee ID to search.");
            return;
        }

        const emp = searchedEmployee || {
            employeeId: searchEmployeeId.toUpperCase(),
            fullName: `Employee ${searchEmployeeId.toUpperCase()}`,
            email: `${searchEmployeeId.toLowerCase()}@viros.in`,
            username: searchEmployeeId.toLowerCase(),
            department: "Software Engineering",
        };

        const payload = {
            employeeId: emp.employeeId,
            fullName: emp.fullName,
            email: emp.email,
            username: emp.username,
            role: "Standard User",
            status: "Active",
            department: emp.department,
            permissions: newUserPermissions,
        };

        try {
            const resp = await fetch("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!resp.ok) {
                throw new Error("Failed to save user access");
            }

            setIsAddModalOpen(false);
            showToast(`User access granted successfully for ${emp.fullName} (${emp.employeeId})!`);
            await loadGrantedUsers();

            setSearchEmployeeId("");
            setSearchedEmployee(null);
            setLookupError("");
            setNewUserPermissions(createDefaultPermissions());
        } catch (err) {
            console.error("Error submitting user access:", err);
            setLookupError("Failed to save granted access. Please try again.");
        }
    };

    const handleSaveEditingUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        try {
            const resp = await fetch(`/api/admin/users/${encodeURIComponent(editingUser.id)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(editingUser),
            });

            if (!resp.ok) throw new Error("Failed to update user access");

            showToast(`Permissions updated for ${editingUser.fullName}`);
            setEditingUser(null);
            await loadGrantedUsers();
        } catch (err) {
            console.error("Error updating user access:", err);
        }
    };

    const statCards = [
        {
            label: "Total Users",
            value: stats.total,
            sub: "Registered accounts",
            icon: Users,
            iconTone: "bg-[#0078D4]/10 text-[#0078D4]",
        },
        {
            label: "Active Access",
            value: stats.active,
            sub: `${Math.round((stats.active / (stats.total || 1)) * 100)}% accounts active`,
            icon: UserCheck,
            iconTone: "bg-emerald-50 text-emerald-600",
        },
        {
            label: "System Admins",
            value: stats.superAdmins,
            sub: "Super & System Admins",
            icon: ShieldCheck,
            iconTone: "bg-[#0078D4]/10 text-[#0078D4]",
        },
        {
            label: "Suspended Users",
            value: stats.suspended,
            sub: "Access restricted",
            icon: UserX,
            iconTone: "bg-rose-50 text-rose-600",
        },
    ];

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Notification Toast */}
            {toastMessage && (
                <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full bg-[#04163b] border border-white/15 px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-xl">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Compact Hero Header Banner */}
            <section className="relative overflow-hidden rounded-[14px] bg-[#04163b] text-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium mb-1.5">
                            User Management
                        </span>
                        <h2 className="text-lg sm:text-xl font-light text-white tracking-tight">
                            User Access Management
                        </h2>
                        <p className="text-xs text-white/75 mt-0.5">
                            Manage system login privileges, role permissions, and module access control.
                        </p>
                    </div>

                    {(canWrite || isAdmin) && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchEmployeeId("");
                                setSearchedEmployee(null);
                                setLookupError("");
                                setNewUserPermissions(createDefaultPermissions());
                                setIsAddModalOpen(true);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all shadow-xs cursor-pointer shrink-0"
                        >
                            <UserPlus className="h-4 w-4" />
                            <span>Grant User Access</span>
                        </button>
                    )}
                </div>
            </section>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {statCards.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={item.label}
                            className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-xs flex items-start justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    {item.label}
                                </p>
                                <p className="mt-1 text-2xl sm:text-[26px] font-light tracking-tight text-[#1a1a1a]">
                                    {item.value}
                                </p>
                                <p className="text-[11px] text-[#616161] mt-0.5">{item.sub}</p>
                            </div>
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${item.iconTone}`}>
                                <Icon className="h-4 w-4" />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Search & Filter Toolbar */}
            <div className="rounded-[14px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-xs space-y-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1 min-w-[240px]">
                        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]" />
                        <input
                            type="text"
                            placeholder="Search user name, email, username, or ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className={`w-full pl-8 pr-8 ${FILTER_CONTROL_CLASS}`}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#616161] hover:text-[#1a1a1a] cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-1.5">
                            <label className="text-xs font-semibold text-[#616161] flex items-center gap-1 whitespace-nowrap">
                                <Filter className="h-3.5 w-3.5 text-[#0078D4]" />
                                Role:
                            </label>
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className={`${FILTER_CONTROL_CLASS} font-medium`}
                            >
                                <option value="All">All Roles</option>
                                <option value="Super Admin">Super Admin</option>
                                <option value="System Admin">System Admin</option>
                                <option value="HR Manager">HR Manager</option>
                                <option value="Asset Manager">Asset Manager</option>
                                <option value="Standard User">Standard User</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <label className="text-xs font-semibold text-[#616161] whitespace-nowrap">Status:</label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className={`${FILTER_CONTROL_CLASS} font-medium`}
                            >
                                <option value="All">All Statuses</option>
                                <option value="Active">Active</option>
                                <option value="Suspended">Suspended</option>
                                <option value="Pending Invite">Pending Invite</option>
                            </select>
                        </div>

                        {(searchQuery || roleFilter !== "All" || statusFilter !== "All") && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchQuery("");
                                    setRoleFilter("All");
                                    setStatusFilter("All");
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0078D4] hover:underline cursor-pointer"
                            >
                                <RefreshCw className="h-3.5 w-3.5" />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Bulk Actions Bar */}
                {selectedUserIds.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[#0078D4]/5 px-3.5 py-2.5 border border-[#0078D4]/20">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0078D4]">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0078D4] text-[11px] font-semibold text-white">
                                {selectedUserIds.length}
                            </span>
                            <span>Users Selected</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {(canWrite || isAdmin) && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => void handleBulkStatus("Active")}
                                        className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-xs font-medium text-white hover:bg-emerald-700 transition cursor-pointer"
                                    >
                                        Activate Selected
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleBulkStatus("Suspended")}
                                        className="px-3.5 py-1.5 rounded-full bg-rose-600 text-xs font-medium text-white hover:bg-rose-700 transition cursor-pointer"
                                    >
                                        Suspend Selected
                                    </button>
                                </>
                            )}
                            <button
                                type="button"
                                onClick={() => setSelectedUserIds([])}
                                className="text-xs font-medium text-[#616161] hover:text-[#1a1a1a] px-2 cursor-pointer"
                            >
                                Clear
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Users Access Table */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-base font-normal text-[#1a1a1a] tracking-tight">User Access Directory</h3>
                    <span className="text-[11px] text-[#616161]">
                        Showing {filteredUsers.length} records
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                        <thead className="bg-[#F5F5F7]/80 border-b border-gray-200/70">
                            <tr>
                                <th scope="col" className="px-4 py-2.5 text-left w-10">
                                    <input
                                        type="checkbox"
                                        checked={
                                            filteredUsers.length > 0 &&
                                            selectedUserIds.length === filteredUsers.length
                                        }
                                        onChange={handleSelectAll}
                                        className="h-4 w-4 rounded accent-[#0078D4] cursor-pointer"
                                    />
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    User Details
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    System Role
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Access Status
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Last Activity
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-right text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#616161]">
                                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F5F7] text-[#616161] mb-2">
                                            <AlertCircle className="h-5 w-5" />
                                        </div>
                                        <p className="text-sm font-semibold text-[#1a1a1a]">No matching users found</p>
                                        <p className="text-xs text-[#616161] mt-0.5">Try clearing filters or search query.</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => {
                                    const isSelected = selectedUserIds.includes(user.id);
                                    return (
                                        <tr
                                            key={user.id}
                                            className={`transition-colors hover:bg-[#F5F5F7]/60 ${
                                                isSelected ? "bg-[#0078D4]/[0.04]" : ""
                                            }`}
                                        >
                                            <td className="px-4 py-2.5">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => handleSelectRow(user.id)}
                                                    className="h-4 w-4 rounded accent-[#0078D4] cursor-pointer"
                                                />
                                            </td>

                                            <td className="px-4 py-2.5 text-sm">
                                                <div className="font-semibold text-[#1a1a1a] text-sm">
                                                    {user.fullName}
                                                </div>
                                                <div className="text-[11px] font-mono text-[#616161] mt-0.5">
                                                    {user.id}
                                                </div>
                                            </td>

                                            <td className="px-4 py-2.5 text-sm">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                                        user.role === "Super Admin"
                                                            ? "bg-purple-50 text-purple-700 border-purple-200/70"
                                                            : user.role === "System Admin"
                                                            ? "bg-[#0078D4]/10 text-[#0078D4] border-[#0078D4]/20"
                                                            : user.role === "HR Manager"
                                                            ? "bg-sky-50 text-sky-700 border-sky-200/70"
                                                            : user.role === "Asset Manager"
                                                            ? "bg-amber-50 text-amber-700 border-amber-200/70"
                                                            : "bg-gray-100 text-[#616161] border-gray-200"
                                                    }`}
                                                >
                                                    <Shield className="h-3 w-3" />
                                                    {user.role}
                                                </span>
                                            </td>

                                            <td className="px-4 py-2.5 text-sm">
                                                <div className="flex items-center gap-2.5">
                                                    {(canWrite || isAdmin) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => void handleToggleStatus(user.id)}
                                                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                                                user.status === "Active" ? "bg-emerald-600" : "bg-gray-300"
                                                            }`}
                                                            title="Click to toggle access state"
                                                        >
                                                            <span
                                                                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                                                    user.status === "Active" ? "translate-x-4" : "translate-x-0"
                                                                }`}
                                                            />
                                                        </button>
                                                    )}
                                                    <span
                                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                                            user.status === "Active"
                                                                ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                                                                : user.status === "Suspended"
                                                                ? "bg-rose-50 text-rose-700 border-rose-200/70"
                                                                : "bg-amber-50 text-amber-700 border-amber-200/70"
                                                        }`}
                                                    >
                                                        {user.status}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="px-4 py-2.5 text-xs text-[#616161]">
                                                <div className="flex items-center gap-1.5">
                                                    <Clock className="h-3.5 w-3.5 text-[#616161]" />
                                                    {user.lastActive}
                                                </div>
                                            </td>

                                            <td className="px-4 py-2.5 text-right">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setViewingUser(user)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#616161] hover:border-[#0078D4]/45 hover:text-[#0078D4] transition cursor-pointer"
                                                        title="View Access Details"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>

                                                    {(canWrite || isAdmin) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingUser({ ...user })}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#262626] hover:border-[#0078D4]/45 hover:text-[#0078D4] transition cursor-pointer"
                                                            title="Edit Permissions"
                                                        >
                                                            <Key className="h-4 w-4" />
                                                        </button>
                                                    )}

                                                    {(canDelete || isAdmin) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => void handleDeleteUser(user.id, user.fullName)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-red-200 bg-red-50/80 text-red-600 hover:bg-red-100 transition cursor-pointer"
                                                            title="Revoke Access"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Footer */}
                <div className="flex items-center justify-between border-t border-gray-100 bg-[#F5F5F7]/60 px-4 py-3">
                    <div className="text-xs text-[#616161]">
                        Showing <span className="font-semibold text-[#1a1a1a]">{filteredUsers.length}</span> of{" "}
                        <span className="font-semibold text-[#1a1a1a]">{users.length}</span> user accounts
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-400 cursor-not-allowed"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            Previous
                        </button>
                        <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-400 cursor-not-allowed"
                        >
                            Next
                            <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Bottom Security Audit Strip */}
            <div className="relative overflow-hidden rounded-[14px] bg-[#04163b] p-4 text-white shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_50%,rgba(0,120,212,0.28),transparent_60%)]" />
                <div className="relative z-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block mb-0.5">
                            Access Governance
                        </span>
                        <h3 className="text-base font-light text-white tracking-tight">User Security &amp; Access Audit</h3>
                        <p className="text-[11px] text-white/70">System access policies are enforced according to role credentials</p>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        <div className="rounded-[10px] bg-white/[0.07] border border-white/10 px-3 py-2 text-center">
                            <p className="text-lg font-light text-[#38bdf8]">{stats.active}</p>
                            <p className="text-[10px] text-white/70">Active Logins</p>
                        </div>
                        <div className="rounded-[10px] bg-white/[0.07] border border-white/10 px-3 py-2 text-center">
                            <p className="text-lg font-light text-[#38bdf8]">{stats.superAdmins}</p>
                            <p className="text-[10px] text-white/70">System Admins</p>
                        </div>
                        <div className="rounded-[10px] bg-white/[0.07] border border-white/10 px-3 py-2 text-center">
                            <p className="text-lg font-light text-[#38bdf8]">{stats.suspended}</p>
                            <p className="text-[10px] text-white/70">Locked Accounts</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL 1: Grant New User Access */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04163b]/60 backdrop-blur-xs p-4 sm:p-6 overflow-hidden">
                    <div className="relative w-full max-w-2xl bg-white rounded-[16px] shadow-2xl border border-gray-200/80 overflow-hidden max-h-[min(88vh,720px)] flex flex-col my-auto">
                        <div className="relative overflow-hidden flex items-center justify-between px-5 py-4 bg-[#04163b] text-white shrink-0">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                            <div className="relative z-10 flex items-center gap-2.5">
                                <UserPlus className="h-5 w-5 text-[#38bdf8]" />
                                <div>
                                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                        User Management
                                    </span>
                                    <h3 className="text-lg font-light tracking-tight text-white">Grant New User Access</h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsAddModalOpen(false)}
                                className="relative z-10 rounded-[8px] p-1.5 text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleAddUserSubmit} className="p-5 overflow-y-auto flex-1 flex flex-col space-y-3.5">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-[#262626]">
                                    Employee ID <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        required
                                        placeholder="Enter Employee ID (e.g. EMP-101, USR-1005)..."
                                        value={searchEmployeeId}
                                        onChange={(e) => void handleEmployeeLookup(e.target.value)}
                                        className={`${INPUT_CLASS} pl-9 pr-24`}
                                    />
                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />

                                    {isSearching ? (
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs text-[#616161] font-medium">
                                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0078D4]" />
                                            <span>Searching...</span>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => void handleEmployeeLookup(searchEmployeeId)}
                                            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium rounded-full transition cursor-pointer"
                                        >
                                            Search
                                        </button>
                                    )}
                                </div>

                                {lookupError && (
                                    <p className="mt-1.5 text-xs text-red-600 font-medium">{lookupError}</p>
                                )}
                            </div>

                            {searchedEmployee && (
                                <div className="p-3.5 rounded-[12px] border border-emerald-200 bg-emerald-50/70 space-y-2 shrink-0">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            Employee Record Found
                                        </span>
                                        <span className="text-xs font-mono font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                                            {searchedEmployee.employeeId}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3 text-xs pt-1.5 border-t border-emerald-200/60">
                                        <div>
                                            <span className="text-[#616161] font-medium">Full Name</span>
                                            <p className="font-semibold text-[#1a1a1a] text-sm">{searchedEmployee.fullName}</p>
                                        </div>
                                        <div>
                                            <span className="text-[#616161] font-medium">Department</span>
                                            <p className="font-semibold text-[#1a1a1a]">{searchedEmployee.department}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2 border-t border-gray-100 pt-3 flex-1 flex flex-col min-h-0">
                                <div className="flex items-center justify-between shrink-0">
                                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Granular Module Rights (Admin Sidebar Modules)
                                    </h4>
                                    <span className="text-[11px] font-medium text-[#616161]">
                                        {SIDEBAR_MODULES.length} Sidebar Items
                                    </span>
                                </div>

                                <PermissionMatrix
                                    permissions={newUserPermissions}
                                    onChange={setNewUserPermissions}
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-3.5 mt-auto shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="px-4 py-2 rounded-full border border-gray-200 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-xs sm:text-sm font-medium text-white shadow-xs transition cursor-pointer"
                                >
                                    Grant Access
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: Edit Permissions */}
            {editingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04163b]/60 backdrop-blur-xs p-4 sm:p-6 overflow-hidden">
                    <div className="relative w-full max-w-2xl bg-white rounded-[16px] shadow-2xl border border-gray-200/80 overflow-hidden max-h-[min(88vh,720px)] flex flex-col my-auto">
                        <div className="relative overflow-hidden flex items-center justify-between px-5 py-4 bg-[#04163b] text-white shrink-0">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                            <div className="relative z-10 flex items-center gap-2.5">
                                <Key className="h-5 w-5 text-[#38bdf8]" />
                                <div>
                                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                        Role &amp; Permissions
                                    </span>
                                    <h3 className="text-lg font-light tracking-tight text-white">
                                        Edit Permissions: {editingUser.fullName}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingUser(null)}
                                className="relative z-10 rounded-[8px] p-1.5 text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEditingUser} className="p-5 overflow-y-auto flex-1 flex flex-col space-y-3.5">
                            <div className="flex items-center gap-3 bg-[#F5F5F7]/80 p-3 rounded-[12px] border border-gray-200/70 shrink-0">
                                <div className="h-9 w-9 rounded-full bg-[#04163b] text-xs font-semibold text-white flex items-center justify-center shrink-0">
                                    {editingUser.fullName
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")
                                        .toUpperCase()}
                                </div>
                                <div>
                                    <div className="font-semibold text-[#1a1a1a] text-sm">{editingUser.fullName}</div>
                                    <div className="text-xs text-[#616161]">
                                        {editingUser.email} &middot; ID: {editingUser.id}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 shrink-0">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-[#262626]">Role</label>
                                    <select
                                        value={editingUser.role}
                                        onChange={(e) => {
                                            const r = e.target.value as UserRole;
                                            setEditingUser((prev) => (prev ? { ...prev, role: r } : null));
                                        }}
                                        className={INPUT_CLASS}
                                    >
                                        <option value="Super Admin">Super Admin</option>
                                        <option value="System Admin">System Admin</option>
                                        <option value="HR Manager">HR Manager</option>
                                        <option value="Asset Manager">Asset Manager</option>
                                        <option value="Standard User">Standard User</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-[#262626]">Status</label>
                                    <select
                                        value={editingUser.status}
                                        onChange={(e) => {
                                            const s = e.target.value as UserStatus;
                                            setEditingUser((prev) => (prev ? { ...prev, status: s } : null));
                                        }}
                                        className={INPUT_CLASS}
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Suspended">Suspended</option>
                                        <option value="Pending Invite">Pending Invite</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2 border-t border-gray-100 pt-3 flex-1 flex flex-col min-h-0">
                                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#616161] shrink-0">
                                    Granular Module Rights (Sidebar Modules)
                                </h4>
                                <PermissionMatrix
                                    permissions={editingUser.permissions}
                                    onChange={(updated) => setEditingUser({ ...editingUser, permissions: updated })}
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-3.5 mt-auto shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setEditingUser(null)}
                                    className="px-4 py-2 rounded-full border border-gray-200 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-xs sm:text-sm font-medium text-white shadow-xs transition cursor-pointer"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: View User Overview */}
            {viewingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04163b]/60 backdrop-blur-xs p-4 sm:p-6 overflow-hidden">
                    <div className="relative w-full max-w-xl bg-white rounded-[16px] shadow-2xl border border-gray-200/80 overflow-hidden max-h-[min(88vh,720px)] flex flex-col my-auto">
                        <div className="relative overflow-hidden flex items-center justify-between px-5 py-4 bg-[#04163b] text-white shrink-0">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                            <div className="relative z-10 flex items-center gap-2.5">
                                <Eye className="h-5 w-5 text-[#38bdf8]" />
                                <div>
                                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                        Access Profile
                                    </span>
                                    <h3 className="text-lg font-light tracking-tight text-white">User Access Profile</h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewingUser(null)}
                                className="relative z-10 rounded-[8px] p-1.5 text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-5 overflow-y-auto flex-1 space-y-4 flex flex-col">
                            <div className="flex items-center gap-3.5 border-b border-gray-100 pb-4 shrink-0">
                                <div className="h-11 w-11 rounded-full bg-[#04163b] text-sm font-semibold text-white flex items-center justify-center shadow-xs shrink-0">
                                    {viewingUser.fullName
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")
                                        .toUpperCase()}
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-[#1a1a1a]">{viewingUser.fullName}</h3>
                                    <p className="text-xs text-[#616161]">{viewingUser.email}</p>
                                    <div className="mt-1.5 flex items-center gap-2">
                                        <span className="rounded-full bg-[#0078D4]/10 border border-[#0078D4]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#0078D4]">
                                            {viewingUser.role}
                                        </span>
                                        <span
                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                                viewingUser.status === "Active"
                                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                                                    : "bg-rose-50 text-rose-700 border-rose-200/70"
                                            }`}
                                        >
                                            {viewingUser.status}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 text-xs shrink-0">
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        User ID
                                    </span>
                                    <div className="font-semibold font-mono text-[#1a1a1a] mt-0.5">{viewingUser.id}</div>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Department
                                    </span>
                                    <div className="font-semibold text-[#1a1a1a] mt-0.5">{viewingUser.department}</div>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Registration Date
                                    </span>
                                    <div className="font-semibold text-[#1a1a1a] mt-0.5">{viewingUser.createdAt}</div>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Last Login Activity
                                    </span>
                                    <div className="font-semibold text-[#1a1a1a] mt-0.5">{viewingUser.lastActive}</div>
                                </div>
                            </div>

                            <div className="flex-1 flex flex-col min-h-0 space-y-2">
                                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#616161] shrink-0">
                                    Module Access Summary
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs overflow-y-auto max-h-[210px] flex-1">
                                    {viewingUser.permissions.map((p) => (
                                        <div
                                            key={p.module}
                                            className={`flex items-center justify-between px-3 py-2 rounded-[8px] border ${
                                                p.read || p.write || p.admin
                                                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-900"
                                                    : "border-gray-200/70 bg-[#F5F5F7]/70 text-[#616161]"
                                            }`}
                                        >
                                            <span className="font-medium truncate pr-2">{p.module}</span>
                                            <span className="font-mono text-[11px] font-semibold shrink-0">
                                                {p.admin ? "ADMIN" : p.write ? "READ/WRITE" : p.read ? "READ ONLY" : "NONE"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-end border-t border-gray-100 pt-3.5 mt-auto shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setViewingUser(null)}
                                    className="px-5 py-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-xs sm:text-sm font-medium text-white transition cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

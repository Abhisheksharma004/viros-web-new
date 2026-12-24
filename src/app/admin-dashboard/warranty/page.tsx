"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ExcelJS from "exceljs";
import {
    Clock,
    Download,
    Eye,
    FileText,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    ShieldCheck,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import { warrantyExpiryLabel } from "@/lib/warrantyStatus";
import { useModulePermission } from "@/context/ModulePermissionContext";

interface WarrantyRecord {
    id: number;
    serial_number: string;
    product_name: string;
    warranty_type: string;
    purchase_date?: string | null;
    expiry_date: string;
    customer_name?: string | null;
    customer_email?: string | null;
    customer_phone?: string | null;
    status: "active" | "expired" | string;
}

export default function WarrantyManagementPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [warranties, setWarranties] = useState<WarrantyRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingWarranty, setEditingWarranty] = useState<WarrantyRecord | null>(null);
    const [viewingWarranty, setViewingWarranty] = useState<WarrantyRecord | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [formData, setFormData] = useState({
        serial_number: "",
        product_name: "",
        warranty_type: "",
        purchase_date: "",
        expiry_date: "",
        customer_name: "",
        customer_email: "",
        customer_phone: ""
    });

    const fetchWarranties = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await fetch("/api/warranties", { cache: "no-store" });
            const data = (await response.json()) as WarrantyRecord[];
            setWarranties(Array.isArray(data) ? data : []);
        } catch (err) {
            setError("Failed to fetch warranties");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchWarranties();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchWarranties]);

    const handleOpenModal = (warranty: WarrantyRecord | null = null) => {
        if (warranty) {
            setEditingWarranty(warranty);
            setFormData({
                serial_number: warranty.serial_number,
                product_name: warranty.product_name,
                warranty_type: warranty.warranty_type,
                purchase_date: warranty.purchase_date ? warranty.purchase_date.split("T")[0] : "",
                expiry_date: warranty.expiry_date.split("T")[0],
                customer_name: warranty.customer_name || "",
                customer_email: warranty.customer_email || "",
                customer_phone: warranty.customer_phone || ""
            });
        } else {
            setEditingWarranty(null);
            setFormData({
                serial_number: "",
                product_name: "",
                warranty_type: "",
                purchase_date: "",
                expiry_date: "",
                customer_name: "",
                customer_email: "",
                customer_phone: ""
            });
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingWarranty(null);
    };

    const handleSave = async () => {
        try {
            setIsSaving(true);
            const url = editingWarranty
                ? `/api/warranties/${editingWarranty.id}`
                : "/api/warranties";

            const method = editingWarranty ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                const errorData = (await response.json().catch(() => ({}))) as { message?: string };
                throw new Error(errorData.message || "Failed to save warranty");
            }

            await fetchWarranties();
            handleCloseModal();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Failed to save warranty");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Are you sure you want to delete this warranty?")) return;

        try {
            const response = await fetch(`/api/warranties/${id}`, {
                method: "DELETE"
            });

            if (!response.ok) throw new Error("Failed to delete warranty");

            await fetchWarranties();
        } catch {
            alert("Failed to delete warranty");
        }
    };

    // Helper function to convert DD-MM-YYYY to YYYY-MM-DD
    const convertExcelDate = (dateValue: unknown): string | null => {
        if (!dateValue) return null;

        // If it's already a valid date string in YYYY-MM-DD format
        if (typeof dateValue === "string" && dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
            return dateValue;
        }

        // If it's a DD-MM-YYYY format string
        if (typeof dateValue === "string" && dateValue.match(/^\d{2}-\d{2}-\d{4}$/)) {
            const [day, month, year] = dateValue.split("-");
            return `${year}-${month}-${day}`;
        }

        // If it's an Excel serial number (number of days since 1900-01-01)
        if (typeof dateValue === "number") {
            const excelEpoch = new Date(1900, 0, 1);
            const date = new Date(excelEpoch.getTime() + (dateValue - 2) * 24 * 60 * 60 * 1000);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
        }

        // Try to parse as a date object
        if (dateValue instanceof Date || typeof dateValue === "string" || typeof dateValue === "number") {
            const date = new Date(dateValue);
            if (!isNaN(date.getTime())) {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, "0");
                const day = String(date.getDate()).padStart(2, "0");
                return `${year}-${month}-${day}`;
            }
        }

        return null;
    };

    const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setIsImporting(true);
            const data = await file.arrayBuffer();
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(data);
            const worksheet = workbook.worksheets[0];
            const jsonData: Record<string, unknown>[] = [];

            // Convert worksheet to JSON
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber === 1) return; // Skip header row
                const rowData: Record<string, unknown> = {};
                row.eachCell((cell, colNumber) => {
                    const header = worksheet.getRow(1).getCell(colNumber).value;
                    rowData[String(header)] = cell.value;
                });
                jsonData.push(rowData);
            });

            let successCount = 0;
            let errorCount = 0;

            for (const rowData of jsonData) {
                try {
                    const warrantyData = {
                        serial_number: rowData["Serial Number"] || rowData["serial_number"],
                        product_name: rowData["Product Name"] || rowData["product_name"],
                        warranty_type: rowData["Warranty Type"] || rowData["warranty_type"],
                        expiry_date: convertExcelDate(rowData["Expiry Date"] || rowData["expiry_date"]),
                        purchase_date: convertExcelDate(rowData["Purchase Date"] || rowData["purchase_date"]),
                        customer_name: rowData["Customer Name"] || rowData["customer_name"] || null,
                        customer_email: rowData["Customer Email"] || rowData["customer_email"] || null,
                        customer_phone: rowData["Customer Phone"] || rowData["customer_phone"] || null
                    };

                    // Validate required fields
                    if (
                        !warrantyData.serial_number ||
                        !warrantyData.product_name ||
                        !warrantyData.warranty_type ||
                        !warrantyData.expiry_date
                    ) {
                        errorCount++;
                        continue;
                    }

                    const response = await fetch("/api/warranties", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(warrantyData)
                    });

                    if (response.ok) {
                        successCount++;
                    } else if (response.status === 409) {
                        // Duplicate serial number - skip this record
                        console.log(`Skipped duplicate serial number: ${String(warrantyData.serial_number)}`);
                        errorCount++;
                    } else {
                        errorCount++;
                    }
                } catch {
                    errorCount++;
                }
            }

            await fetchWarranties();
            alert(`Import completed!\nSuccessfully imported: ${successCount}\nSkipped/Failed: ${errorCount}\n\n(Duplicates are skipped automatically)`);

            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        } catch {
            alert("Failed to import Excel file. Please check the file format.");
        } finally {
            setIsImporting(false);
        }
    };

    const handleDownloadTemplate = async () => {
        // Create sample data for template
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Warranties');

        // Define columns
        worksheet.columns = [
            { header: 'Serial Number', key: 'serial_number', width: 20 },
            { header: 'Product Name', key: 'product_name', width: 30 },
            { header: 'Warranty Type', key: 'warranty_type', width: 20 },
            { header: 'Expiry Date', key: 'expiry_date', width: 15 },
            { header: 'Purchase Date', key: 'purchase_date', width: 15 },
            { header: 'Customer Name', key: 'customer_name', width: 25 },
            { header: 'Customer Email', key: 'customer_email', width: 30 },
            { header: 'Customer Phone', key: 'customer_phone', width: 20 }
        ];

        // Add sample data
        worksheet.addRow({
            serial_number: 'SN-EXAMPLE-001',
            product_name: 'Sample Product',
            warranty_type: 'Standard Warranty',
            expiry_date: '31-12-2026',
            purchase_date: '01-01-2024',
            customer_name: 'John Doe',
            customer_email: 'john@example.com',
            customer_phone: '+1234567890'
        });

        // Style header row
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF06124f' }
        };
        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

        // Download file
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'warranty_import_template.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
    };

    // Calculate warranty stats
    const totalWarranties = warranties.length;
    const activeWarranties = warranties.filter(w => w.status === 'active').length;
    const expiredWarranties = warranties.filter(w => w.status === 'expired').length;

    // Filter warranties
    const filteredWarranties = warranties.filter(warranty => {
        const matchesSearch = warranty.serial_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
            warranty.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (warranty.customer_name && warranty.customer_name.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesStatus = statusFilter === "all" || warranty.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const inputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-sm text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";
    const labelClass =
        "mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#616161]";

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Hero Header */}
            <section className="relative overflow-hidden rounded-[14px] border border-[#0078D4]/20 bg-[#04163b] px-4 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-2xl"
                    style={{
                        background:
                            "radial-gradient(circle, rgba(0,120,212,0.34) 0%, rgba(0,120,212,0) 72%)",
                    }}
                    aria-hidden
                />
                <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            <ShieldCheck className="h-3 w-3" aria-hidden />
                            Warranty
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Warranty Management
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Manage product warranties, serial numbers, expiry tracking, and customer coverage.
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchWarranties()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        {(canWrite || isAdmin) && (
                            <button
                                type="button"
                                onClick={() => setIsImportModalOpen(true)}
                                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 sm:text-sm"
                            >
                                <Upload className="h-3.5 w-3.5 text-[#38bdf8]" />
                                Import Excel
                            </button>
                        )}
                        {(canWrite || isAdmin) && (
                            <button
                                type="button"
                                onClick={() => handleOpenModal()}
                                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                <Plus className="h-4 w-4" />
                                Add Warranty
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Total Warranties
                        </p>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0078D4]/10 text-[#0078D4]">
                            <FileText className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-[#242424]">{totalWarranties}</p>
                    <p className="mt-0.5 text-xs text-[#616161]">All registered warranties</p>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Active Warranties
                        </p>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-emerald-500/10 text-emerald-600">
                            <ShieldCheck className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{activeWarranties}</p>
                    <p className="mt-0.5 text-xs text-[#616161]">Currently valid coverage</p>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm sm:p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Expired Warranties
                        </p>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-amber-500/10 text-amber-600">
                            <Clock className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-amber-700">{expiredWarranties}</p>
                    <p className="mt-0.5 text-xs text-[#616161]">Coverage ended</p>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Warranties Table Card */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200/80 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-[#242424]">Warranty Records</h2>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading warranties…" : `Showing ${filteredWarranties.length} warranty record(s).`}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:w-72">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="text"
                                placeholder="Search serial, product, or customer..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="cursor-pointer rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-[#242424] outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 sm:text-sm"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="expired">Expired</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="border-b border-gray-200/80 bg-[#F5F5F7]/80">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Serial Number
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Product
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Status
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Type
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Expiry Date
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Customer
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#616161]">
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" />
                                            Loading warranties...
                                        </span>
                                    </td>
                                </tr>
                            ) : filteredWarranties.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-[#616161]">
                                        <div className="flex flex-col items-center">
                                            <FileText className="mb-3 h-10 w-10 text-gray-300" />
                                            <p className="text-sm font-semibold text-[#242424]">No warranties found</p>
                                            <p className="mt-0.5 text-xs text-[#616161]">
                                                Add your first warranty or adjust filters to get started.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredWarranties.map((warranty) => (
                                    <tr key={warranty.id} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="whitespace-nowrap px-4 py-3">
                                            <span className="font-mono text-sm font-semibold text-[#0078D4]">
                                                {warranty.serial_number}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-sm font-medium text-[#242424]">{warranty.product_name}</span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                    warranty.status === "active"
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-amber-50 text-amber-800"
                                                }`}
                                            >
                                                {warranty.status === "active" ? "Active" : "Expired"}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-sm text-[#616161]">
                                            {warranty.warranty_type}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-sm text-[#616161]">
                                            <div className="font-medium text-[#242424]">
                                                {new Date(warranty.expiry_date).toLocaleDateString("en-GB", {
                                                    day: "2-digit",
                                                    month: "2-digit",
                                                    year: "numeric"
                                                })}
                                            </div>
                                            {warrantyExpiryLabel(warranty.expiry_date) ? (
                                                <div
                                                    className={`mt-0.5 text-xs ${
                                                        warranty.status === "expired"
                                                            ? "font-medium text-amber-700"
                                                            : "text-[#616161]"
                                                    }`}
                                                >
                                                    {warrantyExpiryLabel(warranty.expiry_date)}
                                                </div>
                                            ) : null}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#616161]">
                                            {warranty.customer_name || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right">
                                            <div className="inline-flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingWarranty(warranty)}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                    title="View details"
                                                    aria-label="View details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenModal(warranty)}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                        title="Edit warranty"
                                                        aria-label="Edit warranty"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                )}
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(warranty.id)}
                                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50"
                                                        title="Delete warranty"
                                                        aria-label="Delete warranty"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add / Edit Warranty Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={handleCloseModal}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative z-10 flex max-h-[min(92vh,760px)] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Warranty Record
                                </p>
                                <h3 className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    {editingWarranty ? "Edit Warranty" : "Add New Warranty"}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={handleCloseModal}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-5">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Serial Number *</label>
                                    <input
                                        type="text"
                                        value={formData.serial_number}
                                        onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                                        className={`${inputClass} font-mono`}
                                        placeholder="SN-VIROS-XXX"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Product Name *</label>
                                    <input
                                        type="text"
                                        value={formData.product_name}
                                        onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                                        className={inputClass}
                                        placeholder="Product name"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Warranty Type *</label>
                                    <select
                                        value={formData.warranty_type}
                                        onChange={(e) => setFormData({ ...formData, warranty_type: e.target.value })}
                                        className={inputClass}
                                    >
                                        <option value="">Select type</option>
                                        <option value="Standard Warranty">Standard Warranty</option>
                                        <option value="Extended Coverage">Extended Coverage</option>
                                        <option value="Premium Support">Premium Support</option>
                                        <option value="Lifetime Warranty">Lifetime Warranty</option>
                                    </select>
                                </div>

                                <div>
                                    <label className={labelClass}>Expiry Date *</label>
                                    <input
                                        type="date"
                                        value={formData.expiry_date}
                                        onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Purchase Date</label>
                                    <input
                                        type="date"
                                        value={formData.purchase_date}
                                        onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Customer Name</label>
                                    <input
                                        type="text"
                                        value={formData.customer_name}
                                        onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                                        className={inputClass}
                                        placeholder="Customer name"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Customer Email</label>
                                    <input
                                        type="email"
                                        value={formData.customer_email}
                                        onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                                        className={inputClass}
                                        placeholder="customer@example.com"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Customer Phone</label>
                                    <input
                                        type="tel"
                                        value={formData.customer_phone}
                                        onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                                        className={inputClass}
                                        placeholder="+91 98765 43210"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={handleCloseModal}
                                className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={isSaving}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                            >
                                {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                {isSaving ? "Saving..." : "Save Warranty"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View Details Modal */}
            {viewingWarranty && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setViewingWarranty(null)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative z-10 flex max-h-[min(92vh,760px)] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Coverage Details
                                </p>
                                <h3 className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    Warranty Details
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewingWarranty(null)}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                    <label className={labelClass}>Serial Number</label>
                                    <p className="font-mono text-sm font-semibold text-[#0078D4]">
                                        {viewingWarranty.serial_number}
                                    </p>
                                </div>
                                <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                    <label className={labelClass}>Status</label>
                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            viewingWarranty.status === "active"
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-amber-50 text-amber-800"
                                        }`}
                                    >
                                        {viewingWarranty.status === "active" ? "Active" : "Expired"}
                                    </span>
                                </div>
                            </div>

                            <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                <label className={labelClass}>Product Name</label>
                                <p className="text-sm font-semibold text-[#242424]">{viewingWarranty.product_name}</p>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                    <label className={labelClass}>Warranty Type</label>
                                    <p className="text-sm font-medium text-[#242424]">{viewingWarranty.warranty_type}</p>
                                </div>
                                <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                    <label className={labelClass}>Expiry Date</label>
                                    <p className="text-sm font-medium text-[#242424]">
                                        {new Date(viewingWarranty.expiry_date).toLocaleDateString("en-GB", {
                                            day: "2-digit",
                                            month: "2-digit",
                                            year: "numeric"
                                        })}
                                    </p>
                                    {warrantyExpiryLabel(viewingWarranty.expiry_date) ? (
                                        <p
                                            className={`mt-1 text-xs ${
                                                viewingWarranty.status === "expired"
                                                    ? "font-medium text-amber-700"
                                                    : "text-[#616161]"
                                            }`}
                                        >
                                            {warrantyExpiryLabel(viewingWarranty.expiry_date)}
                                        </p>
                                    ) : null}
                                </div>
                            </div>

                            {viewingWarranty.purchase_date && (
                                <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                    <label className={labelClass}>Purchase Date</label>
                                    <p className="text-sm font-medium text-[#242424]">
                                        {new Date(viewingWarranty.purchase_date).toLocaleDateString("en-GB", {
                                            day: "2-digit",
                                            month: "2-digit",
                                            year: "numeric"
                                        })}
                                    </p>
                                </div>
                            )}

                            <div className="border-t border-gray-200/80 pt-4">
                                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                    Customer Information
                                </h4>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                        <label className={labelClass}>Name</label>
                                        <p className="text-sm font-medium text-[#242424]">
                                            {viewingWarranty.customer_name || "—"}
                                        </p>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                        <label className={labelClass}>Email</label>
                                        <p className="truncate text-sm font-medium text-[#242424]">
                                            {viewingWarranty.customer_email || "—"}
                                        </p>
                                    </div>
                                    <div className="rounded-[10px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3">
                                        <label className={labelClass}>Phone</label>
                                        <p className="text-sm font-medium text-[#242424]">
                                            {viewingWarranty.customer_phone || "—"}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 justify-end border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={() => setViewingWarranty(null)}
                                className="cursor-pointer rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Import Excel Modal */}
            {isImportModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setIsImportModalOpen(false)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative z-10 flex max-h-[min(92vh,760px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Bulk Upload
                                </p>
                                <h3 className="mt-0.5 text-lg font-light tracking-tight text-white">
                                    Import Warranties from Excel
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsImportModalOpen(false)}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleDownloadTemplate}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0078D4] bg-white px-4 py-1.5 text-xs font-semibold text-[#0078D4] transition hover:bg-[#0078D4] hover:text-white"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Download Template
                                </button>
                            </div>

                            <div className="rounded-[12px] border border-[#0078D4]/20 bg-[#0078D4]/5 p-4">
                                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#04163b]">
                                    Excel File Format
                                </h4>
                                <p className="mb-2 text-xs text-[#616161]">Your Excel file should have these columns:</p>
                                <ul className="ml-4 space-y-1 text-xs text-[#242424]">
                                    <li>• <strong>Serial Number</strong> (required)</li>
                                    <li>• <strong>Product Name</strong> (required)</li>
                                    <li>• <strong>Warranty Type</strong> (required)</li>
                                    <li>• <strong>Expiry Date</strong> (required)</li>
                                    <li>• Purchase Date (optional)</li>
                                    <li>• Customer Name (optional)</li>
                                    <li>• Customer Email (optional)</li>
                                    <li>• Customer Phone (optional)</li>
                                </ul>
                            </div>

                            <div className="rounded-[12px] border-2 border-dashed border-gray-300 p-6 text-center transition-colors hover:border-[#0078D4]">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls"
                                    onChange={handleImportExcel}
                                    className="hidden"
                                />
                                <Upload className="mx-auto mb-3 h-10 w-10 text-gray-400" />
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isImporting}
                                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                                >
                                    {isImporting && <Loader2 className="h-4 w-4 animate-spin" />}
                                    {isImporting ? "Importing..." : "Choose Excel File"}
                                </button>
                                <p className="mt-2 text-xs text-[#616161]">Supports .xlsx and .xls spreadsheets</p>
                            </div>
                        </div>

                        <div className="flex shrink-0 justify-end border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={() => setIsImportModalOpen(false)}
                                className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

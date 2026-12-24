"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    Check,
    CheckCircle2,
    Download,
    Eye,
    Loader2,
    Package,
    PauseCircle,
    Pencil,
    Plus,
    Search,
    Trash2,
    Upload,
    Wrench,
    X,
} from "lucide-react";
import { useModulePermission } from "@/context/ModulePermissionContext";

type AssetStatus = "Active" | "Inactive" | "Maintenance";

type Asset = {
    id: number;
    name: string;
    description: string;
    tagCode: string;
    category: string;
    companyId: number | null;
    companyName: string;
    status: AssetStatus;
};

type CompanyOption = {
    id: number;
    name: string;
};

type AssetModalMode = "add" | "edit" | "view" | "importCsv" | null;

type CsvImportError = { row: number; message: string };

type CsvImportResult = {
    created: number;
    errors: CsvImportError[];
    message: string;
};

function escapeCsvCell(value: string): string {
    if (/[",\n\r]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}

function downloadAssetCsvTemplate() {
    const headers = ["tag_code", "category", "asset_name", "asset_description", "company_name", "status"];
    const sample = ["SN-1001", "Reader", "Example UHF reader", `Line 1 of notes, line 2`, "Acme Logistics", "Active"];
    const BOM = "\uFEFF";
    const body = `${headers.map(escapeCsvCell).join(",")}\n${sample.map(escapeCsvCell).join(",")}\n`;
    const blob = new Blob([`${BOM}${body}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "assets-import-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

type AssetApiRow = {
    id: number | string | null | undefined;
    company_id?: number | string | null;
    asset_name?: string | null;
    asset_description?: string | null;
    tag_code?: string | null;
    category?: string | null;
    company_name?: string | null;
    status?: string | null;
};

function normalizeAssetStatus(raw: string | undefined | null): AssetStatus {
    const s = (raw ?? "").trim();
    if (s === "Inactive") return "Inactive";
    if (s === "Maintenance") return "Maintenance";
    return "Active";
}

function mapApiRowToAsset(row: AssetApiRow): Asset {
    const id = typeof row.id === "number" ? row.id : Number(row.id);
    let companyId: number | null = null;
    const raw = row.company_id;
    if (raw !== null && raw !== undefined && raw !== "") {
        const n = typeof raw === "number" ? raw : Number(raw);
        if (Number.isFinite(n)) companyId = n;
    }

    return {
        id: Number.isFinite(id) ? id : 0,
        name: typeof row.asset_name === "string" ? row.asset_name : "",
        description: typeof row.asset_description === "string" ? row.asset_description : "",
        tagCode: typeof row.tag_code === "string" ? row.tag_code : "",
        category: typeof row.category === "string" ? row.category : "",
        companyId,
        companyName: typeof row.company_name === "string" ? row.company_name : "",
        status: normalizeAssetStatus(row.status ?? undefined),
    };
}

function AssetStatusBadge({ status }: { status: AssetStatus }) {
    const tones: Record<AssetStatus, { badge: string; showCheck: boolean }> = {
        Active: {
            badge: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
            showCheck: true,
        },
        Inactive: {
            badge: "bg-gray-100 text-[#616161] border-gray-200",
            showCheck: false,
        },
        Maintenance: {
            badge: "bg-amber-50 text-amber-700 border-amber-200/70",
            showCheck: false,
        },
    };
    const t = tones[status];

    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${t.badge}`}>
            {t.showCheck ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {status}
        </span>
    );
}

type CompanyApiRow = {
    id: number | string | null;
    company_name?: string | null;
};

const INPUT_CLASS =
    "w-full px-3.5 py-2 rounded-[10px] border border-gray-300 bg-white text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all";

const FILTER_INPUT_CLASS =
    "w-full px-3 py-1.5 rounded-[10px] border border-gray-200 bg-[#F5F5F7]/70 text-xs sm:text-sm text-[#1a1a1a] placeholder:text-[#616161] outline-none focus:bg-white focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all";

export default function AddAssetPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [assets, setAssets] = useState<Asset[]>([]);
    const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([]);
    const [modalMode, setModalMode] = useState<AssetModalMode>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [viewDetail, setViewDetail] = useState<Asset | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [formValues, setFormValues] = useState({
        assetName: "",
        assetDescription: "",
        tagCode: "",
        category: "",
        companyId: "",
        status: "Active" as AssetStatus,
    });
    const [csvImportBusy, setCsvImportBusy] = useState(false);
    const [csvImportLastResult, setCsvImportLastResult] = useState<CsvImportResult | null>(null);
    const csvFileInputRef = useRef<HTMLInputElement>(null);
    const [search, setSearch] = useState("");
    const [filterCompanyId, setFilterCompanyId] = useState("");
    const [filterCategory, setFilterCategory] = useState("");
    const [filterStatus, setFilterStatus] = useState("");

    const categoryFilterOptions = useMemo(() => {
        const names = new Set<string>();
        for (const a of assets) {
            const c = a.category.trim();
            if (c) names.add(c);
        }
        return Array.from(names).sort((x, y) => x.localeCompare(y));
    }, [assets]);

    const filteredAssets = useMemo(() => {
        const q = search.trim().toLowerCase();
        return assets.filter((a) => {
            if (filterStatus && a.status !== filterStatus) return false;

            if (filterCompanyId === "none") {
                if (a.companyId !== null) return false;
            } else if (filterCompanyId) {
                if (String(a.companyId ?? "") !== filterCompanyId) return false;
            }

            if (filterCategory === "__none__") {
                if (a.category.trim()) return false;
            } else if (filterCategory && a.category.trim() !== filterCategory) {
                return false;
            }

            if (q) {
                const haystack = [
                    a.tagCode,
                    a.category,
                    a.name,
                    a.description,
                    a.companyName,
                    a.status,
                ]
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }

            return true;
        });
    }, [assets, filterCompanyId, filterCategory, filterStatus, search]);

    const hasActiveFilters = Boolean(
        search.trim() || filterCompanyId || filterCategory || filterStatus,
    );

    const clearFilters = () => {
        setSearch("");
        setFilterCompanyId("");
        setFilterCategory("");
        setFilterStatus("");
    };

    const assetStats = useMemo(() => {
        const total = assets.length;
        const active = assets.filter((a) => a.status === "Active").length;
        const inactive = assets.filter((a) => a.status === "Inactive").length;
        const maintenance = assets.filter((a) => a.status === "Maintenance").length;
        return [
            { label: "Total Assets", value: String(total), icon: Package, iconTone: "bg-[#0078D4]/10 text-[#0078D4]" },
            { label: "Active", value: String(active), icon: CheckCircle2, iconTone: "bg-emerald-50 text-emerald-600" },
            { label: "Maintenance", value: String(maintenance), icon: Wrench, iconTone: "bg-amber-50 text-amber-600" },
            { label: "Inactive", value: String(inactive), icon: PauseCircle, iconTone: "bg-gray-100 text-[#616161]" },
        ];
    }, [assets]);

    useEffect(() => {
        const load = async () => {
            try {
                setLoadError("");
                const [assetRes, companyRes] = await Promise.all([
                    fetch("/api/admin/amc/assets", { cache: "no-store" }),
                    fetch("/api/admin/amc/companies", { cache: "no-store" }),
                ]);

                const assetData = await assetRes.json().catch(() => ({}));
                if (!assetRes.ok) {
                    throw new Error(
                        typeof assetData?.message === "string" ? assetData.message : "Failed to load assets",
                    );
                }
                const assetRows = Array.isArray(assetData) ? (assetData as AssetApiRow[]) : [];
                setAssets(assetRows.map(mapApiRowToAsset));

                let options: CompanyOption[] = [];
                if (companyRes.ok) {
                    const companyData = await companyRes.json().catch(() => []);
                    const companyRows = Array.isArray(companyData) ? (companyData as CompanyApiRow[]) : [];
                    options = companyRows.map((row) => {
                        const cid = typeof row.id === "number" ? row.id : Number(row.id);
                        return {
                            id: Number.isFinite(cid) ? cid : 0,
                            name: typeof row.company_name === "string" ? row.company_name : "",
                        };
                    }).filter((o) => o.id > 0 && o.name);
                }
                setCompanyOptions(options.sort((a, b) => a.name.localeCompare(b.name)));
            } catch (err) {
                console.error("Error loading assets:", err);
                const message = err instanceof Error ? err.message : "Failed to load assets";
                setLoadError(message);
                setAssets([]);
                setCompanyOptions([]);
            } finally {
                setIsLoading(false);
            }
        };

        void load();
    }, []);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = e.target;
        setFormValues((prev) => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setFormValues({
            assetName: "",
            assetDescription: "",
            tagCode: "",
            category: "",
            companyId: "",
            status: "Active",
        });
        setEditingId(null);
    };

    const closeModal = () => {
        setModalMode(null);
        setViewDetail(null);
        resetForm();
        setCsvImportLastResult(null);
    };

    const openCsvImportModal = () => {
        setCsvImportLastResult(null);
        setModalMode("importCsv");
    };

    const refreshAssetsFromApi = async () => {
        const assetRes = await fetch("/api/admin/amc/assets", { cache: "no-store" });
        const assetData = await assetRes.json().catch(() => ({}));
        if (!assetRes.ok) {
            throw new Error(
                typeof (assetData as { message?: string })?.message === "string"
                    ? (assetData as { message: string }).message
                    : "Failed to refresh asset list",
            );
        }
        const assetRows = Array.isArray(assetData) ? (assetData as AssetApiRow[]) : [];
        setAssets(assetRows.map(mapApiRowToAsset));
    };

    const handleCsvFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        let text: string;
        try {
            text = await file.text();
        } catch {
            alert("Unable to read the selected file. Please try another CSV.");
            return;
        }

        setCsvImportBusy(true);
        setCsvImportLastResult(null);

        try {
            const res = await fetch("/api/admin/amc/assets/import", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ csv: text }),
            });
            const dataUnknown: unknown = await res.json().catch(() => ({}));
            const dataRecord = dataUnknown && typeof dataUnknown === "object" ? (dataUnknown as Record<string, unknown>) : {};

            const created = typeof dataRecord.created === "number" ? dataRecord.created : 0;
            const rawErrs = Array.isArray(dataRecord.errors) ? dataRecord.errors : [];
            const errs: CsvImportError[] = rawErrs
                .map((item): CsvImportError | null => {
                    if (!item || typeof item !== "object") return null;
                    const obj = item as Record<string, unknown>;
                    const row = typeof obj.row === "number" ? obj.row : 0;
                    const msg = typeof obj.message === "string" ? obj.message : "Unknown error";
                    return { row, message: msg };
                })
                .filter((x): x is CsvImportError => x !== null);

            const serverMsg = typeof dataRecord.message === "string" ? dataRecord.message.trim() : "";
            const message =
                serverMsg ||
                (errs.length > 0 ? `Imported ${created} rows; ${errs.length} row(s) skipped.` : `${created} row(s) imported.`);

            setCsvImportLastResult({ created, errors: errs, message });

            if (created > 0) {
                try {
                    await refreshAssetsFromApi();
                } catch (refreshErr) {
                    console.error(refreshErr);
                }
                setLoadError("");
            }
        } catch (err) {
            console.error("CSV import request failed:", err);
            alert("Network error while importing. Please try again.");
        } finally {
            setCsvImportBusy(false);
        }
    };

    const openAddModal = () => {
        resetForm();
        setModalMode("add");
    };

    const openViewAsset = (a: Asset) => {
        setViewDetail(a);
        setModalMode("view");
    };

    const openEditAsset = (a: Asset) => {
        setFormValues({
            assetName: a.name,
            assetDescription: a.description,
            tagCode: a.tagCode,
            category: a.category,
            companyId: a.companyId !== null ? String(a.companyId) : "",
            status: a.status,
        });
        setEditingId(a.id);
        setModalMode("edit");
    };

    const handleDeleteAsset = async (a: Asset) => {
        const ok = window.confirm(`Delete asset “${a.name}”? This cannot be undone.`);
        if (!ok) return;

        try {
            setIsSubmitting(true);
            const res = await fetch(`/api/admin/amc/assets/${a.id}`, { method: "DELETE" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setAssets((prev) => prev.filter((x) => x.id !== a.id));
            if (viewDetail?.id === a.id) closeModal();
        } catch (err) {
            console.error("Error deleting asset:", err);
            alert("Unable to delete this asset. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSaveAsset = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const name = formValues.assetName.trim();
        if (!name) return;

        const body: Record<string, unknown> = {
            asset_name: name,
            asset_description: formValues.assetDescription.trim() || undefined,
            tag_code: formValues.tagCode.trim() || undefined,
            category: formValues.category.trim() || undefined,
            status: formValues.status,
            company_id: formValues.companyId.trim() ? Number(formValues.companyId.trim()) : null,
        };

        setIsSubmitting(true);
        try {
            const isEdit = editingId !== null;
            const res = await fetch(isEdit ? `/api/admin/amc/assets/${editingId}` : "/api/admin/amc/assets", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Save failed");
            }
            const saved = mapApiRowToAsset(data as AssetApiRow);
            if (isEdit) {
                setAssets((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
            } else {
                setAssets((prev) => [saved, ...prev]);
            }
            closeModal();
        } catch (err) {
            console.error("Error saving asset:", err);
            alert(err instanceof Error ? err.message : "Unable to save asset. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const tableColSpan = 7;

    return (
        <div className="space-y-3.5 sm:space-y-4 relative">
            {/* Compact Hero Header Banner */}
            <section className="relative overflow-hidden rounded-[14px] bg-[#04163b] text-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium mb-1.5">
                            Asset Management
                        </span>
                        <h2 className="text-lg sm:text-xl font-light text-white tracking-tight">
                            Hardware &amp; Asset Registry
                        </h2>
                        <p className="text-xs text-white/75 mt-0.5">
                            Register barcode printers, RFID readers, and client equipment or bulk import via CSV.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <input
                            ref={csvFileInputRef}
                            type="file"
                            accept=".csv,text/csv"
                            className="sr-only"
                            aria-label="Select CSV file with assets"
                            onChange={handleCsvFileSelected}
                        />
                        {(canWrite || isAdmin) && (
                            <button
                                type="button"
                                onClick={openCsvImportModal}
                                disabled={isLoading || csvImportBusy}
                                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-normal text-white bg-white/10 hover:bg-white/20 border border-white/15 transition-all disabled:opacity-60 cursor-pointer"
                            >
                                <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden />
                                <span>Import CSV</span>
                            </button>
                        )}
                        {(canWrite || isAdmin) && (
                            <button
                                type="button"
                                onClick={openAddModal}
                                disabled={isLoading}
                                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] transition-all shadow-xs disabled:opacity-60 cursor-pointer"
                            >
                                <Plus className="w-4 h-4 shrink-0" aria-hidden />
                                <span>Add Asset</span>
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {loadError ? (
                <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                    {loadError}
                </div>
            ) : null}

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {assetStats.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={item.label}
                            className="bg-white rounded-[12px] border border-gray-200/80 shadow-xs p-3.5 sm:p-4 flex items-start justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    {item.label}
                                </p>
                                <p className="text-2xl sm:text-[26px] font-light text-[#1a1a1a] tracking-tight mt-1">
                                    {isLoading ? (
                                        <span className="inline-block w-8 h-7 bg-[#F5F5F7] animate-pulse rounded-[6px]" />
                                    ) : (
                                        item.value
                                    )}
                                </p>
                            </div>
                            <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${item.iconTone}`}>
                                <Icon className="w-4 h-4" aria-hidden />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-[14px] border border-gray-200/80 shadow-xs p-3.5 sm:p-4">
                <div
                    className={`grid grid-cols-1 items-end gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] ${hasActiveFilters ? "xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]" : ""}`}
                >
                    <div className="min-w-0 sm:col-span-2 xl:col-span-1">
                        <label htmlFor="asset-search" className="mb-1 block text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                            Search
                        </label>
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]"
                                aria-hidden
                            />
                            <input
                                id="asset-search"
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                disabled={isLoading}
                                placeholder="Tag, name, category, company…"
                                className={`${FILTER_INPUT_CLASS} pl-8`}
                            />
                        </div>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="asset-filter-company" className="mb-1 block text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                            Company
                        </label>
                        <select
                            id="asset-filter-company"
                            value={filterCompanyId}
                            onChange={(e) => setFilterCompanyId(e.target.value)}
                            disabled={isLoading}
                            className={FILTER_INPUT_CLASS}
                        >
                            <option value="">All companies</option>
                            <option value="none">Unassigned</option>
                            {companyOptions.map((c) => (
                                <option key={c.id} value={String(c.id)}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="asset-filter-category" className="mb-1 block text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                            Category
                        </label>
                        <select
                            id="asset-filter-category"
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            disabled={isLoading}
                            className={FILTER_INPUT_CLASS}
                        >
                            <option value="">All categories</option>
                            <option value="__none__">Uncategorized</option>
                            {categoryFilterOptions.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="asset-filter-status" className="mb-1 block text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                            Status
                        </label>
                        <select
                            id="asset-filter-status"
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            disabled={isLoading}
                            className={FILTER_INPUT_CLASS}
                        >
                            <option value="">All statuses</option>
                            <option value="Active">Active</option>
                            <option value="Maintenance">Maintenance</option>
                            <option value="Inactive">Inactive</option>
                        </select>
                    </div>
                    {hasActiveFilters ? (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="shrink-0 rounded-full border border-gray-200 px-4 py-1.5 text-xs sm:text-sm font-medium text-[#262626] transition hover:bg-[#F5F5F7] sm:col-span-2 xl:col-span-1 cursor-pointer"
                        >
                            Clear
                        </button>
                    ) : null}
                </div>
            </div>

            {/* Asset Registry Table */}
            <div className="bg-white rounded-[14px] border border-gray-200/80 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <h3 className="text-base font-normal text-[#1a1a1a] tracking-tight">Asset Registry</h3>
                    <div className="text-[11px] text-[#616161]">
                        {hasActiveFilters
                            ? `Showing ${filteredAssets.length} of ${assets.length} assets`
                            : `Showing ${assets.length} assets`}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-[#F5F5F7]/80 border-b border-gray-200/70">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Tag / Serial
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Category
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Asset name
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Description
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Company
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold text-[#616161] uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {isLoading && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161]" colSpan={tableColSpan}>
                                        <div className="flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin text-[#0078D4]" />
                                            <span>Loading assets...</span>
                                        </div>
                                    </td>
                                </tr>
                            )}
                            {!isLoading && assets.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={tableColSpan}>
                                        {loadError || "No assets yet. Add an asset to get started."}
                                    </td>
                                </tr>
                            )}
                            {!isLoading && assets.length > 0 && filteredAssets.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={tableColSpan}>
                                        No assets match your search or filters.{" "}
                                        <button
                                            type="button"
                                            onClick={clearFilters}
                                            className="font-medium text-[#0078D4] hover:underline cursor-pointer"
                                        >
                                            Clear filters
                                        </button>
                                    </td>
                                </tr>
                            )}
                            {!isLoading &&
                                filteredAssets.map((a) => (
                                    <tr key={a.id} className="hover:bg-[#F5F5F7]/60 transition-colors">
                                        <td className="px-4 py-2.5 text-sm text-[#262626] whitespace-nowrap font-mono text-xs">
                                            {a.tagCode.trim() ? a.tagCode : <span className="text-gray-400 font-sans">—</span>}
                                        </td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626]">
                                            {a.category.trim() ? a.category : <span className="text-gray-400">—</span>}
                                        </td>
                                        <td className="px-4 py-2.5 text-sm font-semibold text-[#1a1a1a]">{a.name}</td>
                                        <td className="px-4 py-2.5 text-xs sm:text-sm text-[#616161] max-w-[220px]">
                                            {a.description.trim() ? (
                                                <span className="line-clamp-2 break-words" title={a.description.trim()}>
                                                    {a.description.trim()}
                                                </span>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626] max-w-[180px] sm:max-w-xs">
                                            {a.companyName.trim() ? (
                                                <span className="break-words">{a.companyName}</span>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <AssetStatusBadge status={a.status} />
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openViewAsset(a)}
                                                    disabled={isSubmitting}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#616161] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                    title="View asset"
                                                    aria-label="View asset"
                                                >
                                                    <Eye className="h-4 w-4" aria-hidden />
                                                </button>
                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditAsset(a)}
                                                        disabled={isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#262626] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Edit asset"
                                                        aria-label="Edit asset"
                                                    >
                                                        <Pencil className="h-4 w-4" aria-hidden />
                                                    </button>
                                                )}
                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDeleteAsset(a)}
                                                        disabled={isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-red-200 bg-red-50/80 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Delete asset"
                                                        aria-label="Delete asset"
                                                    >
                                                        <Trash2 className="h-4 w-4" aria-hidden />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* View Asset Modal */}
            {modalMode === "view" && viewDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs" aria-hidden onClick={closeModal} />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="asset-view-title"
                        className="relative flex max-h-[min(90vh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#04163b] text-white flex shrink-0 items-center justify-between gap-4 px-5 py-4">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                            <div className="relative z-10">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    Asset Record
                                </span>
                                <h3 id="asset-view-title" className="text-lg font-light tracking-tight text-white">
                                    Asset Details
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="relative z-10 shrink-0 rounded-[8px] p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" strokeWidth={2} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Tag / Serial</p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">
                                        {viewDetail.tagCode.trim() || "—"}
                                    </p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Category</p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">
                                        {viewDetail.category.trim() || "—"}
                                    </p>
                                </div>
                                <div className="sm:col-span-2 rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Asset name</p>
                                    <p className="mt-1 text-sm font-semibold text-[#1a1a1a] break-words">{viewDetail.name}</p>
                                </div>
                                <div className="sm:col-span-2 rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Asset description</p>
                                    <p className="mt-1 text-sm text-[#262626] whitespace-pre-wrap break-words">
                                        {viewDetail.description.trim() || "—"}
                                    </p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Company</p>
                                    <p className="mt-1 text-sm font-medium text-[#1a1a1a] break-words">
                                        {viewDetail.companyName.trim() || "—"}
                                    </p>
                                </div>
                                <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">Status</p>
                                    <div className="mt-1.5">
                                        <AssetStatusBadge status={viewDetail.status} />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex shrink-0 justify-end gap-2.5 border-t border-gray-100 px-5 py-3.5">
                            {(canWrite || isAdmin) && (
                                <button
                                    type="button"
                                    onClick={() => openEditAsset(viewDetail)}
                                    className="rounded-full border border-gray-200 px-4 py-2 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                                >
                                    Edit
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Import CSV Modal */}
            {modalMode === "importCsv" && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!csvImportBusy) closeModal();
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="import-csv-title"
                        className="relative flex max-h-[min(90vh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#04163b] text-white flex shrink-0 items-center justify-between gap-4 px-5 py-4">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                            <div className="relative z-10">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    Bulk Upload
                                </span>
                                <h3 id="import-csv-title" className="text-lg font-light tracking-tight text-white">
                                    Import Assets (CSV)
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!csvImportBusy) closeModal();
                                }}
                                className="relative z-10 shrink-0 rounded-[8px] p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" strokeWidth={2} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 space-y-4 text-sm text-[#262626]">
                            <p className="leading-relaxed">
                                Upload a comma-separated CSV with a header row. The column{" "}
                                <span className="font-semibold text-[#1a1a1a]">asset_name</span>{" "}
                                (or <span className="font-semibold text-[#1a1a1a]">name</span>) is{" "}
                                <span className="font-semibold text-[#1a1a1a]">required</span>. Optional columns match the
                                form:{" "}
                                <span className="font-mono text-xs text-[#0078D4]">
                                    tag_code, category, asset_description, company_name / company_id, status
                                </span>
                                . Use <span className="font-mono text-xs text-[#0078D4]">Active</span>,{" "}
                                <span className="font-mono text-xs text-[#0078D4]">Inactive</span>, or{" "}
                                <span className="font-mono text-xs text-[#0078D4]">Maintenance</span> for status. Up to{" "}
                                <span className="font-semibold">2000</span> data rows per file.
                            </p>
                            <div className="flex flex-wrap gap-2.5">
                                <button
                                    type="button"
                                    onClick={downloadAssetCsvTemplate}
                                    disabled={csvImportBusy}
                                    className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#262626] transition hover:bg-[#F5F5F7] disabled:opacity-60 cursor-pointer"
                                >
                                    <Download className="h-4 w-4 shrink-0" aria-hidden />
                                    <span>Download template</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => csvFileInputRef.current?.click()}
                                    disabled={csvImportBusy}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                                >
                                    {csvImportBusy ? (
                                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                                    ) : (
                                        <Upload className="h-4 w-4 shrink-0" aria-hidden />
                                    )}
                                    <span>Choose CSV…</span>
                                </button>
                            </div>
                            {csvImportLastResult && (
                                <div
                                    className={`rounded-[12px] border px-4 py-3 text-sm ${
                                        csvImportLastResult.created > 0
                                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                            : "border-amber-200 bg-amber-50 text-amber-950"
                                    }`}
                                >
                                    <p className="font-semibold">{csvImportLastResult.message}</p>
                                    {csvImportLastResult.created > 0 ? (
                                        <p className="mt-1 text-emerald-900/90">Created {csvImportLastResult.created} asset(s).</p>
                                    ) : null}
                                    {csvImportLastResult.errors.length > 0 ? (
                                        <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs border-t border-current/10 pt-2">
                                            {csvImportLastResult.errors.map((err, idx) => (
                                                <li key={`${err.row}-${idx}`}>
                                                    {err.row > 0 ? `Row ${err.row}: ` : null}
                                                    {err.message}
                                                </li>
                                            ))}
                                        </ul>
                                    ) : null}
                                </div>
                            )}
                        </div>
                        <div className="flex shrink-0 justify-end border-t border-gray-100 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={() => {
                                    if (!csvImportBusy) closeModal();
                                }}
                                className="rounded-full border border-gray-200 bg-white px-5 py-2 text-xs sm:text-sm font-medium text-[#262626] transition hover:bg-[#F5F5F7] disabled:opacity-60 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add / Edit Asset Modal */}
            {(modalMode === "add" || modalMode === "edit") && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isSubmitting) closeModal();
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-asset-title"
                        className="relative w-full max-w-lg bg-white rounded-[16px] shadow-2xl border border-gray-200/80 overflow-hidden max-h-[min(90vh,720px)] flex flex-col"
                    >
                        <div className="relative overflow-hidden px-5 py-4 border-b border-white/10 bg-[#04163b] text-white flex items-start justify-between gap-4 shrink-0">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                            <div className="relative z-10 min-w-0">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    Asset Management
                                </span>
                                <h3 id="add-asset-title" className="text-lg font-light text-white tracking-tight">
                                    {modalMode === "edit" ? "Edit Asset" : "Add Asset"}
                                </h3>
                                <p className="text-xs text-white/70 mt-0.5">
                                    {modalMode === "edit"
                                        ? "Update asset details and save changes."
                                        : "Register hardware and optionally link it to a company."}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!isSubmitting) closeModal();
                                }}
                                className="relative z-10 shrink-0 text-white/75 hover:text-white rounded-[8px] p-1.5 hover:bg-white/10 transition-colors cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAsset} className="p-5 overflow-y-auto flex-1 flex flex-col gap-3.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div>
                                    <label htmlFor="ast-tag" className="block text-xs font-semibold text-[#262626] mb-1">
                                        Tag / Serial
                                    </label>
                                    <input
                                        id="ast-tag"
                                        name="tagCode"
                                        value={formValues.tagCode}
                                        onChange={handleInputChange}
                                        className={INPUT_CLASS}
                                        placeholder="RFID / S/N"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="ast-cat" className="block text-xs font-semibold text-[#262626] mb-1">
                                        Category
                                    </label>
                                    <input
                                        id="ast-cat"
                                        name="category"
                                        value={formValues.category}
                                        onChange={handleInputChange}
                                        className={INPUT_CLASS}
                                        placeholder="e.g. Reader, Tag"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="ast-name" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Asset name
                                </label>
                                <input
                                    id="ast-name"
                                    name="assetName"
                                    value={formValues.assetName}
                                    onChange={handleInputChange}
                                    required
                                    className={INPUT_CLASS}
                                    placeholder="e.g. UHF Reader PR-902"
                                />
                            </div>

                            <div>
                                <label htmlFor="ast-description" className="block text-xs font-semibold text-[#262626] mb-1">
                                    Asset description{" "}
                                    <span className="font-normal text-[#616161]">(optional)</span>
                                </label>
                                <textarea
                                    id="ast-description"
                                    name="assetDescription"
                                    rows={3}
                                    value={formValues.assetDescription}
                                    onChange={handleInputChange}
                                    className={`${INPUT_CLASS} resize-none`}
                                    placeholder="Specs, location, commissioning notes…"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div>
                                    <label htmlFor="ast-company" className="block text-xs font-semibold text-[#262626] mb-1">
                                        Company{" "}
                                        <span className="font-normal text-[#616161]">(optional)</span>
                                    </label>
                                    <select
                                        id="ast-company"
                                        name="companyId"
                                        value={formValues.companyId}
                                        onChange={handleInputChange}
                                        className={INPUT_CLASS}
                                    >
                                        <option value="">— None —</option>
                                        {companyOptions.map((c) => (
                                            <option key={c.id} value={String(c.id)}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="ast-status" className="block text-xs font-semibold text-[#262626] mb-1">
                                        Status
                                    </label>
                                    <select
                                        id="ast-status"
                                        name="status"
                                        value={formValues.status}
                                        onChange={handleInputChange}
                                        className={INPUT_CLASS}
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Maintenance">Maintenance</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-3.5 flex items-center justify-end gap-2.5 border-t border-gray-100 -mx-5 px-5 mt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!isSubmitting) closeModal();
                                    }}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 rounded-full border border-gray-200 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                                            <span>Saving...</span>
                                        </>
                                    ) : modalMode === "edit" ? (
                                        "Save changes"
                                    ) : (
                                        "Create asset"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
    AlertCircle,
    BarChart3,
    Building2,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Eye,
    FileSpreadsheet,
    FileText,
    Filter,
    Loader2,
    RefreshCw,
    Search,
    X,
} from "lucide-react";
import { toDateOnlyString } from "@/lib/dateOnly";
import {
    exportAmcReportToExcel,
    exportAmcReportToPdf,
    exportWithoutAmcReportToExcel,
    exportWithoutAmcReportToPdf,
    type AmcReportExportRow,
} from "@/lib/amcReportExport";

export type WorkRecordsReportVariant = "amc" | "without_amc";

type VariantConfig = {
    title: string;
    description: string;
    icon: LucideIcon;
    apiPath: string;
    filtersId: string;
    loadingLabel: string;
    emptyLabel: string;
    loadErrorDefault: string;
    viewRecordTitle: (id: number) => string;
    exportExcel: (rows: AmcReportExportRow[]) => Promise<void>;
    exportPdf: (rows: AmcReportExportRow[]) => Promise<void>;
};

const VARIANT_CONFIG: Record<WorkRecordsReportVariant, VariantConfig> = {
    amc: {
        title: "AMC Report",
        description: "Work records from AMC service visits — saved from employee AMC Work scans.",
        icon: BarChart3,
        apiPath: "/api/admin/amc/work-records",
        filtersId: "amc-report-filters",
        loadingLabel: "Loading AMC reports…",
        emptyLabel: "No AMC work records yet.",
        loadErrorDefault: "Failed to load AMC reports",
        viewRecordTitle: (id) => `AMC Work Record #${id}`,
        exportExcel: exportAmcReportToExcel,
        exportPdf: exportAmcReportToPdf,
    },
    without_amc: {
        title: "Without AMC Report",
        description:
            "Work records from non-AMC service visits — saved from employee Without AMC Work.",
        icon: FileText,
        apiPath: "/api/admin/without-amc/work-records",
        filtersId: "without-amc-report-filters",
        loadingLabel: "Loading Without AMC reports…",
        emptyLabel: "No Without AMC work records yet.",
        loadErrorDefault: "Failed to load Without AMC reports",
        viewRecordTitle: (id) => `Without AMC Work Record #${id}`,
        exportExcel: exportWithoutAmcReportToExcel,
        exportPdf: exportWithoutAmcReportToPdf,
    },
};

type WorkRecord = {
    id: number;
    assetId: number;
    employeeId: string;
    employeeName: string;
    scannedTagCode: string;
    companyName: string;
    assetName: string;
    assetDescription: string;
    tagCode: string;
    category: string;
    status: string;
    ticketNumber: string;
    userKnownIssue: string;
    userIssueReportingDate: string;
    engineerRemarks: string;
    engineerRemarksDateTime: string;
    savedAt: string;
    remarksSavedDate: string;
    companyId: number | null;
    workType: string;
    updatedAt: string;
};

type ReportFilters = {
    search: string;
    company: string;
    engineer: string;
    category: string;
    issueDateFrom: string;
    issueDateTo: string;
    remarksDateFrom: string;
    remarksDateTo: string;
};

const emptyFilters = (): ReportFilters => ({
    search: "",
    company: "",
    engineer: "",
    category: "",
    issueDateFrom: "",
    issueDateTo: "",
    remarksDateFrom: "",
    remarksDateTo: "",
});

type WorkRecordApiRow = {
    id?: number | string | null;
    asset_id?: number | string | null;
    employee_id?: string | null;
    employee_name?: string | null;
    scanned_tag_code?: string | null;
    company_name?: string | null;
    asset_name?: string | null;
    asset_description?: string | null;
    tag_code?: string | null;
    category?: string | null;
    status?: string | null;
    user_known_issue?: string | null;
    ticket_number?: string | null;
    user_issue_reporting_date?: string | null;
    engineer_remarks?: string | null;
    engineer_remarks_date_time?: string | null;
    company_id?: number | string | null;
    work_type?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
};

const TABLE_COL_SPAN = 11;

const FILTER_CONTROL_CLASS =
    "w-full rounded-[10px] border border-gray-200 bg-[#F5F5F7]/70 px-3 py-1.5 text-xs sm:text-sm text-[#1a1a1a] placeholder:text-[#616161] outline-none transition focus:bg-white focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";

function str(value: unknown): string {
    return typeof value === "string" ? value.trim() : value === null || value === undefined ? "" : String(value).trim();
}

function toDateOnly(raw: unknown): string {
    const s = str(raw);
    if (!s) return "";
    const match = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : s;
}

function formatDateTime(raw: unknown): string {
    if (raw === null || raw === undefined || raw === "") return "";
    const d = raw instanceof Date ? raw : new Date(String(raw));
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function datePartFromRaw(raw: unknown): string {
    return toDateOnlyString(raw);
}

function engineerKey(r: Pick<WorkRecord, "employeeId" | "employeeName">): string {
    return r.employeeId || r.employeeName;
}

function engineerLabel(key: string, records: WorkRecord[]): string {
    const match = records.find((r) => engineerKey(r) === key);
    if (!match) return key;
    return match.employeeName || match.employeeId || key;
}

function dateInRange(value: string, from: string, to: string): boolean {
    if (!from && !to) return true;
    if (!value) return false;
    if (from && value < from) return false;
    if (to && value > to) return false;
    return true;
}

function hasActiveFilters(filters: ReportFilters): boolean {
    return Boolean(
        filters.search.trim() ||
            filters.company ||
            filters.engineer ||
            filters.category ||
            filters.issueDateFrom ||
            filters.issueDateTo ||
            filters.remarksDateFrom ||
            filters.remarksDateTo,
    );
}

function formatDateDisplay(isoDate: string): string {
    if (!isoDate) return "";
    const d = new Date(`${isoDate}T12:00:00`);
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString(undefined, { dateStyle: "medium" });
}

function mapApiRow(row: WorkRecordApiRow, variant: WorkRecordsReportVariant): WorkRecord {
    const id = typeof row.id === "number" ? row.id : Number(row.id);
    const assetId = typeof row.asset_id === "number" ? row.asset_id : Number(row.asset_id);
    const companyIdRaw = row.company_id;
    const companyIdNum =
        companyIdRaw === null || companyIdRaw === undefined ? null : Number(companyIdRaw);
    return {
        id: Number.isFinite(id) ? id : 0,
        assetId: Number.isFinite(assetId) ? assetId : 0,
        employeeId: str(row.employee_id),
        employeeName: str(row.employee_name),
        scannedTagCode: str(row.scanned_tag_code),
        companyId: Number.isFinite(companyIdNum) ? companyIdNum : null,
        companyName: str(row.company_name),
        assetName: str(row.asset_name),
        assetDescription: str(row.asset_description),
        tagCode: str(row.tag_code),
        category: str(row.category),
        status: str(row.status),
        ticketNumber: str(row.ticket_number),
        userKnownIssue: str(row.user_known_issue),
        userIssueReportingDate: toDateOnly(row.user_issue_reporting_date),
        engineerRemarks: str(row.engineer_remarks),
        engineerRemarksDateTime: formatDateTime(row.engineer_remarks_date_time),
        savedAt: formatDateTime(row.created_at),
        remarksSavedDate: datePartFromRaw(row.engineer_remarks_date_time),
        workType: variant === "amc" ? str(row.work_type) || "amc" : "without_amc",
        updatedAt: formatDateTime(row.updated_at),
    };
}

function recordMatchesFilters(r: WorkRecord, filters: ReportFilters): boolean {
    if (filters.company && r.companyName !== filters.company) return false;
    if (filters.engineer && engineerKey(r) !== filters.engineer) return false;
    if (filters.category && r.category !== filters.category) return false;
    if (!dateInRange(r.userIssueReportingDate, filters.issueDateFrom, filters.issueDateTo)) return false;
    if (!dateInRange(r.remarksSavedDate, filters.remarksDateFrom, filters.remarksDateTo)) return false;

    const q = filters.search.trim().toLowerCase();
    if (!q) return true;

    const haystack = [
        r.employeeName,
        r.employeeId,
        r.companyName,
        r.assetName,
        r.tagCode,
        r.scannedTagCode,
        r.category,
        r.ticketNumber,
        r.userKnownIssue,
        r.engineerRemarks,
    ]
        .join(" ")
        .toLowerCase();

    return haystack.includes(q);
}

function toExportRows(records: WorkRecord[]): AmcReportExportRow[] {
    return records.map((r, index) => ({
        countSerial: index + 1,
        recordId: r.id,
        engineerName: r.employeeName || r.employeeId,
        company: r.companyName,
        assetName: r.assetName,
        assetDescription: r.assetDescription,
        tagSerial: r.tagCode,
        category: r.category,
        assetStatus: r.status,
        ticketNumber: r.ticketNumber,
        issueReportingDate: r.userIssueReportingDate
            ? formatDateDisplay(r.userIssueReportingDate)
            : "",
        userIssue: r.userKnownIssue,
        engineerRemarks: r.engineerRemarks,
        remarksSavedOn: r.engineerRemarksDateTime,
        workType: r.workType,
        updatedAt: r.updatedAt,
    }));
}

function CellText({ value, maxWidth = "max-w-[200px]" }: { value: string; maxWidth?: string }) {
    if (!value.trim()) {
        return <span className="text-gray-400">—</span>;
    }
    return (
        <span className={`line-clamp-2 break-words ${maxWidth}`} title={value}>
            {value}
        </span>
    );
}

export default function WorkRecordsReportPage({ variant }: { variant: WorkRecordsReportVariant }) {
    const config = VARIANT_CONFIG[variant];
    const [records, setRecords] = useState<WorkRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [viewDetail, setViewDetail] = useState<WorkRecord | null>(null);
    const [filters, setFilters] = useState<ReportFilters>(emptyFilters);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [exportBusy, setExportBusy] = useState<"excel" | "pdf" | null>(null);

    const loadRecords = useCallback(async () => {
        try {
            setLoadError("");
            setIsLoading(true);
            const res = await fetch(config.apiPath, { cache: "no-store" });
            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                const msg = typeof (data as { message?: string }).message === "string"
                    ? (data as { message: string }).message
                    : config.loadErrorDefault;
                throw new Error(msg);
            }

            const rows = Array.isArray(data) ? (data as WorkRecordApiRow[]) : [];
            setRecords(rows.map((row) => mapApiRow(row, variant)).filter((r) => r.id > 0));
        } catch (err) {
            setRecords([]);
            setLoadError(err instanceof Error ? err.message : config.loadErrorDefault);
        } finally {
            setIsLoading(false);
        }
    }, [config.apiPath, config.loadErrorDefault, variant]);

    useEffect(() => {
        let active = true;
        const fetchInitial = async () => {
            try {
                const res = await fetch(config.apiPath, { cache: "no-store" });
                const data = await res.json().catch(() => ({}));
                if (!active) return;

                if (!res.ok) {
                    const msg = typeof (data as { message?: string }).message === "string"
                        ? (data as { message: string }).message
                        : config.loadErrorDefault;
                    throw new Error(msg);
                }

                const rows = Array.isArray(data) ? (data as WorkRecordApiRow[]) : [];
                setRecords(rows.map((row) => mapApiRow(row, variant)).filter((r) => r.id > 0));
                setLoadError("");
            } catch (err) {
                if (!active) return;
                setRecords([]);
                setLoadError(err instanceof Error ? err.message : config.loadErrorDefault);
            } finally {
                if (active) setIsLoading(false);
            }
        };

        void fetchInitial();
        return () => {
            active = false;
        };
    }, [config.apiPath, config.loadErrorDefault, variant]);

    const filterOptions = useMemo(() => {
        const companies = [...new Set(records.map((r) => r.companyName).filter(Boolean))].sort((a, b) =>
            a.localeCompare(b),
        );
        const engineerKeys = [...new Set(records.map(engineerKey).filter(Boolean))].sort((a, b) =>
            engineerLabel(a, records).localeCompare(engineerLabel(b, records)),
        );
        const categories = [...new Set(records.map((r) => r.category).filter(Boolean))].sort((a, b) =>
            a.localeCompare(b),
        );
        return { companies, engineerKeys, categories };
    }, [records]);

    const filteredRecords = useMemo(
        () => records.filter((r) => recordMatchesFilters(r, filters)),
        [records, filters],
    );

    const filtersActive = hasActiveFilters(filters);

    const stats = useMemo(() => {
        const source = filtersActive ? filteredRecords : records;
        const total = source.length;
        const withIssue = source.filter((r) => r.userKnownIssue.trim()).length;
        const withRemarks = source.filter((r) => r.engineerRemarks.trim()).length;
        const companies = new Set(source.map((r) => r.companyName).filter(Boolean)).size;
        return [
            {
                label: filtersActive ? "Matching Records" : "Total Records",
                value: String(total),
                icon: config.icon,
                iconTone: "bg-[#0078D4]/10 text-[#0078D4]",
            },
            {
                label: "With User Issue",
                value: String(withIssue),
                icon: AlertCircle,
                iconTone: "bg-amber-50 text-amber-600",
            },
            {
                label: "With Remarks",
                value: String(withRemarks),
                icon: CheckCircle2,
                iconTone: "bg-emerald-50 text-emerald-600",
            },
            {
                label: "Companies",
                value: String(companies),
                icon: Building2,
                iconTone: "bg-[#0078D4]/10 text-[#0078D4]",
            },
        ];
    }, [records, filteredRecords, filtersActive, config.icon]);

    const updateFilter = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const canExport = !isLoading && records.length > 0;
    const canExportFiltered = !isLoading && filteredRecords.length > 0;
    const exportRows = useMemo(() => toExportRows(records), [records]);
    const filteredExportRows = useMemo(() => toExportRows(filteredRecords), [filteredRecords]);

    const runExportExcel = async (rows: AmcReportExportRow[]) => {
        if (rows.length === 0) return;
        setExportBusy("excel");
        try {
            await config.exportExcel(rows);
        } catch (err) {
            window.alert(err instanceof Error ? err.message : "Failed to export Excel file.");
        } finally {
            setExportBusy(null);
        }
    };

    const runExportPdf = async (rows: AmcReportExportRow[]) => {
        if (rows.length === 0) return;
        setExportBusy("pdf");
        try {
            await config.exportPdf(rows);
        } catch (err) {
            window.alert(err instanceof Error ? err.message : "Failed to export PDF.");
        } finally {
            setExportBusy(null);
        }
    };

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Compact Hero Header Banner */}
            <section className="relative overflow-hidden rounded-[14px] bg-[#04163b] text-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium mb-1.5">
                            Asset Management
                        </span>
                        <h2 className="text-lg sm:text-xl font-light text-white tracking-tight">
                            {config.title}
                        </h2>
                        <p className="text-xs text-white/75 mt-0.5">{config.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => void runExportExcel(exportRows)}
                            disabled={!canExport || exportBusy !== null}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[36px] rounded-full border border-white/15 bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-normal text-white transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            title={canExport ? "Export all data to Excel" : "No data to export"}
                        >
                            {exportBusy === "excel" ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            ) : (
                                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                            )}
                            <span>Export Excel</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => void runExportPdf(exportRows)}
                            disabled={!canExport || exportBusy !== null}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[36px] rounded-full border border-white/15 bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-normal text-white transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            title={canExport ? "Download all data as PDF" : "No data to export"}
                        >
                            {exportBusy === "pdf" ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            ) : (
                                <FileText className="h-3.5 w-3.5 text-rose-300" aria-hidden />
                            )}
                            <span>Export PDF</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => void loadRecords()}
                            disabled={isLoading || exportBusy !== null}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[36px] rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-4 py-1.5 text-xs font-medium text-white transition disabled:opacity-60 cursor-pointer"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} aria-hidden />
                            <span>Refresh</span>
                        </button>
                    </div>
                </div>
            </section>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {stats.map((s) => {
                    const Icon = s.icon;
                    return (
                        <div
                            key={s.label}
                            className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-xs flex items-start justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    {s.label}
                                </p>
                                <p className="mt-1 text-2xl sm:text-[26px] font-light tracking-tight text-[#1a1a1a]">
                                    {isLoading ? (
                                        <span className="inline-block w-8 h-7 bg-[#F5F5F7] animate-pulse rounded-[6px]" />
                                    ) : (
                                        s.value
                                    )}
                                </p>
                            </div>
                            <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${s.iconTone}`}>
                                <Icon className="w-4 h-4" aria-hidden />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Collapsible Filter Panel */}
            <div className="rounded-[14px] border border-gray-200/80 bg-white shadow-xs overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <button
                        type="button"
                        onClick={() => setFiltersOpen((open) => !open)}
                        className="inline-flex items-center gap-2 text-sm font-medium text-[#1a1a1a] rounded-[8px] hover:bg-[#F5F5F7] px-2 py-1 -ml-2 transition cursor-pointer"
                        aria-expanded={filtersOpen}
                        aria-controls={config.filtersId}
                    >
                        <Filter className="h-4 w-4 text-[#0078D4] shrink-0" aria-hidden />
                        <span>Filters</span>
                        {filtersOpen ? (
                            <ChevronUp className="h-4 w-4 text-[#616161]" aria-hidden />
                        ) : (
                            <ChevronDown className="h-4 w-4 text-[#616161]" aria-hidden />
                        )}
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                        {filtersActive && !filtersOpen ? (
                            <span className="rounded-full bg-[#0078D4]/10 border border-[#0078D4]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#0078D4]">
                                Filters active
                            </span>
                        ) : null}
                        {filtersActive && filtersOpen ? (
                            <p className="text-[11px] text-[#616161]">
                                Showing {filteredRecords.length} of {records.length} records
                            </p>
                        ) : null}
                        <button
                            type="button"
                            onClick={() => setFiltersOpen((open) => !open)}
                            className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F7] cursor-pointer"
                        >
                            {filtersOpen ? "Hide" : "Show"}
                        </button>
                    </div>
                </div>

                <div
                    id={config.filtersId}
                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
                        filtersOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                >
                    <div className="min-h-0 overflow-hidden">
                        <div className="space-y-3 border-t border-gray-100 px-4 pb-4 pt-3.5">
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#616161]"
                                    aria-hidden
                                />
                                <input
                                    type="search"
                                    value={filters.search}
                                    onChange={(e) => updateFilter("search", e.target.value)}
                                    placeholder="Search engineer, company, asset, tag, issue, remarks…"
                                    className={`${FILTER_CONTROL_CLASS} pl-8`}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                                <FilterSelect
                                    label="Company"
                                    value={filters.company}
                                    onChange={(v) => updateFilter("company", v)}
                                    options={filterOptions.companies}
                                />
                                <FilterSelect
                                    label="Engineer name"
                                    value={filters.engineer}
                                    onChange={(v) => updateFilter("engineer", v)}
                                    options={filterOptions.engineerKeys}
                                    formatOption={(key) => engineerLabel(key, records)}
                                />
                                <FilterSelect
                                    label="Category"
                                    value={filters.category}
                                    onChange={(v) => updateFilter("category", v)}
                                    options={filterOptions.categories}
                                />
                                <div className="hidden lg:block" aria-hidden />
                                <FilterDate
                                    label="Issue date from"
                                    value={filters.issueDateFrom}
                                    onChange={(v) => updateFilter("issueDateFrom", v)}
                                />
                                <FilterDate
                                    label="Issue date to"
                                    value={filters.issueDateTo}
                                    onChange={(v) => updateFilter("issueDateTo", v)}
                                />
                                <FilterDate
                                    label="Remarks saved from"
                                    value={filters.remarksDateFrom}
                                    onChange={(v) => updateFilter("remarksDateFrom", v)}
                                />
                                <FilterDate
                                    label="Remarks saved to"
                                    value={filters.remarksDateTo}
                                    onChange={(v) => updateFilter("remarksDateTo", v)}
                                />
                            </div>

                            <div className="flex flex-wrap justify-end gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => void runExportExcel(filteredExportRows)}
                                    disabled={!canExportFiltered || exportBusy !== null}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0078D4]/25 bg-[#0078D4]/5 px-3.5 py-1.5 text-xs font-medium text-[#0078D4] transition hover:bg-[#0078D4]/10 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                    title={
                                        canExportFiltered
                                            ? `Export ${filteredRecords.length} filtered record(s) to Excel`
                                            : "No matching records to export"
                                    }
                                >
                                    {exportBusy === "excel" ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                    ) : (
                                        <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden />
                                    )}
                                    <span>Export Filtered Excel</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void runExportPdf(filteredExportRows)}
                                    disabled={!canExportFiltered || exportBusy !== null}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0078D4]/25 bg-[#0078D4]/5 px-3.5 py-1.5 text-xs font-medium text-[#0078D4] transition hover:bg-[#0078D4]/10 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                    title={
                                        canExportFiltered
                                            ? `Export ${filteredRecords.length} filtered record(s) as PDF`
                                            : "No matching records to export"
                                    }
                                >
                                    {exportBusy === "pdf" ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                    ) : (
                                        <FileText className="h-3.5 w-3.5" aria-hidden />
                                    )}
                                    <span>Export Filtered PDF</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFilters(emptyFilters())}
                                    disabled={!filtersActive}
                                    className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                >
                                    Clear filters
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Records Table */}
            <div className="bg-white rounded-[14px] border border-gray-200/80 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <h3 className="text-base font-normal text-[#1a1a1a] tracking-tight">Service Work Records</h3>
                    <p className="text-[11px] text-[#616161]">
                        {filtersActive
                            ? `Showing ${filteredRecords.length} of ${records.length} records`
                            : `Showing ${records.length} records`}
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-[1100px] w-full">
                        <thead className="bg-[#F5F5F7]/80 border-b border-gray-200/70">
                            <tr>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Engineer Name
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Company
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Asset
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Tag / Serial
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Category
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Ticket number
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Issue date
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    User Issue
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Engineer remarks
                                </th>
                                <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    Remarks saved
                                </th>
                                <th className="px-3.5 py-2.5 text-right text-[11px] font-semibold text-[#616161] uppercase tracking-wider whitespace-nowrap">
                                    View
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {isLoading && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161]" colSpan={TABLE_COL_SPAN}>
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" aria-hidden />
                                            {config.loadingLabel}
                                        </span>
                                    </td>
                                </tr>
                            )}
                            {!isLoading && records.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={TABLE_COL_SPAN}>
                                        {loadError || config.emptyLabel}
                                    </td>
                                </tr>
                            )}
                            {!isLoading && records.length > 0 && filteredRecords.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={TABLE_COL_SPAN}>
                                        No records match your filters. Try adjusting or{" "}
                                        <button
                                            type="button"
                                            onClick={() => setFilters(emptyFilters())}
                                            className="font-medium text-[#0078D4] hover:underline cursor-pointer"
                                        >
                                            clearing filters
                                        </button>
                                        .
                                    </td>
                                </tr>
                            )}
                            {!isLoading &&
                                filteredRecords.map((r) => (
                                    <tr key={r.id} className="hover:bg-[#F5F5F7]/60 transition-colors">
                                        <td className="px-3.5 py-2.5 text-sm text-[#1a1a1a]">
                                            <span className="font-semibold block">{r.employeeName || r.employeeId || "—"}</span>
                                            {r.employeeName && r.employeeId ? (
                                                <span className="text-[11px] text-[#616161]">{r.employeeId}</span>
                                            ) : null}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-sm text-[#262626]">
                                            <CellText value={r.companyName} maxWidth="max-w-[140px]" />
                                        </td>
                                        <td className="px-3.5 py-2.5 text-sm text-[#1a1a1a] font-medium">
                                            <CellText value={r.assetName} maxWidth="max-w-[160px]" />
                                        </td>
                                        <td className="px-3.5 py-2.5 text-[#262626] font-mono text-xs whitespace-nowrap">
                                            {(r.tagCode || r.scannedTagCode).trim() ? (
                                                r.tagCode || r.scannedTagCode
                                            ) : (
                                                <span className="text-gray-400 font-sans">—</span>
                                            )}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-sm text-[#262626] whitespace-nowrap">
                                            {r.category.trim() ? r.category : <span className="text-gray-400">—</span>}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-xs text-[#262626] whitespace-nowrap font-mono">
                                            {r.ticketNumber.trim() ? (
                                                r.ticketNumber
                                            ) : (
                                                <span className="text-gray-400 font-sans">—</span>
                                            )}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-xs sm:text-sm text-[#262626] whitespace-nowrap">
                                            {r.userIssueReportingDate ? (
                                                formatDateDisplay(r.userIssueReportingDate)
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-xs sm:text-sm text-[#616161]">
                                            <CellText value={r.userKnownIssue} />
                                        </td>
                                        <td className="px-3.5 py-2.5 text-xs sm:text-sm text-[#616161]">
                                            <CellText value={r.engineerRemarks} />
                                        </td>
                                        <td className="px-3.5 py-2.5 text-xs sm:text-sm text-[#262626] whitespace-nowrap">
                                            {r.engineerRemarksDateTime || (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-right">
                                            <button
                                                type="button"
                                                onClick={() => setViewDetail(r)}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#616161] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] cursor-pointer"
                                                title="View full record"
                                                aria-label="View full record"
                                            >
                                                <Eye className="h-4 w-4" aria-hidden />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* View Work Record Modal */}
            {viewDetail ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setViewDetail(null)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="work-record-view-title"
                        className="relative flex max-h-[min(90vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#04163b] text-white flex shrink-0 items-center justify-between gap-4 px-5 py-4">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                            <div className="relative z-10">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    Service Record
                                </span>
                                <h3 id="work-record-view-title" className="text-lg font-light tracking-tight text-white">
                                    {config.viewRecordTitle(viewDetail.id)}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewDetail(null)}
                                className="relative z-10 shrink-0 rounded-[8px] p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" strokeWidth={2} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <Detail label="Saved at" value={viewDetail.savedAt} />
                                <Detail label="Engineer Name" value={viewDetail.employeeName || viewDetail.employeeId} />
                                <Detail label="Company" value={viewDetail.companyName} />
                                <Detail label="Asset name" value={viewDetail.assetName} />
                                <Detail label="Tag / serial" value={viewDetail.tagCode || viewDetail.scannedTagCode} />
                                <Detail label="Scanned code" value={viewDetail.scannedTagCode} />
                                <Detail label="Category" value={viewDetail.category} />
                                <Detail label="Asset status" value={viewDetail.status} />
                                <Detail label="Ticket number" value={viewDetail.ticketNumber} />
                                <Detail
                                    label="Issue reporting date"
                                    value={
                                        viewDetail.userIssueReportingDate
                                            ? formatDateDisplay(viewDetail.userIssueReportingDate)
                                            : ""
                                    }
                                />
                                <div className="sm:col-span-2">
                                    <Detail label="Remarks saved on" value={viewDetail.engineerRemarksDateTime} />
                                </div>
                                <div className="sm:col-span-2">
                                    <Detail label="User Issue" value={viewDetail.userKnownIssue} multiline />
                                </div>
                                <div className="sm:col-span-2">
                                    <Detail label="Engineer remarks" value={viewDetail.engineerRemarks} multiline />
                                </div>
                                {viewDetail.assetDescription ? (
                                    <div className="sm:col-span-2">
                                        <Detail label="Asset description" value={viewDetail.assetDescription} multiline />
                                    </div>
                                ) : null}
                            </div>
                        </div>
                        <div className="flex shrink-0 justify-end border-t border-gray-100 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={() => setViewDetail(null)}
                                className="rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

function FilterSelect({
    label,
    value,
    onChange,
    options,
    formatOption,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: string[];
    formatOption?: (value: string) => string;
}) {
    return (
        <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                {label}
            </label>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={FILTER_CONTROL_CLASS}
            >
                <option value="">All</option>
                {options.map((opt) => (
                    <option key={opt} value={opt}>
                        {formatOption ? formatOption(opt) : opt}
                    </option>
                ))}
            </select>
        </div>
    );
}

function FilterDate({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                {label}
            </label>
            <input
                type="date"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={FILTER_CONTROL_CLASS}
            />
        </div>
    );
}

function Detail({
    label,
    value,
    multiline = false,
}: {
    label: string;
    value: string;
    multiline?: boolean;
}) {
    const display = value.trim() || "—";
    return (
        <div className="rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">{label}</p>
            <p
                className={`mt-1 text-sm font-medium text-[#1a1a1a] break-words ${multiline ? "whitespace-pre-wrap" : ""}`}
            >
                {display}
            </p>
        </div>
    );
}

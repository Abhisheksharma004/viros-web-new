"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Check, FileText, Loader2, ScanLine, Search } from "lucide-react";
import { toDateOnlyString } from "@/lib/dateOnly";

const AssetBarcodeScanner = dynamic(() => import("@/components/employee-dashboard/AssetBarcodeScanner"), {
    ssr: false,
});

type LookupMode = "idle" | "found" | "manual_new";

type WorkRecordRow = {
    id?: number | string | null;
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
};

type PreviousWorkRecord = {
    ticketNumber: string;
    userIssueReportingDate: string;
    userKnownIssue: string;
    engineerRemarks: string;
    engineerRemarksDateTime: string;
};

type NewWorkNotesForm = {
    ticketNumber: string;
    userIssueReportingDate: string;
    userKnownIssue: string;
    engineerRemarks: string;
};

type CompanyOption = { id: number; name: string };

type ManualAssetForm = {
    companyId: string;
    assetName: string;
    assetDescription: string;
    tagCode: string;
    category: string;
};

type AssetStatus = "Active" | "Inactive" | "Maintenance";

const emptyNewWorkNotes = (): NewWorkNotesForm => ({
    ticketNumber: "",
    userIssueReportingDate: "",
    userKnownIssue: "",
    engineerRemarks: "",
});

const emptyManualAsset = (serial: string): ManualAssetForm => ({
    companyId: "",
    assetName: "",
    assetDescription: "",
    tagCode: serial,
    category: "",
});

const btnPrimary =
    "inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-3 min-h-[2.75rem] text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] touch-manipulation disabled:opacity-60 disabled:active:scale-100";
const btnSecondary =
    "inline-flex w-full items-center justify-center gap-2 rounded-[6px] border border-gray-200 bg-white px-4 py-3 min-h-[2.75rem] text-sm font-semibold text-[#262626] shadow-xs transition active:scale-[0.98] touch-manipulation hover:bg-gray-50 disabled:opacity-60 disabled:active:scale-100";
const inputField =
    "w-full min-h-[2.75rem] rounded-[6px] border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20";
const textareaField =
    "w-full min-h-[6rem] rounded-[6px] border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none transition resize-y focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/20";

function formatDisplayDateTime(raw: unknown): string {
    if (raw === null || raw === undefined) return "";
    const d = raw instanceof Date ? raw : new Date(String(raw));
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function formatDisplayDate(raw: string): string {
    if (!raw.trim()) return "";
    const d = new Date(`${raw}T12:00:00`);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toLocaleDateString(undefined, { dateStyle: "medium" });
}

function toDateInputValue(raw: unknown): string {
    return toDateOnlyString(raw);
}

function str(value: unknown): string {
    return typeof value === "string" ? value.trim() : value === null || value === undefined ? "" : String(value).trim();
}

function previousFromRow(row: WorkRecordRow): PreviousWorkRecord | null {
    const ticketNumber = str(row.ticket_number);
    const userKnownIssue = str(row.user_known_issue);
    const userIssueReportingDate = toDateInputValue(row.user_issue_reporting_date);
    const engineerRemarks = str(row.engineer_remarks);
    const engineerRemarksDateTime = formatDisplayDateTime(row.engineer_remarks_date_time);
    if (
        !ticketNumber &&
        !userKnownIssue &&
        !userIssueReportingDate &&
        !engineerRemarks &&
        !engineerRemarksDateTime
    ) {
        return null;
    }
    return {
        ticketNumber,
        userKnownIssue,
        userIssueReportingDate,
        engineerRemarks,
        engineerRemarksDateTime,
    };
}

function hasNewWorkEntry(notes: NewWorkNotesForm): boolean {
    return Boolean(
        notes.ticketNumber.trim() ||
            notes.userKnownIssue.trim() ||
            notes.userIssueReportingDate.trim() ||
            notes.engineerRemarks.trim(),
    );
}

function normalizeStatus(raw: string): AssetStatus {
    const s = raw.trim();
    if (s === "Inactive") return "Inactive";
    if (s === "Maintenance") return "Maintenance";
    return "Active";
}

function StatusBadge({ status }: { status: AssetStatus }) {
    const styles: Record<AssetStatus, string> = {
        Active: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
        Inactive: "bg-gray-100 text-gray-700 border-gray-200",
        Maintenance: "bg-amber-50 text-amber-800 border-amber-200/80",
    };
    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles[status]}`}
        >
            {status === "Active" ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {status}
        </span>
    );
}

function DetailField({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0 rounded-[6px] border border-gray-200/70 bg-[#F5F5F7]/70 px-3 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#616161]">
                {label}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#1a1a1a] break-words">{value.trim() ? value : "—"}</p>
        </div>
    );
}

export default function WithoutAmcWorkPanel() {
    const [scannerOpen, setScannerOpen] = useState(false);
    const [manualCode, setManualCode] = useState("");
    const [lookupBusy, setLookupBusy] = useState(false);
    const [lookupError, setLookupError] = useState("");
    const [scannedCode, setScannedCode] = useState("");
    const [lookupMode, setLookupMode] = useState<LookupMode>("idle");
    const [existingRecord, setExistingRecord] = useState<WorkRecordRow | null>(null);
    const [manualAsset, setManualAsset] = useState<ManualAssetForm>(emptyManualAsset(""));
    const [previousRecord, setPreviousRecord] = useState<PreviousWorkRecord | null>(null);
    const [newWorkNotes, setNewWorkNotes] = useState<NewWorkNotesForm>(emptyNewWorkNotes);
    const [saveBusy, setSaveBusy] = useState(false);
    const [saveMessage, setSaveMessage] = useState("");
    const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([]);

    useEffect(() => {
        const loadCompanies = async () => {
            try {
                const res = await fetch("/api/employee/amc/companies", { cache: "no-store" });
                const data = await res.json().catch(() => []);
                if (!res.ok || !Array.isArray(data)) {
                    setCompanyOptions([]);
                    return;
                }
                const options = (data as { id?: number | string; company_name?: string }[])
                    .map((row) => {
                        const id = typeof row.id === "number" ? row.id : Number(row.id);
                        const name = typeof row.company_name === "string" ? row.company_name.trim() : "";
                        return { id, name };
                    })
                    .filter((o) => Number.isFinite(o.id) && o.id > 0 && o.name);
                setCompanyOptions(options.sort((a, b) => a.name.localeCompare(b.name)));
            } catch {
                setCompanyOptions([]);
            }
        };
        void loadCompanies();
    }, []);

    const resetWorkState = () => {
        setLookupMode("idle");
        setExistingRecord(null);
        setManualAsset(emptyManualAsset(""));
        setPreviousRecord(null);
        setNewWorkNotes(emptyNewWorkNotes());
        setSaveMessage("");
    };

    const lookupSerial = useCallback(async (code: string) => {
        const trimmed = code.trim();
        if (!trimmed) return;

        setLookupBusy(true);
        setLookupError("");
        setScannedCode(trimmed);
        resetWorkState();

        try {
            const res = await fetch(
                `/api/employee/without-amc/work-records/lookup?${new URLSearchParams({ code: trimmed })}`,
                { cache: "no-store" },
            );
            const data = (await res.json().catch(() => ({}))) as {
                found?: boolean;
                serial?: string;
                record?: WorkRecordRow;
                message?: string;
            };

            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Lookup failed");
            }

            if (data.found && data.record) {
                setLookupMode("found");
                setExistingRecord(data.record);
                setPreviousRecord(previousFromRow(data.record));
                setNewWorkNotes(emptyNewWorkNotes());
            } else {
                setLookupMode("manual_new");
                setManualAsset(emptyManualAsset(trimmed));
                setNewWorkNotes(emptyNewWorkNotes());
            }
        } catch (err) {
            setLookupError(err instanceof Error ? err.message : "Failed to look up serial");
            setLookupMode("idle");
        } finally {
            setLookupBusy(false);
        }
    }, []);

    const handleScan = useCallback(
        (code: string) => {
            setScannerOpen(false);
            void lookupSerial(code);
        },
        [lookupSerial],
    );

    const handleManualLookup = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void lookupSerial(manualCode);
    };

    const resetForNewScan = useCallback(() => {
        setScannerOpen(false);
        setLookupError("");
        setScannedCode("");
        setManualCode("");
        resetWorkState();
    }, []);

    const handleScanAgain = () => {
        resetForNewScan();
        setScannerOpen(true);
    };

    const handleNewWorkNotesChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setNewWorkNotes((prev) => ({ ...prev, [name]: value }));
        setSaveMessage("");
    };

    const handleManualAssetChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setManualAsset((prev) => ({ ...prev, [name]: value }));
        setSaveMessage("");
    };

    const handleSave = async () => {
        const serial = scannedCode.trim();
        if (!serial) return;

        if (lookupMode === "manual_new" && !manualAsset.assetName.trim()) {
            setSaveMessage("Asset name is required for a new serial number.");
            return;
        }

        if (!hasNewWorkEntry(newWorkNotes)) {
            setSaveMessage("Enter issue details and/or engineer remarks before saving.");
            return;
        }

        setSaveBusy(true);
        setSaveMessage("");

        try {
            const payload: Record<string, string | null> = {
                serial,
                scanned_tag_code: serial,
                ticket_number: newWorkNotes.ticketNumber.trim() || null,
                user_known_issue: newWorkNotes.userKnownIssue.trim() || null,
                user_issue_reporting_date: newWorkNotes.userIssueReportingDate.trim() || null,
                engineer_remarks: newWorkNotes.engineerRemarks.trim() || null,
            };

            if (lookupMode === "manual_new") {
                const selectedCompany = companyOptions.find(
                    (c) => String(c.id) === manualAsset.companyId,
                );
                payload.company_id = manualAsset.companyId.trim() || null;
                payload.company_name = selectedCompany?.name ?? null;
                payload.asset_name = manualAsset.assetName.trim();
                payload.asset_description = manualAsset.assetDescription.trim() || null;
                payload.tag_code = manualAsset.tagCode.trim() || serial;
                payload.category = manualAsset.category.trim() || null;
                payload.status = "Active";
            }

            const res = await fetch("/api/employee/without-amc/work-records", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = (await res.json().catch(() => ({}))) as { message?: string };
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to save");
            }
            resetForNewScan();
        } catch (err) {
            setSaveMessage(err instanceof Error ? err.message : "Failed to save work record.");
        } finally {
            setSaveBusy(false);
        }
    };

    const showForm = lookupMode === "found" || lookupMode === "manual_new";
    const showMobileStickyBar = showForm;
    const foundAssetName = str(existingRecord?.asset_name);
    const foundStatus = normalizeStatus(str(existingRecord?.status) || "Active");

    return (
        <div
            className={`w-full space-y-2.5 sm:space-y-3 ${showMobileStickyBar ? "pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0" : ""}`}
        >
            {/* Dark Navy Fluent Hero Header */}
            <header className="relative overflow-hidden rounded-[10px] bg-[#04163b] text-white px-3.5 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,120,212,0.34),transparent_60%)]" />
                <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            <FileText className="h-3 w-3" aria-hidden />
                            Field Service · Non-AMC
                        </div>
                        <h1 className="mt-1.5 text-lg sm:text-xl font-bold tracking-tight text-white">
                            Without AMC Work
                        </h1>
                        <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                            Scan or enter a serial number. Existing records load from Without AMC history; new serials can be entered manually.
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setScannerOpen(true)}
                            disabled={lookupBusy}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60"
                        >
                            <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                            Scan Barcode
                        </button>
                    </div>
                </div>
            </header>

            {/* Lookup & Scanner Toolbar */}
            <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:gap-3">
                    <div className="lg:w-52 shrink-0">
                        <button
                            type="button"
                            onClick={() => setScannerOpen(true)}
                            disabled={lookupBusy}
                            className={btnPrimary}
                        >
                            <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                            Scan barcode
                        </button>
                    </div>

                    <form onSubmit={handleManualLookup} className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                        <label htmlFor="manual-serial" className="text-xs font-semibold text-[#616161] sm:sr-only">
                            Serial number
                        </label>
                        <input
                            id="manual-serial"
                            type="text"
                            inputMode="text"
                            autoComplete="off"
                            autoCapitalize="characters"
                            value={manualCode}
                            onChange={(e) => setManualCode(e.target.value)}
                            placeholder="Enter serial number manually…"
                            className={`${inputField} flex-1`}
                        />
                        <button
                            type="submit"
                            disabled={lookupBusy || !manualCode.trim()}
                            className={`${btnSecondary} sm:w-auto sm:px-5 shrink-0`}
                        >
                            <Search className="h-4 w-4 shrink-0 text-[#0078D4]" aria-hidden />
                            Look up
                        </button>
                    </form>
                </div>

                {lookupBusy ? (
                    <div
                        className="flex items-center justify-center gap-2 rounded-[6px] border border-gray-200/80 bg-[#F5F5F7] py-4 text-sm font-medium text-[#262626]"
                        role="status"
                        aria-live="polite"
                    >
                        <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" aria-hidden />
                        Looking up serial…
                    </div>
                ) : null}

                {lookupError ? (
                    <div
                        className="rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                        role="alert"
                    >
                        {lookupError}
                    </div>
                ) : null}

                {lookupMode === "idle" && !lookupBusy && !lookupError ? (
                    <div className="rounded-[8px] border border-dashed border-gray-200 bg-[#F5F5F7]/60 py-8 px-4 text-center">
                        <p className="text-sm text-[#616161] leading-relaxed">
                            Tap <span className="font-semibold text-[#1a1a1a]">Scan barcode</span> or enter a serial
                            number above to load an existing record or register a new non-AMC asset.
                        </p>
                    </div>
                ) : null}
            </section>

            {lookupMode === "found" && existingRecord ? (
                <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-12">
                    {/* Left Column: Asset Details & History */}
                    <div className="lg:col-span-5 space-y-2.5 sm:space-y-3">
                        <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0078D4]">
                                        Record found
                                    </p>
                                    <h2 className="mt-1 text-base sm:text-lg font-bold text-[#1a1a1a] break-words">
                                        {foundAssetName || "—"}
                                    </h2>
                                    {scannedCode ? (
                                        <p className="mt-1 text-xs font-mono text-[#616161] break-all">
                                            Serial: {scannedCode}
                                        </p>
                                    ) : null}
                                </div>
                                <StatusBadge status={foundStatus} />
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                <DetailField label="Tag / Serial" value={str(existingRecord.tag_code) || scannedCode} />
                                <DetailField label="Category" value={str(existingRecord.category)} />
                                <DetailField label="Company" value={str(existingRecord.company_name)} />
                                <DetailField label="Record ID" value={String(existingRecord.id ?? "")} />
                                <div className="sm:col-span-2">
                                    <DetailField label="Description" value={str(existingRecord.asset_description)} />
                                </div>
                            </div>
                        </section>

                        {previousRecord ? (
                            <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-2.5">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                                        Previous record
                                    </p>
                                    <p className="text-xs text-[#616161] mt-0.5 leading-relaxed">
                                        From Without AMC history — add a new entry in the service form.
                                    </p>
                                </div>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                    {previousRecord.ticketNumber ? (
                                        <DetailField
                                            label="Ticket number"
                                            value={previousRecord.ticketNumber}
                                        />
                                    ) : null}
                                    {previousRecord.userIssueReportingDate ? (
                                        <DetailField
                                            label="Issue reporting date"
                                            value={formatDisplayDate(previousRecord.userIssueReportingDate)}
                                        />
                                    ) : null}
                                    {previousRecord.userKnownIssue ? (
                                        <div className="sm:col-span-2">
                                            <DetailField label="Recorded issue" value={previousRecord.userKnownIssue} />
                                        </div>
                                    ) : null}
                                    {previousRecord.engineerRemarks ? (
                                        <div className="sm:col-span-2">
                                            <DetailField
                                                label="Engineer remarks"
                                                value={previousRecord.engineerRemarks}
                                            />
                                        </div>
                                    ) : null}
                                    {previousRecord.engineerRemarksDateTime ? (
                                        <div className="sm:col-span-2">
                                            <DetailField
                                                label="Remarks saved on"
                                                value={previousRecord.engineerRemarksDateTime}
                                            />
                                        </div>
                                    ) : null}
                                </div>
                            </section>
                        ) : null}
                    </div>

                    {/* Right Column: Work Entry Form */}
                    <div className="lg:col-span-7">
                        <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
                            <WorkNotesForm
                                newWorkNotes={newWorkNotes}
                                onChange={handleNewWorkNotesChange}
                            />

                            {/* Desktop Actions */}
                            <div className="hidden lg:block border-t border-gray-100 pt-4 space-y-2.5">
                                {saveMessage ? (
                                    <p className="text-xs font-medium text-red-600" role="status">
                                        {saveMessage}
                                    </p>
                                ) : null}
                                <div className="flex items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={handleScanAgain}
                                        disabled={lookupBusy || saveBusy}
                                        className={`${btnSecondary} !w-auto px-5`}
                                    >
                                        <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                                        Scan again
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleSave()}
                                        disabled={saveBusy || lookupBusy}
                                        className={`${btnPrimary} !w-auto px-6`}
                                    >
                                        {saveBusy ? (
                                            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                                        ) : null}
                                        {saveBusy ? "Saving…" : "Save notes"}
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            ) : null}

            {lookupMode === "manual_new" ? (
                <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-12">
                    {/* Left Column: Manual Asset Registration */}
                    <section className="lg:col-span-5 rounded-[8px] border border-amber-200/80 bg-white p-3 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
                        <div className="rounded-[6px] border border-amber-200 bg-amber-50/70 px-3.5 py-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                                New serial number
                            </p>
                            <p className="text-xs sm:text-sm text-amber-900/90 mt-1 leading-relaxed">
                                No Without AMC record for{" "}
                                <span className="font-mono font-semibold">{scannedCode}</span>. Enter asset details and
                                work notes — nothing is loaded from AMC data.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                            <FormField label="Company">
                                <select
                                    name="companyId"
                                    value={manualAsset.companyId}
                                    onChange={handleManualAssetChange}
                                    className={inputField}
                                >
                                    <option value="">Select company</option>
                                    {companyOptions.map((company) => (
                                        <option key={company.id} value={String(company.id)}>
                                            {company.name}
                                        </option>
                                    ))}
                                </select>
                            </FormField>
                            <FormField label="Asset name" required>
                                <input
                                    name="assetName"
                                    value={manualAsset.assetName}
                                    onChange={handleManualAssetChange}
                                    className={inputField}
                                    placeholder="Asset name"
                                    required
                                />
                            </FormField>
                            <FormField label="Tag / Serial">
                                <input
                                    name="tagCode"
                                    value={manualAsset.tagCode}
                                    onChange={handleManualAssetChange}
                                    className={inputField}
                                    placeholder="Serial number"
                                />
                            </FormField>
                            <FormField label="Category">
                                <input
                                    name="category"
                                    value={manualAsset.category}
                                    onChange={handleManualAssetChange}
                                    className={inputField}
                                    placeholder="Category"
                                />
                            </FormField>
                            <div className="sm:col-span-2 lg:col-span-1">
                                <FormField label="Description">
                                    <textarea
                                        name="assetDescription"
                                        rows={3}
                                        value={manualAsset.assetDescription}
                                        onChange={handleManualAssetChange}
                                        className={textareaField}
                                        placeholder="Asset description"
                                    />
                                </FormField>
                            </div>
                        </div>
                    </section>

                    {/* Right Column: Work Notes */}
                    <section className="lg:col-span-7 rounded-[8px] border border-gray-200/80 bg-white p-3 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
                        <WorkNotesForm
                            newWorkNotes={newWorkNotes}
                            onChange={handleNewWorkNotesChange}
                        />

                        {/* Desktop Actions */}
                        <div className="hidden lg:block border-t border-gray-100 pt-4 space-y-2.5">
                            {saveMessage ? (
                                <p className="text-xs font-medium text-red-600" role="status">
                                    {saveMessage}
                                </p>
                            ) : null}
                            <div className="flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={handleScanAgain}
                                    disabled={lookupBusy || saveBusy}
                                    className={`${btnSecondary} !w-auto px-5`}
                                >
                                    <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                                    Scan again
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handleSave()}
                                    disabled={saveBusy || lookupBusy}
                                    className={`${btnPrimary} !w-auto px-6`}
                                >
                                    {saveBusy ? (
                                        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                                    ) : null}
                                    {saveBusy ? "Saving…" : "Save notes"}
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            ) : null}

            {showMobileStickyBar ? (
                <div
                    className="lg:hidden fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-50 border-t border-gray-200/90 bg-white/95 backdrop-blur-md shadow-[0_-4px_24px_rgba(0,0,0,0.08)]"
                >
                    <div className="px-4 py-3 space-y-2">
                        {saveMessage ? (
                            <p className="text-center text-xs font-medium text-red-600" role="status">
                                {saveMessage}
                            </p>
                        ) : null}
                        <div className="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                onClick={handleScanAgain}
                                disabled={lookupBusy || saveBusy}
                                className={btnSecondary}
                            >
                                <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                                <span className="truncate">Scan again</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSave()}
                                disabled={saveBusy || lookupBusy}
                                className={btnPrimary}
                            >
                                {saveBusy ? (
                                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                                ) : null}
                                <span className="truncate">{saveBusy ? "Saving…" : "Save notes"}</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {scannerOpen ? (
                <AssetBarcodeScanner
                    title="Scan barcode"
                    hint="Point the camera at the serial number or barcode."
                    onScan={handleScan}
                    onClose={() => setScannerOpen(false)}
                    disabled={lookupBusy}
                />
            ) : null}
        </div>
    );
}

function FormField({
    label,
    required,
    children,
}: {
    label: string;
    required?: boolean;
    children: React.ReactNode;
}) {
    return (
        <div>
            <label className="block text-xs font-semibold text-[#616161] mb-1.5">
                {label}
                {required ? <span className="text-red-600"> *</span> : null}
            </label>
            {children}
        </div>
    );
}

function WorkNotesForm({
    newWorkNotes,
    onChange,
}: {
    newWorkNotes: NewWorkNotesForm;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}) {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0078D4]">Work entry</p>
                <span className="text-[11px] text-[#616161]">Service &amp; engineer remarks</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                    <label htmlFor="new-ticket-number" className="block text-xs font-semibold text-[#616161] mb-1.5">
                        Ticket number
                    </label>
                    <input
                        id="new-ticket-number"
                        name="ticketNumber"
                        type="text"
                        value={newWorkNotes.ticketNumber}
                        onChange={onChange}
                        placeholder="Enter ticket number"
                        className={inputField}
                    />
                </div>
                <div>
                    <label htmlFor="new-issue-reporting-date" className="block text-xs font-semibold text-[#616161] mb-1.5">
                        Issue reporting date
                    </label>
                    <input
                        id="new-issue-reporting-date"
                        name="userIssueReportingDate"
                        type="date"
                        value={newWorkNotes.userIssueReportingDate}
                        onChange={onChange}
                        className={inputField}
                    />
                </div>
            </div>
            <div>
                <label htmlFor="new-issue" className="block text-xs font-semibold text-[#616161] mb-1.5">
                    User issue
                </label>
                <textarea
                    id="new-issue"
                    name="userKnownIssue"
                    rows={4}
                    value={newWorkNotes.userKnownIssue}
                    onChange={onChange}
                    placeholder="Describe the issue reported by the user…"
                    className={textareaField}
                />
            </div>
            <div>
                <label htmlFor="new-engineer-remarks" className="block text-xs font-semibold text-[#616161] mb-1.5">
                    Engineer remarks
                </label>
                <textarea
                    id="new-engineer-remarks"
                    name="engineerRemarks"
                    rows={4}
                    value={newWorkNotes.engineerRemarks}
                    onChange={onChange}
                    placeholder="Your observations, actions taken, parts used…"
                    className={textareaField}
                />
            </div>
        </div>
    );
}

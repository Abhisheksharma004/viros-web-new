"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Check, Loader2, ScanLine, Search } from "lucide-react";
import { toDateOnlyString } from "@/lib/dateOnly";

const AssetBarcodeScanner = dynamic(() => import("@/components/employee-dashboard/AssetBarcodeScanner"), {
    ssr: false,
});

export type EmployeeAssetWorkType = "amc" | "without_amc";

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

const emptyNewWorkNotes = (): NewWorkNotesForm => ({
    ticketNumber: "",
    userIssueReportingDate: "",
    userKnownIssue: "",
    engineerRemarks: "",
});

type AssetStatus = "Active" | "Inactive" | "Maintenance";

type AmcAsset = {
    id: number;
    tagCode: string;
    category: string;
    name: string;
    description: string;
    companyName: string;
    status: AssetStatus;
};

type AssetApiRow = {
    id?: number | string | null;
    tag_code?: string | null;
    category?: string | null;
    asset_name?: string | null;
    asset_description?: string | null;
    company_name?: string | null;
    status?: string | null;
    user_known_issue?: string | null;
    ticket_number?: string | null;
    user_issue_reporting_date?: string | null;
    engineer_remarks?: string | null;
    engineer_remarks_date_time?: string | null;
};

const btnPrimary =
    "inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white shadow-xs transition active:scale-[0.98] touch-manipulation disabled:opacity-60 disabled:active:scale-100 cursor-pointer";
const btnSecondary =
    "inline-flex w-full items-center justify-center gap-2 rounded-[6px] border border-gray-200 bg-white px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#262626] transition active:scale-[0.98] touch-manipulation hover:bg-[#F5F5F7] disabled:opacity-60 disabled:active:scale-100 cursor-pointer";
const inputField =
    "w-full min-h-[44px] rounded-[6px] border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] outline-none transition focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4]";
const textareaField =
    "w-full min-h-[100px] rounded-[6px] border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] outline-none transition resize-y focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4]";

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

function previousFromRow(row: AssetApiRow): PreviousWorkRecord | null {
    const ticketNumber = typeof row.ticket_number === "string" ? row.ticket_number.trim() : "";
    const userKnownIssue = typeof row.user_known_issue === "string" ? row.user_known_issue.trim() : "";
    const userIssueReportingDate = toDateInputValue(row.user_issue_reporting_date);
    const engineerRemarks = typeof row.engineer_remarks === "string" ? row.engineer_remarks.trim() : "";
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

function toDateInputValue(raw: unknown): string {
    return toDateOnlyString(raw);
}

function normalizeStatus(raw: string | undefined | null): AssetStatus {
    const s = (raw ?? "").trim();
    if (s === "Inactive") return "Inactive";
    if (s === "Maintenance") return "Maintenance";
    return "Active";
}

function mapApiRow(row: AssetApiRow): AmcAsset {
    const id = typeof row.id === "number" ? row.id : Number(row.id);
    return {
        id: Number.isFinite(id) ? id : 0,
        tagCode: typeof row.tag_code === "string" ? row.tag_code : "",
        category: typeof row.category === "string" ? row.category : "",
        name: typeof row.asset_name === "string" ? row.asset_name : "",
        description: typeof row.asset_description === "string" ? row.asset_description : "",
        companyName: typeof row.company_name === "string" ? row.company_name : "",
        status: normalizeStatus(row.status),
    };
}

function StatusBadge({ status }: { status: AssetStatus }) {
    const styles: Record<AssetStatus, string> = {
        Active: "bg-green-50 text-green-800 ring-1 ring-green-600/15",
        Inactive: "bg-gray-100 text-gray-700 ring-1 ring-gray-200",
        Maintenance: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/15",
    };
    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold sm:px-2.5 sm:py-1 ${styles[status]}`}
        >
            {status === "Active" ? <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {status}
        </span>
    );
}

function DetailField({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0 rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">
                {label}
            </p>
            <p className="mt-0.5 text-sm font-medium text-[#1a1a1a] break-words">{value.trim() ? value : "—"}</p>
        </div>
    );
}

export type EmployeeAssetWorkPanelProps = {
    title: string;
    description: string;
    workType: EmployeeAssetWorkType;
    icon: LucideIcon;
};

export default function EmployeeAssetWorkPanel({
    title,
    description,
    icon: Icon,
}: EmployeeAssetWorkPanelProps) {
    const [scannerOpen, setScannerOpen] = useState(false);
    const [manualCode, setManualCode] = useState("");
    const [lookupBusy, setLookupBusy] = useState(false);
    const [lookupError, setLookupError] = useState("");
    const [scannedCode, setScannedCode] = useState("");
    const [asset, setAsset] = useState<AmcAsset | null>(null);
    const [previousRecord, setPreviousRecord] = useState<PreviousWorkRecord | null>(null);
    const [newWorkNotes, setNewWorkNotes] = useState<NewWorkNotesForm>(emptyNewWorkNotes);
    const [saveBusy, setSaveBusy] = useState(false);
    const [saveMessage, setSaveMessage] = useState("");

    const resetWorkNotes = () => {
        setPreviousRecord(null);
        setNewWorkNotes(emptyNewWorkNotes());
        setSaveMessage("");
    };

    const lookupAsset = useCallback(async (code: string) => {
        const trimmed = code.trim();
        if (!trimmed) return;

        setLookupBusy(true);
        setLookupError("");
        setScannedCode(trimmed);
        setAsset(null);
        resetWorkNotes();

        try {
            const res = await fetch(
                `/api/employee/amc/assets/lookup?${new URLSearchParams({ code: trimmed })}`,
                { cache: "no-store" },
            );
            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(
                    typeof (data as { message?: string }).message === "string"
                        ? (data as { message: string }).message
                        : "Asset not found",
                );
            }

            const row = data as AssetApiRow;
            setAsset(mapApiRow(row));
            setPreviousRecord(previousFromRow(row));
            setNewWorkNotes(emptyNewWorkNotes());
        } catch (err) {
            setLookupError(err instanceof Error ? err.message : "Failed to look up asset");
        } finally {
            setLookupBusy(false);
        }
    }, []);

    const handleScan = useCallback(
        (code: string) => {
            setScannerOpen(false);
            void lookupAsset(code);
        },
        [lookupAsset],
    );

    const handleManualLookup = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void lookupAsset(manualCode);
    };

    const resetForNewScan = useCallback(() => {
        setScannerOpen(false);
        setAsset(null);
        setLookupError("");
        setScannedCode("");
        setManualCode("");
        resetWorkNotes();
        setSaveMessage("");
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

    const handleSaveWorkNotes = async () => {
        if (!asset?.id) return;

        if (!hasNewWorkEntry(newWorkNotes)) {
            setSaveMessage("Enter a new issue and/or engineer remarks before saving.");
            return;
        }

        setSaveBusy(true);
        setSaveMessage("");

        try {
            const res = await fetch(`/api/employee/amc/assets/${asset.id}/work-notes`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ticket_number: newWorkNotes.ticketNumber.trim() || null,
                    user_known_issue: newWorkNotes.userKnownIssue.trim() || null,
                    user_issue_reporting_date: newWorkNotes.userIssueReportingDate.trim() || null,
                    engineer_remarks: newWorkNotes.engineerRemarks.trim() || null,
                    scanned_tag_code: scannedCode.trim() || asset.tagCode.trim() || null,
                }),
            });
            const data = (await res.json().catch(() => ({}))) as AssetApiRow & { message?: string };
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

    const showMobileStickyBar = Boolean(asset);

    return (
        <div
            className={`w-full space-y-2.5 sm:space-y-3 ${showMobileStickyBar ? "pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-0" : ""}`}
        >
            {/* Fluent Dark Navy Hero */}
            <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-3.5 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                    aria-hidden
                />
                <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <span className="inline-flex items-center rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            Asset Service
                        </span>
                        <h1 className="mt-1.5 flex items-center gap-2 text-lg sm:text-xl font-semibold text-white">
                            <Icon className="h-5 w-5 text-[#38bdf8] shrink-0" aria-hidden />
                            {title}
                        </h1>
                        <p className="mt-0.5 text-xs sm:text-sm text-white/75 leading-relaxed">{description}</p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setScannerOpen(true)}
                        disabled={lookupBusy}
                        className="inline-flex w-fit items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 cursor-pointer shrink-0"
                    >
                        <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                        Scan barcode
                    </button>
                </div>
            </div>

            <section className="rounded-[8px] border border-gray-200/80 bg-white shadow-xs overflow-hidden">
                <div className="p-3 space-y-3 sm:p-4">
                    <form onSubmit={handleManualLookup} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <label htmlFor="manual-tag" className="text-xs font-semibold text-[#616161] sm:sr-only">
                            Tag or serial number
                        </label>
                        <input
                            id="manual-tag"
                            type="text"
                            inputMode="text"
                            autoComplete="off"
                            autoCapitalize="characters"
                            value={manualCode}
                            onChange={(e) => setManualCode(e.target.value)}
                            placeholder="Enter asset tag or serial code…"
                            className={`${inputField} sm:flex-1`}
                        />
                        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                            <button
                                type="button"
                                onClick={() => setScannerOpen(true)}
                                disabled={lookupBusy}
                                className={`${btnSecondary} sm:w-auto sm:hidden`}
                            >
                                <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                                Scan
                            </button>
                            <button
                                type="submit"
                                disabled={lookupBusy || !manualCode.trim()}
                                className={`${btnPrimary} sm:w-auto sm:px-5`}
                            >
                                <Search className="h-4 w-4 shrink-0" aria-hidden />
                                Look up
                            </button>
                        </div>
                    </form>

                    {lookupBusy ? (
                        <div
                            className="flex items-center justify-center gap-2 rounded-[6px] bg-[#F5F5F7] py-4 text-sm text-[#616161]"
                            role="status"
                            aria-live="polite"
                        >
                            <Loader2 className="h-5 w-5 animate-spin text-[#0078D4]" aria-hidden />
                            Looking up asset…
                        </div>
                    ) : null}

                    {lookupError ? (
                        <div
                            className="rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                            role="alert"
                        >
                            {scannedCode ? (
                                <p className="font-medium break-all">
                                    No match for <span className="font-mono">{scannedCode}</span>
                                </p>
                            ) : null}
                            <p className={scannedCode ? "mt-1 text-red-700/90" : ""}>{lookupError}</p>
                        </div>
                    ) : null}

                    {asset ? (
                        <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/60 p-3 space-y-3 sm:p-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-gray-200/70 pb-3.5">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                                        Asset found
                                    </p>
                                    <h2 className="text-base sm:text-lg font-semibold text-[#1a1a1a] mt-0.5 break-words">
                                        {asset.name}
                                    </h2>
                                    {scannedCode ? (
                                        <p className="text-xs text-[#616161] mt-1 font-mono break-all">
                                            Scanned: {scannedCode}
                                        </p>
                                    ) : null}
                                </div>
                                <StatusBadge status={asset.status} />
                            </div>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                                <div className="space-y-4 lg:col-span-5">
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                                        <DetailField label="Tag / Serial" value={asset.tagCode} />
                                        <DetailField label="Category" value={asset.category} />
                                        <DetailField label="Company" value={asset.companyName} />
                                        <DetailField label="Asset ID" value={String(asset.id)} />
                                        <DetailField label="Description" value={asset.description} />
                                    </div>

                                    {previousRecord ? (
                                        <div className="rounded-[8px] border border-gray-200/80 bg-white p-3.5 space-y-2.5">
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                Previous record
                                            </p>
                                            <p className="text-xs text-[#616161] leading-relaxed">
                                                For reference only — add a new issue below if needed.
                                            </p>
                                            <div className="space-y-2">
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
                                                    <DetailField
                                                        label="Recorded issue"
                                                        value={previousRecord.userKnownIssue}
                                                    />
                                                ) : null}
                                                {previousRecord.engineerRemarks ? (
                                                    <DetailField
                                                        label="Engineer remarks"
                                                        value={previousRecord.engineerRemarks}
                                                    />
                                                ) : null}
                                                {previousRecord.engineerRemarksDateTime ? (
                                                    <DetailField
                                                        label="Remarks saved on"
                                                        value={previousRecord.engineerRemarksDateTime}
                                                    />
                                                ) : null}
                                            </div>
                                        </div>
                                    ) : null}
                                </div>

                                <div className="rounded-[8px] border border-gray-200/80 bg-white p-4 space-y-3.5 lg:col-span-7">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0078D4]">
                                        New service entry
                                    </p>
                                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="new-ticket-number"
                                                className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161] mb-1.5"
                                            >
                                                Ticket number
                                            </label>
                                            <input
                                                id="new-ticket-number"
                                                name="ticketNumber"
                                                type="text"
                                                value={newWorkNotes.ticketNumber}
                                                onChange={handleNewWorkNotesChange}
                                                placeholder="Enter ticket number"
                                                className={inputField}
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="new-issue-reporting-date"
                                                className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161] mb-1.5"
                                            >
                                                Reporting date
                                            </label>
                                            <input
                                                id="new-issue-reporting-date"
                                                name="userIssueReportingDate"
                                                type="date"
                                                value={newWorkNotes.userIssueReportingDate}
                                                onChange={handleNewWorkNotesChange}
                                                className={inputField}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="new-issue"
                                            className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161] mb-1.5"
                                        >
                                            User Issue
                                        </label>
                                        <textarea
                                            id="new-issue"
                                            name="userKnownIssue"
                                            rows={3}
                                            value={newWorkNotes.userKnownIssue}
                                            onChange={handleNewWorkNotesChange}
                                            placeholder="Describe the new issue reported by the user…"
                                            className={textareaField}
                                        />
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="new-engineer-remarks"
                                            className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161] mb-1.5"
                                        >
                                            Engineer remarks
                                        </label>
                                        <textarea
                                            id="new-engineer-remarks"
                                            name="engineerRemarks"
                                            rows={3}
                                            value={newWorkNotes.engineerRemarks}
                                            onChange={handleNewWorkNotesChange}
                                            placeholder="Your observations, actions taken, parts used…"
                                            className={textareaField}
                                        />
                                    </div>

                                    {saveMessage ? (
                                        <p className="text-xs font-medium text-red-600" role="status">
                                            {saveMessage}
                                        </p>
                                    ) : null}

                                    <div className="hidden lg:flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                                        <button
                                            type="button"
                                            onClick={handleScanAgain}
                                            disabled={lookupBusy || saveBusy}
                                            className={`${btnSecondary} !w-auto`}
                                        >
                                            <ScanLine className="h-4 w-4 shrink-0" aria-hidden />
                                            Scan again
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleSaveWorkNotes()}
                                            disabled={saveBusy || lookupBusy}
                                            className={`${btnPrimary} !w-auto px-5`}
                                        >
                                            {saveBusy ? (
                                                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                                            ) : null}
                                            {saveBusy ? "Saving…" : "Save notes"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : !lookupBusy && !lookupError ? (
                        <p className="text-sm text-[#616161] text-center py-8 px-2 leading-relaxed">
                            Tap <span className="font-semibold text-[#1a1a1a]">Scan barcode</span> or enter a tag code
                            above to get started.
                        </p>
                    ) : null}
                </div>
            </section>

            {showMobileStickyBar ? (
                <div
                    className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-40 border-t border-gray-200/80 bg-white/95 backdrop-blur-md shadow-[0_-4px_24px_rgba(4,22,59,0.08)] lg:hidden"
                >
                    <div className="mx-auto max-w-lg px-4 py-2.5 space-y-1.5">
                        {saveMessage ? (
                            <p className="text-center text-xs font-medium text-red-600" role="status">
                                {saveMessage}
                            </p>
                        ) : null}
                        <div className="grid grid-cols-2 gap-2">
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
                                onClick={() => void handleSaveWorkNotes()}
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
                    title="Scan asset barcode"
                    hint="Point the camera at the asset tag or barcode."
                    onScan={handleScan}
                    onClose={() => setScannerOpen(false)}
                    disabled={lookupBusy}
                />
            ) : null}
        </div>
    );
}

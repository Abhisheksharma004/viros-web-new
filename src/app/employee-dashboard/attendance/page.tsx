"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Calendar,
    Camera,
    ChevronLeft,
    ChevronRight,
    Clock,
    FileText,
    LogIn,
    LogOut,
    MapPin,
    RefreshCw,
    TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AttendancePunchModal, { type PunchCapture } from "@/components/employee-dashboard/AttendancePunchModal";
import AttendanceRegularizationPanel from "@/components/employee-dashboard/AttendanceRegularizationPanel";
import PhotoLightbox from "@/components/employee-dashboard/PhotoLightbox";

type AttendanceStatus =
    | "present"
    | "absent"
    | "late"
    | "leave"
    | "leave-pending"
    | "holiday"
    | "weekend"
    | "half-day";

type LeaveRequestStatus = "pending" | "l1_approved" | "approved";

type PunchProof = {
    time?: string;
    photoUrl?: string;
    latitude?: number;
    longitude?: number;
    accuracy?: number;
    address?: string;
};

type DayRecord = {
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    hours?: string;
    note?: string;
    checkInProof?: PunchProof;
    checkOutProof?: PunchProof;
    leaveRequestStatus?: LeaveRequestStatus | "rejected" | "cancelled";
    workEntryCount?: number;
};

type TodayLeaveInfo = {
    blocking: boolean;
    status: LeaveRequestStatus;
    policyName: string;
    requestId: string;
    dayType: "full" | "first-half" | "second-half";
    message: string;
};

const STATUS_CONFIG: Record<
    AttendanceStatus,
    { label: string; dot: string; bg: string; text: string }
> = {
    present: { label: "Present", dot: "bg-emerald-500", bg: "bg-emerald-50", text: "text-emerald-700" },
    absent: { label: "Absent", dot: "bg-red-500", bg: "bg-red-50", text: "text-red-700" },
    late: { label: "Late", dot: "bg-amber-500", bg: "bg-amber-50", text: "text-amber-700" },
    leave: { label: "Leave", dot: "bg-blue-500", bg: "bg-blue-50", text: "text-blue-700" },
    "leave-pending": {
        label: "Leave (pending)",
        dot: "bg-indigo-400",
        bg: "bg-indigo-50",
        text: "text-indigo-700",
    },
    holiday: { label: "Holiday", dot: "bg-purple-500", bg: "bg-purple-50", text: "text-purple-700" },
    weekend: { label: "Weekend", dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600" },
    "half-day": { label: "Half day", dot: "bg-teal-500", bg: "bg-teal-50", text: "text-teal-700" },
};

function formatMonthLabel(year: number, month: number) {
    return new Date(year, month, 1).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
    });
}

function formatLogTableDate(date: string) {
    return new Date(date + "T12:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function formatLogTableDay(date: string) {
    return new Date(date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "long" });
}

function formatLogMobileDate(date: string) {
    const d = new Date(date + "T12:00:00");
    const weekday = d.toLocaleDateString("en-IN", { weekday: "short" });
    const day = d.getDate();
    const month = d.toLocaleDateString("en-IN", { month: "short" });
    const year = d.getFullYear();
    return `${weekday}, ${day} ${month}, ${year}`;
}

function AttendanceLogPhoto({
    proof,
    label,
    variant,
    size = "md",
    onPhotoClick,
}: {
    proof?: PunchProof;
    label: string;
    variant: "in" | "out";
    size?: "sm" | "md";
    onPhotoClick?: (src: string, alt: string) => void;
}) {
    if (!proof?.photoUrl) {
        return <span className="text-gray-400">—</span>;
    }

    const ringClass = variant === "in" ? "ring-[#0078D4]" : "ring-[#04163b]";
    const sizeClass = size === "sm" ? "h-11 w-11" : "h-10 w-10";

    return (
        <button
            type="button"
            onClick={() => onPhotoClick?.(proof.photoUrl!, `${label} selfie`)}
            className={`group block shrink-0 overflow-hidden rounded-full ring-2 ${ringClass} ring-offset-2 transition hover:ring-offset-1 focus:outline-none focus:ring-2 focus:ring-[#0078D4] focus:ring-offset-2 cursor-pointer ${sizeClass}`}
            aria-label={`View full ${label} photo`}
        >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={proof.photoUrl}
                alt={`${label} selfie`}
                className="h-full w-full cursor-zoom-in object-cover transition group-hover:scale-105"
                style={{ transform: "scaleX(-1)" }}
            />
        </button>
    );
}

function WorkEntryCountBadge({ count }: { count?: number }) {
    if (!count || count <= 0) {
        return <span className="text-gray-400">—</span>;
    }
    return (
        <Link
            href="/employee-dashboard/my-work"
            className="inline-flex items-center justify-center rounded-full bg-[#0078D4]/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#0078D4] ring-1 ring-[#0078D4]/20 transition hover:bg-[#0078D4]/15"
            title={`${count} work ${count === 1 ? "entry" : "entries"} logged`}
        >
            {count}
        </Link>
    );
}

function StatusBadge({ status, note }: { status: AttendanceStatus; note?: string }) {
    const c = STATUS_CONFIG[status] || STATUS_CONFIG.weekend;

    const isHolidayOrEvent =
        status === "holiday" ||
        (status === "weekend" && note && note !== "Off day");

    const label = isHolidayOrEvent && note ? (note.split(" | ")[0] || note) : c.label;
    const bg = isHolidayOrEvent ? "bg-purple-50" : c.bg;
    const text = isHolidayOrEvent ? "text-purple-700" : c.text;
    const dot = isHolidayOrEvent ? "bg-purple-500" : c.dot;

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${bg} ${text}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
            {label}
        </span>
    );
}

function AttendanceLogMobileRow({
    row,
    onPhotoClick,
}: {
    row: DayRecord;
    onPhotoClick?: (src: string, alt: string) => void;
}) {
    const hasCheckInPhoto = Boolean(row.checkInProof?.photoUrl);
    const hasCheckOutPhoto = Boolean(row.checkOutProof?.photoUrl);

    return (
        <article className="flex gap-3 px-4 py-4">
            <div className="flex shrink-0 flex-col items-center gap-2 pt-0.5">
                {hasCheckInPhoto ? (
                    <AttendanceLogPhoto
                        proof={row.checkInProof}
                        label="Check-in"
                        variant="in"
                        size="sm"
                        onPhotoClick={onPhotoClick}
                    />
                ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-gray-200 bg-gray-50">
                        <Camera className="h-4 w-4 text-gray-300" aria-hidden />
                    </div>
                )}
                {hasCheckOutPhoto && (
                    <AttendanceLogPhoto
                        proof={row.checkOutProof}
                        label="Check-out"
                        variant="out"
                        size="sm"
                        onPhotoClick={onPhotoClick}
                    />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold leading-snug text-gray-900">
                        {formatLogMobileDate(row.date)}
                    </p>
                    <StatusBadge status={row.status} note={row.note} />
                </div>

                {row.note && (
                    <p className="mt-1 text-[11px] font-medium leading-snug text-amber-700">{row.note}</p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {row.checkInProof?.time ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0078D4]/10 px-2.5 py-1 text-xs font-semibold text-[#0078D4]">
                            <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            {row.checkInProof.time}
                        </span>
                    ) : null}
                    {row.checkOutProof?.time ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#04163b]/10 px-2.5 py-1 text-xs font-semibold text-[#04163b]">
                            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            {row.checkOutProof.time}
                        </span>
                    ) : null}
                    {(row.workEntryCount ?? 0) > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#616161]">
                            <FileText className="h-3.5 w-3.5 shrink-0 text-[#0078D4]" aria-hidden />
                            <WorkEntryCountBadge count={row.workEntryCount} />
                            <span className="font-medium">work</span>
                        </span>
                    ) : null}
                </div>
            </div>
        </article>
    );
}

function PunchEvidenceCard({
    label,
    capture,
    onPhotoClick,
}: {
    label: string;
    capture: PunchCapture;
    onPhotoClick?: (src: string, alt: string) => void;
}) {
    const { location } = capture;
    return (
        <div className="rounded-[6px] bg-white/[0.08] border border-white/15 p-2.5 flex items-center gap-2.5">
            <button
                type="button"
                onClick={() => onPhotoClick?.(capture.photoDataUrl, `${label} selfie`)}
                className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-[6px] border border-white/20 transition hover:border-white/50 focus:outline-none focus:ring-2 focus:ring-[#38bdf8] cursor-pointer"
                aria-label={`View full ${label} photo`}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={capture.photoDataUrl}
                    alt={`${label} selfie`}
                    className="h-full w-full cursor-zoom-in object-cover transition group-hover:scale-105"
                    style={{ transform: "scaleX(-1)" }}
                />
            </button>
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">{label}</p>
                    <a
                        href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-semibold text-white/80 hover:text-[#38bdf8] underline shrink-0"
                    >
                        Map
                    </a>
                </div>
                <p className="text-xs font-semibold text-white mt-0.5">{capture.time}</p>
                <p className="text-[11px] text-white/70 truncate">
                    {location.address ??
                        `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`}
                </p>
            </div>
        </div>
    );
}

function formatLiveClock(date: Date) {
    return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
}

function formatTodayLabel(date: Date) {
    return date.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "short",
    });
}

function toIsoDate(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

type EmployeeShiftApi = {
    start_time: string;
    end_time: string;
    grace_minutes: number;
    working_days: number[];
    is_active: boolean;
};

function parsePunchTime12ToMinutes(time12: string): number | null {
    const match = time12.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return null;
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const period = match[3].toUpperCase();
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    return hours * 60 + minutes;
}

function getIstParts(date: Date) {
    const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((p) => p.type === type)?.value ?? "00";
    return {
        year: get("year"),
        month: get("month"),
        day: get("day"),
        hour: get("hour"),
        minute: get("minute"),
        second: get("second"),
    };
}

function punchToMinutes(capture: PunchCapture): number | null {
    if (capture.punchedAt) {
        const d = new Date(capture.punchedAt);
        if (!Number.isNaN(d.getTime())) {
            const p = getIstParts(d);
            return Number(p.hour) * 60 + Number(p.minute);
        }
    }
    return parsePunchTime12ToMinutes(capture.time);
}

export type LateCheckResult = {
    isLate: boolean;
    secondsLate: number;
    graceMinutes: number;
    shiftStartMinutes: number;
};

function formatDurationHms(totalSeconds: number) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function diffSecondsBetweenPunches(checkIn: PunchCapture, checkOut: PunchCapture): number | null {
    if (checkIn.punchedAt && checkOut.punchedAt) {
        const start = new Date(checkIn.punchedAt);
        const end = new Date(checkOut.punchedAt);
        if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
            return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
        }
    }

    const inMins = punchToMinutes(checkIn);
    const outMins = punchToMinutes(checkOut);
    if (inMins === null || outMins === null) return null;
    let diffMins = outMins - inMins;
    if (diffMins < 0) diffMins += 24 * 60;
    return diffMins * 60;
}

function formatTime12h(time24: string) {
    const [h, m] = time24.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return time24;
    const period = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 || 12;
    return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function formatShiftRange(shift: EmployeeShiftApi) {
    return `${formatTime12h(shift.start_time)} – ${formatTime12h(shift.end_time)}`;
}

type TodaySessionApi = {
    record: DayRecord | null;
    checkedIn: boolean;
    checkIn: PunchCapture | null;
    checkOut: PunchCapture | null;
    late: LateCheckResult;
};

function normalizeLeaveDisplayStatus(record: DayRecord): DayRecord {
    if (
        record.leaveRequestStatus === "pending" ||
        record.leaveRequestStatus === "l1_approved"
    ) {
        if (record.status === "leave") {
            return { ...record, status: "leave-pending" };
        }
    }
    return record;
}

function applyTodaySession(
    today: TodaySessionApi,
    setters: {
        setCheckedIn: (v: boolean) => void;
        setCheckInCapture: (v: PunchCapture | null) => void;
        setCheckOutCapture: (v: PunchCapture | null) => void;
        setTodayLate: (v: LateCheckResult | null) => void;
    },
) {
    setters.setCheckedIn(today.checkedIn);
    setters.setCheckInCapture(today.checkIn);
    setters.setCheckOutCapture(today.checkOut);
    setters.setTodayLate(today.late.isLate || today.checkedIn ? today.late : null);
}

export default function EmployeeAttendancePage() {
    const router = useRouter();
    const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
    const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
    const [checkedIn, setCheckedIn] = useState(false);
    const [checkInCapture, setCheckInCapture] = useState<PunchCapture | null>(null);
    const [checkOutCapture, setCheckOutCapture] = useState<PunchCapture | null>(null);
    const [punchModal, setPunchModal] = useState<"check-in" | "check-out" | null>(null);
    const [currentTime, setCurrentTime] = useState("");
    const [todayLabel, setTodayLabel] = useState("");
    const [todayIso, setTodayIso] = useState("");
    const [employeeShift, setEmployeeShift] = useState<EmployeeShiftApi | null>(null);
    const [shiftLoading, setShiftLoading] = useState(true);
    const [monthRecords, setMonthRecords] = useState<DayRecord[]>([]);
    const [attendanceLoading, setAttendanceLoading] = useState(true);
    const [attendanceError, setAttendanceError] = useState("");
    const [isPunching, setIsPunching] = useState(false);
    const [todayLate, setTodayLate] = useState<LateCheckResult | null>(null);
    const [photoLightbox, setPhotoLightbox] = useState<{ src: string; alt: string } | null>(null);
    const [todayLeave, setTodayLeave] = useState<TodayLeaveInfo | null>(null);
    const [todayHoliday, setTodayHoliday] = useState<{ title: string; description?: string; color_tag?: string } | null>(null);
    const [portalWarning, setPortalWarning] = useState<string | null>(null);
    const [portalBlockedMessage, setPortalBlockedMessage] = useState<string | null>(null);
    const [selectedCalendarIso, setSelectedCalendarIso] = useState<string | null>(null);
    const [activeView, setActiveView] = useState<"calendar" | "logs">("calendar");

    const handlePortalLogout = async () => {
        try {
            await fetch("/api/logout", { method: "POST" });
        } catch {
            // Continue to login even if logout request fails.
        }
        router.replace("/admin-login");
        router.refresh();
    };

    const openPhotoLightbox = (src: string, alt: string) => {
        setPhotoLightbox({ src, alt });
    };

    const workingDuration = useMemo(() => {
        if (!checkInCapture || !checkOutCapture) return "—";
        const seconds = diffSecondsBetweenPunches(checkInCapture, checkOutCapture);
        if (seconds === null) return "—";
        return formatDurationHms(seconds);
    }, [checkInCapture, checkOutCapture]);

    const lateDurationLabel = useMemo(() => {
        if (!todayLate?.isLate) return "";
        return formatDurationHms(todayLate.secondsLate);
    }, [todayLate]);

    const loadAttendance = useCallback(async (year: number, monthIndex: number) => {
        let portalBlocked = false;
        try {
            setAttendanceLoading(true);
            setAttendanceError("");
            setPortalBlockedMessage(null);
            const apiMonth = monthIndex + 1;
            const resp = await fetch(
                `/api/employee/attendance?year=${year}&month=${apiMonth}`,
                { cache: "no-store" },
            );
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                if (
                    resp.status === 403 &&
                    (data.portalAccess?.blocked === true || data.code === "ATTENDANCE_PORTAL_DISABLED")
                ) {
                    portalBlocked = true;
                    setPortalWarning(null);
                    setPortalBlockedMessage(
                        typeof data.message === "string"
                            ? data.message
                            : "Portal access disabled. Contact your administrator.",
                    );
                    setMonthRecords([]);
                    return;
                }
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load attendance");
            }

            const portalAccess = data.portalAccess as { warning?: string | null } | undefined;
            setPortalWarning(
                typeof portalAccess?.warning === "string" && portalAccess.warning.trim()
                    ? portalAccess.warning
                    : null,
            );

            const records: DayRecord[] = Array.isArray(data.records) ? data.records : [];
            setMonthRecords(records.map((r) => normalizeLeaveDisplayStatus(r as DayRecord)));
            setTodayLeave(
                data.todayLeave && typeof data.todayLeave === "object"
                    ? (data.todayLeave as TodayLeaveInfo)
                    : null,
            );
            setTodayHoliday(
                data.todayHoliday && typeof data.todayHoliday === "object"
                    ? (data.todayHoliday as { title: string; description?: string; color_tag?: string })
                    : null,
            );

            if (data.shift) {
                setEmployeeShift(data.shift as EmployeeShiftApi);
            }
            setShiftLoading(false);

            if (data.today) {
                applyTodaySession(data.today as TodaySessionApi, {
                    setCheckedIn,
                    setCheckInCapture,
                    setCheckOutCapture,
                    setTodayLate,
                });
            }
        } catch (error) {
            if (!portalBlocked) {
                console.error("Load attendance failed:", error);
                setAttendanceError(
                    error instanceof Error ? error.message : "Failed to load attendance",
                );
                setMonthRecords([]);
            }
        } finally {
            setAttendanceLoading(false);
        }
    }, []);

    const handlePunchConfirm = async (capture: PunchCapture) => {
        const mode = punchModal;
        if (!mode) return;

        try {
            setIsPunching(true);
            const resp = await fetch("/api/employee/attendance/punch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type: mode,
                    time: capture.time,
                    punchedAt: capture.punchedAt,
                    photoDataUrl: capture.photoDataUrl,
                    location: capture.location,
                }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to save punch");
            }

            if (data.today) {
                applyTodaySession(data.today as TodaySessionApi, {
                    setCheckedIn,
                    setCheckInCapture,
                    setCheckOutCapture,
                    setTodayLate,
                });
            }

            setPunchModal(null);
            await loadAttendance(viewYear, viewMonth);
        } catch (error) {
            console.error("Punch failed:", error);
            alert(error instanceof Error ? error.message : "Failed to save punch");
        } finally {
            setIsPunching(false);
        }
    };

    useEffect(() => {
        const tick = () => {
            const now = new Date();
            setCurrentTime(formatLiveClock(now));
            setTodayLabel(formatTodayLabel(now));
            setTodayIso(toIsoDate(now));
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadAttendance(viewYear, viewMonth);
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadAttendance, viewYear, viewMonth]);

    const shiftTimingText = useMemo(() => {
        if (shiftLoading) return "Loading…";
        if (!employeeShift) return "Not assigned";
        const range = formatShiftRange(employeeShift);
        const grace =
            employeeShift.is_active && employeeShift.grace_minutes > 0
                ? ` · ${employeeShift.grace_minutes}m grace`
                : "";
        return employeeShift.is_active ? `${range}${grace}` : `${range} (inactive)`;
    }, [employeeShift, shiftLoading]);

    const stats = useMemo(() => {
        const working = monthRecords.filter(
            (r) => !["weekend", "holiday", "leave-pending"].includes(r.status),
        );
        return {
            present: working.filter((r) => r.status === "present" || r.status === "late").length,
            absent: working.filter((r) => r.status === "absent").length,
            late: working.filter((r) => r.status === "late").length,
            leave: working.filter((r) => r.status === "leave" || r.status === "half-day").length,
            leavePending: monthRecords.filter((r) => r.status === "leave-pending").length,
            total: working.length,
        };
    }, [monthRecords]);

    const tableRows = useMemo(
        () =>
            [...monthRecords]
                .filter(
                    (r) =>
                        r.status !== "weekend" &&
                        r.status !== "holiday" &&
                        (r.checkIn ||
                            r.checkOut ||
                            r.status === "absent" ||
                            r.status === "present" ||
                            r.status === "late" ||
                            r.status === "leave" ||
                            r.status === "half-day" ||
                            r.status === "leave-pending"),
                )
                .reverse(),
        [monthRecords],
    );

    const shiftMonth = (delta: number) => {
        const d = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
    };

    const calendarCells = useMemo(() => {
        const first = new Date(viewYear, viewMonth, 1);
        const startPad = (first.getDay() + 6) % 7;
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const cells: ({ pad: true } | { pad: false; day: number; record?: DayRecord })[] = [];

        for (let i = 0; i < startPad; i++) cells.push({ pad: true });
        for (let d = 1; d <= daysInMonth; d++) {
            const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            cells.push({ pad: false, day: d, record: monthRecords.find((r) => r.date === iso) });
        }
        return cells;
    }, [viewYear, viewMonth, monthRecords]);

    if (portalBlockedMessage) {
        return (
            <div className="mx-auto flex w-full max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
                <div className="w-full rounded-[8px] border border-amber-200 bg-amber-50 px-6 py-8 shadow-xs">
                    <p className="text-lg font-semibold text-amber-950">Portal access disabled</p>
                    <p className="mt-3 text-sm leading-relaxed text-amber-900">{portalBlockedMessage}</p>
                    <p className="mt-3 text-xs text-amber-800/90">
                        Contact your administrator to re-enable Employee Access, then sign in again.
                    </p>
                    <button
                        type="button"
                        onClick={() => void handlePortalLogout()}
                        className="mt-6 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-6 py-2.5 text-sm font-medium text-white shadow-xs transition-colors"
                    >
                        Back to sign in
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full space-y-2.5 sm:space-y-3 [-webkit-tap-highlight-color:transparent]">
            <PhotoLightbox
                open={photoLightbox !== null}
                src={photoLightbox?.src ?? null}
                alt={photoLightbox?.alt}
                onClose={() => setPhotoLightbox(null)}
            />
            <AttendancePunchModal
                mode={punchModal === "check-out" ? "check-out" : "check-in"}
                open={punchModal !== null}
                onClose={() => !isPunching && setPunchModal(null)}
                onConfirm={(capture) => void handlePunchConfirm(capture)}
                submitting={isPunching}
            />
            {attendanceError && (
                <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {attendanceError}
                </div>
            )}
            {portalWarning && !attendanceError && (
                <div className="rounded-[8px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <p className="font-semibold">Attendance notice</p>
                    <p className="mt-1">{portalWarning}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                        <Link
                            href="/employee-dashboard/granted/corporate-calendar"
                            className="inline-flex items-center gap-1 font-semibold text-[#0078D4] hover:underline"
                        >
                            <Calendar className="h-3.5 w-3.5" aria-hidden />
                            Check Corporate Calendar
                        </Link>
                        <span className="text-amber-300">•</span>
                        <Link
                            href="/employee-dashboard/leave"
                            className="inline-flex items-center gap-1 font-semibold text-[#0078D4] hover:underline"
                        >
                            <FileText className="h-3.5 w-3.5" aria-hidden />
                            Apply for leave
                        </Link>
                    </div>
                </div>
            )}
            {todayHoliday && !todayLeave && (
                <div className="rounded-[8px] border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-start sm:items-center gap-2.5">
                        <span className="text-xl shrink-0">🎉</span>
                        <div>
                            <p className="font-semibold text-purple-950">
                                Corporate Holiday: {todayHoliday.title}
                            </p>
                            <p className="text-xs text-purple-700 mt-0.5">
                                {todayHoliday.description || "Official paid corporate holiday. Attendance check-in is not mandatory today."}
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/employee-dashboard/granted/corporate-calendar"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-purple-900 hover:text-purple-700 underline shrink-0"
                    >
                        <Calendar className="h-3.5 w-3.5" aria-hidden />
                        View Corporate Calendar
                    </Link>
                </div>
            )}
            {todayLeave && (
                <div
                    className={`rounded-[8px] border px-4 py-3 text-sm ${
                        todayLeave.blocking
                            ? "border-[#0078D4]/30 bg-[#0078D4]/[0.06] text-[#04163b]"
                            : "border-indigo-200 bg-indigo-50 text-indigo-900"
                    }`}
                >
                    <p className="font-semibold">{todayLeave.message}</p>
                    <Link
                        href="/employee-dashboard/leave"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0078D4] hover:underline"
                    >
                        <FileText className="h-3.5 w-3.5" aria-hidden />
                        View leave requests
                    </Link>
                </div>
            )}
            {/* Punch card + stats */}
            <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3 lg:gap-3">
                <div className="relative lg:col-span-2 rounded-[10px] overflow-hidden border border-white/10 bg-[#04163b] shadow-sm text-white">
                    <div
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                        aria-hidden
                    />
                    <div className="relative z-10 p-3.5 sm:p-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                                <p className="text-[#38bdf8] text-[11px] font-semibold uppercase tracking-wider">
                                    Today · {todayLabel || "—"}
                                </p>
                                <p
                                    className="text-[2rem] leading-tight sm:text-4xl font-bold mt-1 tabular-nums min-h-[2.25rem] sm:min-h-[3rem] tracking-tight"
                                    suppressHydrationWarning
                                >
                                    {currentTime || "--:--:--"}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 mt-3">
                                    {checkInCapture?.location ? (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium max-w-full">
                                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" aria-hidden />
                                            <span className="truncate">
                                                {checkInCapture.location.address ??
                                                    `${checkInCapture.location.latitude.toFixed(4)}, ${checkInCapture.location.longitude.toFixed(4)}`}
                                            </span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium">
                                            <MapPin className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden />
                                            GPS + photo on punch
                                        </span>
                                    )}
                                    {checkedIn ? (
                                        todayLate?.isLate ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/25 border border-amber-400/50 px-3 py-1 text-xs font-semibold text-amber-100">
                                                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                                Late · {lateDurationLabel} · in at {checkInCapture?.time ?? "—"}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-200">
                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                                On time · {checkInCapture?.time ?? "—"}
                                            </span>
                                        )
                                    ) : checkOutCapture ? (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0078D4]/30 border border-[#38bdf8]/40 px-3 py-1 text-xs font-semibold text-[#e0f2fe]">
                                            {todayLate?.isLate ? "Late day · " : ""}
                                            Checked out at {checkOutCapture.time}
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 px-3 py-1 text-xs font-semibold text-amber-100">
                                            Not checked in yet
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="w-full sm:w-auto sm:shrink-0">
                                <p className="mb-2 text-xs text-white/65 sm:text-right" suppressHydrationWarning>
                                    Shift: {shiftTimingText}
                                </p>
                                {!checkedIn && !checkOutCapture ? (
                                    todayLeave?.blocking ? (
                                        <p className="rounded-[6px] border border-white/20 bg-white/10 px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-white/90 sm:text-left">
                                            Check-in disabled — approved leave today
                                        </p>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setPunchModal("check-in")}
                                            disabled={isPunching || attendanceLoading}
                                            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 text-sm font-semibold text-white shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-h-0 sm:py-2.5 cursor-pointer transition-colors"
                                        >
                                            <LogIn className="h-4 w-4" aria-hidden />
                                            Check in
                                        </button>
                                    )
                                ) : checkedIn ? (
                                    <button
                                        type="button"
                                        onClick={() => setPunchModal("check-out")}
                                        disabled={isPunching}
                                        className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-[6px] border border-white/25 bg-white/15 px-5 text-sm font-semibold text-white active:scale-[0.98] hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-h-0 sm:py-2.5 cursor-pointer transition-colors"
                                    >
                                        <LogOut className="h-4 w-4" aria-hidden />
                                        Check out
                                    </button>
                                ) : null}
                            </div>
                        </div>
                        {(checkInCapture || checkOutCapture) && (
                            <>
                                <div className="mt-4 grid grid-cols-3 gap-2 rounded-[8px] border border-white/15 bg-white/[0.08] p-3 sm:mt-5 sm:gap-3">
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Check in</p>
                                        <p className="text-sm font-bold mt-0.5 tabular-nums">{checkInCapture?.time ?? "—"}</p>
                                        {todayLate?.isLate && (
                                            <p className="mt-0.5 text-[10px] font-semibold text-amber-200">
                                                Late (+{lateDurationLabel})
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Check out</p>
                                        <p className="text-sm font-bold mt-0.5 tabular-nums">
                                            {checkOutCapture?.time ?? "—"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Working</p>
                                        <p className="text-sm font-bold mt-0.5 tabular-nums">{workingDuration}</p>
                                    </div>
                                </div>
                                <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {checkInCapture && (
                                        <PunchEvidenceCard
                                            label="Check-in proof"
                                            capture={checkInCapture}
                                            onPhotoClick={openPhotoLightbox}
                                        />
                                    )}
                                    {checkOutCapture && (
                                        <PunchEvidenceCard
                                            label="Check-out proof"
                                            capture={checkOutCapture}
                                            onPhotoClick={openPhotoLightbox}
                                        />
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <div className="rounded-[8px] border border-gray-200/80 bg-white p-3.5 shadow-xs flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                <TrendingUp className="h-3.5 w-3.5" aria-hidden />
                            </span>
                            <div>
                                <h3 className="text-sm font-semibold text-[#1a1a1a] leading-tight">
                                    {formatMonthLabel(viewYear, viewMonth)}
                                </h3>
                                <p className="text-[11px] text-[#616161]">
                                    {stats.present}/{stats.total} working days present
                                </p>
                            </div>
                        </div>
                        <span className="rounded-full bg-[#0078D4]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0078D4]">
                            {stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0}%
                        </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#F5F5F7]">
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0078D4] to-emerald-500 transition-all duration-500"
                            style={{
                                width: `${stats.total > 0 ? (stats.present / stats.total) * 100 : 0}%`,
                            }}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { label: "Present", value: stats.present, color: "text-emerald-700", dot: "bg-emerald-500" },
                            { label: "Absent", value: stats.absent, color: "text-red-600", dot: "bg-red-500" },
                            { label: "Late", value: stats.late, color: "text-amber-700", dot: "bg-amber-500" },
                            { label: "Leave", value: stats.leave, color: "text-[#0078D4]", dot: "bg-[#0078D4]" },
                        ].map((s) => (
                            <div
                                key={s.label}
                                className="flex items-center justify-between gap-2 rounded-[6px] border border-gray-100 bg-[#F5F5F7]/70 px-3 py-2"
                            >
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className={`h-2 w-2 shrink-0 rounded-full ${s.dot}`} />
                                    <span className="truncate text-[11px] font-medium text-[#616161]">{s.label}</span>
                                </div>
                                <span className={`text-base font-bold tabular-nums ${s.color}`}>{s.value}</span>
                            </div>
                        ))}
                    </div>

                    {stats.leavePending > 0 ? (
                        <p className="text-[11px] text-[#616161]">
                            <strong className="text-[#1a1a1a]">{stats.leavePending}</strong> day
                            {stats.leavePending === 1 ? "" : "s"} pending leave approval.
                        </p>
                    ) : null}
                </div>
            </div>

            {/* Unified Monthly Attendance (Calendar + Logs Switcher) */}
            <div className="rounded-[8px] border border-gray-200/80 bg-white shadow-xs overflow-hidden">
                <div className="px-3 py-2.5 sm:px-4 sm:py-3 border-b border-gray-100 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="inline-flex rounded-[6px] bg-[#F5F5F7] p-1 border border-gray-200/70">
                            <button
                                type="button"
                                onClick={() => setActiveView("calendar")}
                                className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                    activeView === "calendar"
                                        ? "bg-white text-[#04163b] shadow-2xs"
                                        : "text-[#616161] hover:text-[#1a1a1a]"
                                }`}
                            >
                                <Calendar className="h-3.5 w-3.5 text-[#0078D4]" aria-hidden />
                                Calendar
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveView("logs")}
                                className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                    activeView === "logs"
                                        ? "bg-white text-[#04163b] shadow-2xs"
                                        : "text-[#616161] hover:text-[#1a1a1a]"
                                }`}
                            >
                                <FileText className="h-3.5 w-3.5 text-[#0078D4]" aria-hidden />
                                Logs ({tableRows.length})
                            </button>
                        </div>

                        <Link
                            href="/employee-dashboard/granted/corporate-calendar"
                            className="inline-flex items-center gap-1 rounded-[6px] border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-[11px] font-medium text-purple-800 hover:bg-purple-100 transition"
                            title="View Corporate Calendar & Holidays"
                        >
                            <Calendar className="h-3.5 w-3.5 text-purple-600" aria-hidden />
                            <span>Events</span>
                        </Link>
                    </div>

                    <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
                        <button
                            type="button"
                            onClick={() => shiftMonth(-1)}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-gray-200 text-[#262626] hover:bg-[#F5F5F7] transition cursor-pointer"
                            aria-label="Previous month"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="flex-1 text-center text-sm font-semibold text-[#1a1a1a] sm:min-w-[140px] sm:flex-none">
                            {formatMonthLabel(viewYear, viewMonth)}
                        </span>
                        <button
                            type="button"
                            onClick={() => shiftMonth(1)}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-gray-200 text-[#262626] hover:bg-[#F5F5F7] transition cursor-pointer"
                            aria-label="Next month"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                const now = new Date();
                                setViewYear(now.getFullYear());
                                setViewMonth(now.getMonth());
                            }}
                            className="ml-1 rounded-[6px] border border-gray-200 bg-[#F5F5F7] px-2.5 py-1.5 text-xs font-medium text-[#262626] hover:bg-gray-200/70 transition cursor-pointer"
                        >
                            Today
                        </button>
                        <button
                            type="button"
                            onClick={() => void loadAttendance(viewYear, viewMonth)}
                            disabled={attendanceLoading}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-gray-200 text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-50 transition cursor-pointer"
                            aria-label="Refresh attendance"
                            title="Refresh"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${attendanceLoading ? "animate-spin text-[#0078D4]" : ""}`} />
                        </button>
                    </div>
                </div>

                {activeView === "calendar" ? (
                    <div className="p-2.5 sm:p-3">
                    {/* Day Headers (Mon-Sun) */}
                    <div className="grid grid-cols-7 border-b border-gray-200 bg-[#F5F5F7] rounded-t-[6px] text-center text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-[#616161]">
                        <div className="py-2">Mon</div>
                        <div className="py-2">Tue</div>
                        <div className="py-2">Wed</div>
                        <div className="py-2">Thu</div>
                        <div className="py-2">Fri</div>
                        <div className="py-2 text-rose-600">Sat</div>
                        <div className="py-2 text-rose-600">Sun</div>
                    </div>

                    {/* Day Cells Grid */}
                    <div className="grid grid-cols-7 divide-x divide-y divide-gray-100 border-x border-b border-gray-200 rounded-b-[6px] bg-white overflow-hidden">
                        {calendarCells.map((cell, i) => {
                            if (cell.pad) {
                                return (
                                    <div
                                        key={`pad-${i}`}
                                        className="min-h-[54px] sm:min-h-[96px] bg-[#F5F5F7]/50 p-1 sm:p-2 text-gray-300"
                                    />
                                );
                            }

                            const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(cell.day).padStart(2, "0")}`;
                            const isToday = todayIso !== "" && iso === todayIso;
                            const isSelected = selectedCalendarIso === iso;
                            const record = cell.record;
                            const noteText = record?.note;
                            const isHolidayOrEvent =
                                record?.status === "holiday" ||
                                (record?.status === "weekend" && noteText && noteText !== "Off day");

                            return (
                                <div
                                    key={iso}
                                    onClick={() => setSelectedCalendarIso(iso)}
                                    className={`group relative flex min-h-[54px] sm:min-h-[96px] cursor-pointer flex-col justify-between p-1 sm:p-2 transition ${
                                        isSelected
                                            ? "bg-[#0078D4]/[0.08] ring-2 ring-inset ring-[#0078D4]"
                                            : isToday
                                              ? "bg-[#0078D4]/[0.04] ring-1 ring-inset ring-[#0078D4]/40"
                                              : "bg-white hover:bg-[#F5F5F7]/70"
                                    }`}
                                >
                                    {/* Cell Header: Date Number */}
                                    <div className="flex items-center justify-between">
                                        <span
                                            className={`inline-flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center text-[11px] sm:text-xs font-semibold ${
                                                isToday
                                                    ? "rounded-full bg-[#0078D4] text-white shadow-xs"
                                                    : isSelected
                                                      ? "rounded-full bg-[#04163b] text-white"
                                                      : "text-[#1a1a1a]"
                                            }`}
                                        >
                                            {cell.day}
                                        </span>
                                    </div>

                                    {/* Content Badges inside cell */}
                                    <div className="mt-0.5 sm:mt-1 flex flex-col gap-0.5 sm:gap-1">
                                        {record ? (
                                            isHolidayOrEvent && noteText ? (
                                                <>
                                                    <div
                                                        title={noteText}
                                                        className="hidden sm:block truncate rounded-[6px] bg-purple-50 px-1.5 py-0.5 text-[11px] font-semibold text-purple-800 border border-purple-200/80"
                                                    >
                                                        🎉 {noteText.split(" | ")[0]}
                                                    </div>
                                                    <div
                                                        title={noteText}
                                                        className="block sm:hidden text-center truncate rounded bg-purple-100 px-1 py-0.5 text-[10px] font-bold text-purple-900 leading-tight"
                                                    >
                                                        H
                                                    </div>
                                                </>
                                            ) : record.status === "present" ? (
                                                <>
                                                    <div className="hidden sm:block truncate rounded-[6px] bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                                                        ✓ Present {record.checkIn ? record.checkIn.slice(0, 5) : ""}
                                                    </div>
                                                    <div className="block sm:hidden text-center truncate rounded bg-emerald-100 px-1 py-0.5 text-[10px] font-bold text-emerald-900 leading-tight">
                                                        P
                                                    </div>
                                                </>
                                            ) : record.status === "late" ? (
                                                <>
                                                    <div className="hidden sm:block truncate rounded-[6px] bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                                                        ⏰ Late
                                                    </div>
                                                    <div className="block sm:hidden text-center truncate rounded bg-amber-100 px-1 py-0.5 text-[10px] font-bold text-amber-900 leading-tight">
                                                        L
                                                    </div>
                                                </>
                                            ) : record.status === "leave" ? (
                                                <>
                                                    <div className="hidden sm:block truncate rounded-[6px] bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200">
                                                        ✈ Leave
                                                    </div>
                                                    <div className="block sm:hidden text-center truncate rounded bg-blue-100 px-1 py-0.5 text-[10px] font-bold text-blue-900 leading-tight">
                                                        LV
                                                    </div>
                                                </>
                                            ) : record.status === "half-day" ? (
                                                <>
                                                    <div className="hidden sm:block truncate rounded-[6px] bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 border border-teal-200">
                                                        ½ Half day
                                                    </div>
                                                    <div className="block sm:hidden text-center truncate rounded bg-teal-100 px-1 py-0.5 text-[10px] font-bold text-teal-900 leading-tight">
                                                        HD
                                                    </div>
                                                </>
                                            ) : record.status === "absent" ? (
                                                <>
                                                    <div className="hidden sm:block truncate rounded-[6px] bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200">
                                                        ✕ Absent
                                                    </div>
                                                    <div className="block sm:hidden text-center truncate rounded bg-rose-100 px-1 py-0.5 text-[10px] font-bold text-rose-900 leading-tight">
                                                        A
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="hidden sm:block truncate rounded-[6px] bg-[#F5F5F7] px-1.5 py-0.5 text-[10px] font-medium text-[#616161]">
                                                        Off day
                                                    </div>
                                                    <div className="block sm:hidden text-center truncate rounded bg-[#F5F5F7] px-1 py-0.5 text-[10px] font-semibold text-[#616161] leading-tight">
                                                        WO
                                                    </div>
                                                </>
                                            )
                                        ) : null}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Interactive Selected Day Details Panel */}
                    {selectedCalendarIso && (
                        (() => {
                            const selectedRec = monthRecords.find((r) => r.date === selectedCalendarIso);
                            if (!selectedRec) return null;
                            const d = new Date(selectedCalendarIso + "T12:00:00");
                            const dateLabel = d.toLocaleDateString("en-IN", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            });

                            return (
                                <div className="mt-3.5 rounded-[8px] border border-[#0078D4]/25 bg-[#0078D4]/[0.05] p-3.5 sm:p-4 text-xs transition-all">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0078D4]/15 pb-2.5">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4 text-[#0078D4]" />
                                            <p className="font-semibold text-[#04163b] text-xs sm:text-sm">
                                                {dateLabel}
                                            </p>
                                        </div>
                                        <StatusBadge status={selectedRec.status} note={selectedRec.note} />
                                    </div>
                                    <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4 text-[#262626]">
                                        <div>
                                            <span className="text-[10px] uppercase font-semibold text-[#616161]">Check In</span>
                                            <p className="font-semibold text-[#1a1a1a] mt-0.5">{selectedRec.checkIn || "—"}</p>
                                        </div>
                                        <div>
                                            <span className="text-[10px] uppercase font-semibold text-[#616161]">Check Out</span>
                                            <p className="font-semibold text-[#1a1a1a] mt-0.5">{selectedRec.checkOut || "—"}</p>
                                        </div>
                                        <div>
                                            <span className="text-[10px] uppercase font-semibold text-[#616161]">Working Hours</span>
                                            <p className="font-semibold text-[#1a1a1a] mt-0.5">{selectedRec.hours || "—"}</p>
                                        </div>
                                        <div>
                                            <span className="text-[10px] uppercase font-semibold text-[#616161]">Work Entries</span>
                                            <p className="font-semibold text-[#0078D4] mt-0.5">{selectedRec.workEntryCount ?? 0} entries</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()
                    )}

                    {/* Bottom Legend */}
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs text-[#616161]">
                        <div className="flex flex-wrap items-center gap-3 text-[11px] sm:text-xs">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                Present
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                                Late
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                                Absent
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                                Leave
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />
                                Corporate Event / Holiday
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="h-2.5 w-2.5 rounded-full bg-gray-400" />
                                Week Off
                            </span>
                        </div>
                    </div>
                </div>
                ) : (
                    <>
                        {/* Mobile: card list */}
                        <div className="divide-y divide-gray-100 md:hidden">
                            {tableRows.length === 0 ? (
                                <p className="px-4 py-12 text-center text-sm text-[#616161]">
                                    No attendance records for this month.
                                </p>
                            ) : (
                                tableRows.map((row) => (
                                    <AttendanceLogMobileRow
                                        key={row.date}
                                        row={row}
                                        onPhotoClick={openPhotoLightbox}
                                    />
                                ))
                            )}
                        </div>

                        {/* Desktop: table */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-gray-200 bg-[#F5F5F7]">
                                        <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:px-5">
                                            #
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Date
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Day
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Status
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Work entries
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Check in
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Check in photo
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                            Check out
                                        </th>
                                        <th className="whitespace-nowrap px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#616161] sm:pr-5">
                                            Check out photo
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {tableRows.length === 0 ? (
                                        <tr>
                                            <td colSpan={9} className="px-6 py-14 text-center text-sm text-[#616161]">
                                                No attendance records for this month.
                                            </td>
                                        </tr>
                                    ) : (
                                        tableRows.map((row, index) => (
                                            <tr
                                                key={row.date}
                                                className="transition-colors hover:bg-[#0078D4]/[0.04]"
                                            >
                                                <td className="whitespace-nowrap px-4 py-3.5 text-[#616161] sm:px-5">
                                                    {index + 1}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 font-medium text-[#1a1a1a]">
                                                    {formatLogTableDate(row.date)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-[#262626]">
                                                    {formatLogTableDay(row.date)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5">
                                                    <StatusBadge status={row.status} note={row.note} />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-center">
                                                    <WorkEntryCountBadge count={row.workEntryCount} />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 font-semibold tabular-nums text-[#0078D4]">
                                                    {row.checkInProof?.time ?? (
                                                        <span className="font-normal text-gray-400">—</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-center">
                                                    <AttendanceLogPhoto
                                                        proof={row.checkInProof}
                                                        label="Check-in"
                                                        variant="in"
                                                        onPhotoClick={openPhotoLightbox}
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 font-semibold tabular-nums text-[#04163b]">
                                                    {row.checkOutProof?.time ?? (
                                                        <span className="font-normal text-gray-400">—</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-center sm:pr-5">
                                                    <AttendanceLogPhoto
                                                        proof={row.checkOutProof}
                                                        label="Check-out"
                                                        variant="out"
                                                        onPhotoClick={openPhotoLightbox}
                                                    />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <p className="border-t border-gray-100 bg-[#F5F5F7]/70 px-4 py-3 text-xs text-[#616161] sm:px-5">
                            {tableRows.length} record{tableRows.length === 1 ? "" : "s"} for this month
                        </p>
                    </>
                )}
            </div>

            {todayIso ? (
                <AttendanceRegularizationPanel
                    todayIso={todayIso}
                    onApprovedRefresh={() => void loadAttendance(viewYear, viewMonth)}
                />
            ) : null}

        </div>
    );
}

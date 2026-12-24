import type { ReactNode } from "react";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { ensureAdminAmcWorkRecordsTable } from "@/lib/adminAmcWorkRecords";
import { ensureAdminWithoutAmcWorkRecordsTable } from "@/lib/adminWithoutAmcWorkRecords";
import { ensureEmployeeWorkEntriesTable } from "@/lib/employeeWorkEntries";
import {
    ensureEmployeeAttendanceTable,
    getAttendanceByDate,
    getAttendanceForMonth,
    getEmployeeShiftForLate,
    mapRowToTodaySession,
    type AttendanceDayRecord,
    type AttendanceStatus,
} from "@/lib/employeeAttendance";
import { listTasksForEmployee } from "@/lib/adminTasks";
import { type TaskPriority, type TaskRow } from "@/lib/adminTaskUiShared";
import {
    fetchLeaveRequestsOverlappingMonth,
    getTodayLeaveInfo,
    mergeLeaveRequestsIntoAttendanceRecords,
} from "@/lib/attendanceLeaveSync";
import {
    fetchCorporateEventsForMonth,
    getCorporateHolidayForDate,
    mergeCorporateEventsIntoAttendanceRecords,
    type CorporateEventForAttendance,
} from "@/lib/attendanceCorporateCalendarSync";
import { mergeMonthRecordsWithShift } from "@/lib/attendanceSchedule";
import { todayDateOnly } from "@/lib/dateOnly";
import {
    ensureEmployeeLeaveDataReady,
    fetchActivePolicies,
    fetchEmployeeRequests,
    fetchOrgSettings,
    fetchUsedDaysByPolicy,
    leaveRequestStatusLabel,
} from "@/lib/employeeLeave";
import {
    getEmployeeExpenseSummary,
    getEmployeeExpenseSummaryByStatus,
    listEmployeeExpenses,
} from "@/lib/employeeExpenses";
import {
    formatCurrency,
    formatCurrencyWhole,
    formatExpenseDateTime,
} from "@/lib/employeeExpenseUi";
import type { EmployeeSession } from "@/lib/employeeSession";
import { buildBirthdayWishCards } from "@/lib/employeeBirthdayCards";
import { fetchEmployeeBirthdayAlerts } from "@/lib/employeeBirthdays";
import { getUpcomingCorporateEventsAlerts, type CorporateEventApi } from "@/lib/corporateCalendar";

export type DashboardActivityType = "success" | "info" | "warning";

export type DashboardHeroSlideVariant = "default" | "birthday-today" | "birthday-soon" | "corporate-event";

export type DashboardHeroSlide = {
    id: string;
    variant?: DashboardHeroSlideVariant;
    eyebrow: string;
    title: string;
    subtitle: string;
    badge?: { text: string; variant: "emerald" | "amber" | "cyan" | "rose" };
    metrics: { label: string; value: string }[];
    href?: string;
    /** Initials shown on birthday slide avatar */
    birthdayInitials?: string;
    /** Optional photo URL shown on birthday slide avatar */
    birthdayPhotoUrl?: string;
    /** Short line below subtitle on birthday slides */
    birthdayHint?: string;
    /** Corporate Event object for corporate event slides */
    corporateEvent?: CorporateEventApi;
    /** Optional custom slide body (e.g. Admin overview banner with actions) */
    customContent?: ReactNode;
};

export type DashboardTaskItem = {
    recordId: number;
    title: string;
    due: string;
    priority: string;
    priorityKey: TaskPriority;
    done: boolean;
    href: string;
};

export type DashboardUpdateItem = {
    id: string;
    title: string;
    date: string;
    tag: string;
    tagStyle: "leave" | "expense" | "task";
    href: string;
};

export type DashboardActivityItem = {
    id: string;
    action: string;
    time: string;
    type: DashboardActivityType;
    href?: string;
};

export type DashboardAttendanceBar = {
    label: string;
    value: number;
    total: number;
    color: string;
};

export type EmployeePersonalAnalytics = {
    attendance: {
        presentDays: number;
        lateDays: number;
        leaveDays: number;
        absentDays: number;
        avgWorkingHours: number;
        attendanceRate: number;
        trend7Days: Array<{ dateKey: string; label: string; onTime: number; late: number }>;
    };
    workAndAmc: {
        amcTotal: number;
        wamcTotal: number;
        myWorkTotal: number;
        myWorkCompleted: number;
        monthlyTrend: Array<{ monthKey: string; label: string; amcCount: number; wamcCount: number; workCount: number }>;
    };
    tasks: {
        total: number;
        completed: number;
        inProgress: number;
        pending: number;
        overdue: number;
        highPriority: number;
    };
    expenses: {
        claimedTotal: number;
        approvedTotal: number;
        pendingTotal: number;
        rejectedTotal: number;
        approvedCount: number;
        pendingCount: number;
        rejectedCount: number;
        monthlyTrend: Array<{ monthKey: string; label: string; claimed: number; approved: number }>;
        topCategories: Array<{ category: string; amount: number }>;
    };
    leave: {
        totalAllocated: number;
        totalUsed: number;
        totalRemaining: number;
        approvedRequests: number;
        pendingRequests: number;
        rejectedRequests: number;
        byPolicy: Array<{ code: string; name: string; used: number; allocated: number }>;
    };
};

export type EmployeeDashboardPayload = {
    appliedDateRange: { from: string | null; to: string | null };
    employeeName: string;
    monthLabel: string;
    todayCheckedIn: boolean;
    punchSubtitle: string;
    stats: {
        daysPresent: number;
        leaveBalance: number;
        pendingTasks: number;
        expenseTotal: string;
        expenseSubtextApproved: string;
        expenseSubtextReject: string;
        expenseSubtextAll: string;
        expenseApprovedCount: number;
        expenseRejectedCount: number;
    };
    attendanceBars: DashboardAttendanceBar[];
    attendanceRate: number;
    tasks: DashboardTaskItem[];
    updates: DashboardUpdateItem[];
    recentActivity: DashboardActivityItem[];
    heroSlides: DashboardHeroSlide[];
    corporateEvents: CorporateEventApi[];
    analytics: EmployeePersonalAnalytics;
};

function birthdayCardsToHeroSlides(
    cards: ReturnType<typeof buildBirthdayWishCards>,
): DashboardHeroSlide[] {
    return cards.map((card) => ({
        id: card.id,
        variant: card.variant,
        eyebrow: card.eyebrow,
        title: card.title,
        subtitle: card.subtitle,
        badge: {
            text: card.badgeText,
            variant: card.variant === "birthday-today" ? ("rose" as const) : ("cyan" as const),
        },
        metrics: [],
        birthdayInitials: card.initials,
        birthdayPhotoUrl: card.profilePhotoUrl,
        birthdayHint: card.hint,
    }));
}

function corporateEventsToHeroSlides(
    events: CorporateEventApi[],
): DashboardHeroSlide[] {
    return events.map((event) => ({
        id: `corp-event-${event.id}`,
        variant: "corporate-event" as const,
        eyebrow: `Corporate Event · ${(event.event_type || "company_event").replace(/_/g, " ").toUpperCase()}`,
        title: event.title,
        subtitle: event.description || `${event.location || "Office HQ"} · ${event.audience}`,
        badge: {
            text: event.start_date,
            variant: "cyan" as const,
        },
        metrics: [],
        corporateEvent: event,
    }));
}

function currentMonthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrencyCompact(amount: number) {
    if (amount >= 100_000) {
        const lakhs = amount / 100_000;
        return `₹${lakhs >= 10 ? Math.round(lakhs) : lakhs.toFixed(1)}L`;
    }
    if (amount >= 1000) return `₹${Math.round(amount / 1000)}K`;
    return formatCurrency(amount);
}

function formatTaskDueLabel(dueDate: string) {
    if (!dueDate) return "—";
    const due = new Date(`${dueDate}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    due.setHours(0, 0, 0, 0);
    if (due.getTime() === today.getTime()) return "Today";
    if (due.getTime() === tomorrow.getTime()) return "Tomorrow";
    return due.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function priorityLabel(p: TaskPriority) {
    return p.charAt(0).toUpperCase() + p.slice(1);
}

function countAttendanceStats(records: AttendanceDayRecord[]) {
    const working = records.filter(
        (r) => !["weekend", "holiday", "leave-pending"].includes(r.status as string),
    );
    const present = working.filter((r) => r.status === "present" || r.status === "late").length;
    const absent = working.filter((r) => r.status === "absent").length;
    const leave = working.filter(
        (r) => r.status === "leave" || r.status === "half-day",
    ).length;
    const late = working.filter((r) => r.status === "late").length;
    const total = working.length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, leave, late, total, rate };
}

function todayStatusBadge(
    todayRecord: AttendanceDayRecord | undefined,
    checkedIn: boolean,
    onLeave: boolean,
    todayHoliday?: CorporateEventForAttendance | null,
): { text: string; variant: "emerald" | "amber" | "cyan" } {
    if (onLeave) return { text: "On leave", variant: "cyan" };
    if (!checkedIn && todayHoliday) {
        return { text: todayHoliday.title || "Holiday", variant: "cyan" };
    }
    const status = todayRecord?.status;
    if (status === "present" || (checkedIn && status !== "late" && status !== "absent")) {
        return { text: "Present", variant: "emerald" };
    }
    if (status === "holiday") return { text: todayRecord?.note || "Holiday", variant: "cyan" };
    if (status === "late") return { text: "Late", variant: "amber" };
    if (status === "absent") return { text: "Absent", variant: "amber" };
    if (status === "leave" || status === "half-day") return { text: "On leave", variant: "cyan" };
    if (checkedIn) return { text: "Checked in", variant: "emerald" };
    return { text: "Mark attendance", variant: "amber" };
}

type CheckInDisplay = string | { time?: string } | null | undefined;

/** Session punch uses an object; day records use a string. */
function displayCheckInTime(checkIn: CheckInDisplay): string | null {
    if (!checkIn) return null;
    if (typeof checkIn === "string") {
        const trimmed = checkIn.trim();
        return trimmed || null;
    }
    if (typeof checkIn === "object" && typeof checkIn.time === "string") {
        const trimmed = checkIn.time.trim();
        return trimmed || null;
    }
    return null;
}

function statusLabel(status: AttendanceStatus | string) {
    switch (status) {
        case "present":
            return "Present";
        case "late":
            return "Late";
        case "absent":
            return "Absent";
        case "leave":
            return "Leave";
        case "half-day":
            return "Half day";
        default:
            return String(status);
    }
}

function isTaskOpen(task: TaskRow) {
    return task.status !== "completed";
}

function isDueThisWeek(dueDate: string) {
    if (!dueDate) return false;
    const due = new Date(`${dueDate}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekEnd = new Date(today);
    weekEnd.setDate(weekEnd.getDate() + 7);
    due.setHours(0, 0, 0, 0);
    return due.getTime() >= today.getTime() && due.getTime() < weekEnd.getTime();
}

function buildActivityFeed(input: {
    expenses: Awaited<ReturnType<typeof listEmployeeExpenses>>;
    leaveRequests: Awaited<ReturnType<typeof fetchEmployeeRequests>>;
    tasks: TaskRow[];
    checkedIn: boolean;
    checkInTime: string | null;
}): DashboardActivityItem[] {
    const items: { sort: number; item: DashboardActivityItem }[] = [];

    for (const exp of input.expenses.slice(0, 5)) {
        const ts = new Date(exp.created_at).getTime();
        if (!Number.isFinite(ts)) continue;
        const status =
            exp.status === "approved" ? "success" : exp.status === "rejected" ? "warning" : "info";
        items.push({
            sort: ts,
            item: {
                id: `exp-${exp.id}`,
                action: `Expense ${exp.status}: ${exp.title}`,
                time: formatExpenseDateTime(exp.created_at),
                type: status,
                href: "/employee-dashboard/add-expense",
            },
        });
    }

    for (const req of input.leaveRequests.slice(0, 5)) {
        const ts = new Date(`${req.applied_on}T12:00:00`).getTime();
        if (!Number.isFinite(ts)) continue;
        const label = leaveRequestStatusLabel(req.status, req.rejected_at_stage);
        items.push({
            sort: ts,
            item: {
                id: `leave-${req.id}`,
                action: `Leave (${label}): ${req.policy_name}`,
                time: new Date(`${req.applied_on}T12:00:00`).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                }),
                type:
                    req.status === "approved"
                        ? "success"
                        : req.status === "rejected"
                            ? "warning"
                            : "info",
                href: "/employee-dashboard/leave",
            },
        });
    }

    for (const task of input.tasks.filter((t) => t.status === "completed").slice(0, 3)) {
        const ts = new Date(task.createdAt).getTime();
        if (!Number.isFinite(ts)) continue;
        items.push({
            sort: ts,
            item: {
                id: `task-done-${task.recordId}`,
                action: `Task completed: ${task.title}`,
                time: new Date(task.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                }),
                type: "success",
                href: "/employee-dashboard/tasks",
            },
        });
    }

    if (input.checkedIn) {
        items.push({
            sort: Date.now(),
            item: {
                id: "attendance-today",
                action: "Attendance marked for today",
                time: input.checkInTime ?? "Today",
                type: "success",
                href: "/employee-dashboard/attendance",
            },
        });
    }

    return items
        .sort((a, b) => b.sort - a.sort)
        .slice(0, 8)
        .map((x) => x.item);
}

function buildUpdates(input: {
    leaveRequests: Awaited<ReturnType<typeof fetchEmployeeRequests>>;
    expenses: Awaited<ReturnType<typeof listEmployeeExpenses>>;
}): DashboardUpdateItem[] {
    const updates: DashboardUpdateItem[] = [];

    for (const req of input.leaveRequests.slice(0, 4)) {
        if (!["pending", "l1_approved", "approved", "rejected"].includes(req.status)) continue;
        const start = new Date(`${req.start_date}T12:00:00`).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
        });
        const end = new Date(`${req.end_date}T12:00:00`).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
        updates.push({
            id: `leave-up-${req.id}`,
            title: `${req.policy_name} · ${req.days} day(s)`,
            date: `${start} – ${end}`,
            tag: leaveRequestStatusLabel(req.status, req.rejected_at_stage),
            tagStyle: "leave",
            href: "/employee-dashboard/leave",
        });
    }

    for (const exp of input.expenses.filter((e) => e.status === "pending").slice(0, 3)) {
        updates.push({
            id: `exp-up-${exp.id}`,
            title: exp.title,
            date: formatCurrency(exp.amount),
            tag: "Pending approval",
            tagStyle: "expense",
            href: "/employee-dashboard/add-expense",
        });
    }

    return updates.slice(0, 5);
}

function normalizeEmpDateParam(val?: string | null): string | null {
    if (!val) return null;
    const trimmed = val.trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function buildEmpDateRangeCond(colExpr: string, from: string | null, to: string | null): { sql: string; params: string[] } {
    const conds: string[] = [];
    const params: string[] = [];
    if (from) {
        conds.push(`${colExpr} >= ?`);
        params.push(from);
    }
    if (to) {
        conds.push(`${colExpr} <= ?`);
        params.push(to);
    }
    return { sql: conds.length > 0 ? conds.join(" AND ") : "1=1", params };
}

export async function buildEmployeeDashboard(
    session: EmployeeSession,
    greeting: string,
    dateRange?: { from?: string | null; to?: string | null },
): Promise<EmployeeDashboardPayload> {
    const employeeId = session.employeeId.trim();
    let fromDate = normalizeEmpDateParam(dateRange?.from);
    let toDate = normalizeEmpDateParam(dateRange?.to);
    if (fromDate && toDate && fromDate > toDate) {
        [fromDate, toDate] = [toDate, fromDate];
    }
    const hasDateFilter = Boolean(fromDate || toDate);

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const monthKey = currentMonthKey();
    const monthLabel = now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    const todayIso = todayDateOnly();

    await Promise.all([
        ensureEmployeeAttendanceTable(),
        ensureEmployeeLeaveDataReady(),
        ensureAdminAmcWorkRecordsTable(),
        ensureAdminWithoutAmcWorkRecordsTable(),
        ensureEmployeeWorkEntriesTable(),
    ]);

    const shift = await getEmployeeShiftForLate(employeeId);
    const workingDays = shift?.working_days?.length ? shift.working_days : [1, 2, 3, 4, 5];

    const [
        dbRecords,
        leaveRequestsMonth,
        todayLeave,
        todayRow,
        policies,
        settings,
        leaveRequests,
        tasks,
        expenses,
        expenseSummary,
        expenseApproved,
        expenseRejected,
        birthdayAlerts,
        corpEvents,
        todayHoliday,
    ] = await Promise.all([
        getAttendanceForMonth(employeeId, year, month),
        fetchLeaveRequestsOverlappingMonth(employeeId, year, month),
        getTodayLeaveInfo(employeeId, todayIso),
        getAttendanceByDate(employeeId, todayIso),
        fetchActivePolicies(),
        fetchOrgSettings(),
        fetchEmployeeRequests(employeeId, 20),
        listTasksForEmployee(employeeId),
        listEmployeeExpenses(employeeId, { month: monthKey, limit: 15 }),
        getEmployeeExpenseSummary(employeeId, monthKey),
        getEmployeeExpenseSummaryByStatus(employeeId, monthKey, "approved"),
        getEmployeeExpenseSummaryByStatus(employeeId, monthKey, "rejected"),
        fetchEmployeeBirthdayAlerts(employeeId),
        fetchCorporateEventsForMonth(year, month),
        getCorporateHolidayForDate(todayIso),
    ]);

    const withLeave = mergeLeaveRequestsIntoAttendanceRecords(dbRecords, leaveRequestsMonth);
    const records = mergeMonthRecordsWithShift(year, month, withLeave, workingDays, {
        todayIso,
        markPastAbsent: true,
    });
    const recordsWithCorp = mergeCorporateEventsIntoAttendanceRecords(records, corpEvents);
    const todayRecord = recordsWithCorp.find((r) => r.date === todayIso);
    const att = countAttendanceStats(recordsWithCorp);

    let checkedIn = false;
    let checkInTime: string | null = null;
    if (todayRow) {
        const sessionToday = mapRowToTodaySession(todayRow);
        checkedIn = sessionToday.checkedIn;
        checkInTime =
            displayCheckInTime(sessionToday.checkIn) ??
            displayCheckInTime(todayRecord?.checkIn) ??
            null;
    }

    const onLeaveToday = Boolean(todayLeave?.blocking || todayLeave);
    const todayBadge = todayStatusBadge(todayRecord, checkedIn, onLeaveToday, todayHoliday);

    const usedByPolicy = await fetchUsedDaysByPolicy(
        employeeId,
        settings.fiscal_year_start_month,
    );
    const leaveBalance = policies.reduce((sum, policy) => {
        const used = usedByPolicy.get(policy.id) ?? 0;
        const total =
            policy.accrual_cycle === "none" ? 0 : Number(policy.days_per_year) || 0;
        const remaining = total > 0 ? Math.max(0, total - used) : 0;
        return sum + remaining;
    }, 0);

    const openTasks = tasks.filter(isTaskOpen);
    const pendingTasks = openTasks.length;
    const dueThisWeek = openTasks.filter((t) => isDueThisWeek(t.dueDate)).length;

    const taskItems: DashboardTaskItem[] = [...tasks]
        .sort((a, b) => {
            const aDone = a.status === "completed" ? 1 : 0;
            const bDone = b.status === "completed" ? 1 : 0;
            if (aDone !== bDone) return aDone - bDone;
            return (a.dueDate || "").localeCompare(b.dueDate || "");
        })
        .slice(0, 6)
        .map((t) => ({
            recordId: t.recordId,
            title: t.title,
            due: formatTaskDueLabel(t.dueDate),
            priority: priorityLabel(t.priority),
            priorityKey: t.priority,
            done: t.status === "completed",
            href: "/employee-dashboard/tasks",
        }));

    const attendanceBars: DashboardAttendanceBar[] = [
        { label: "Present", value: att.present, total: att.total || 1, color: "#0a7c5c" },
        { label: "Absent", value: att.absent, total: att.total || 1, color: "#ef4444" },
        { label: "Leave", value: att.leave, total: att.total || 1, color: "#f59e0b" },
        { label: "Late", value: att.late, total: att.total || 1, color: "#8b5cf6" },
    ];

    const expenseTotalCompact = formatCurrencyCompact(expenseSummary.totalAmount);
    const expenseApprovedFormatted = formatCurrencyWhole(expenseApproved.totalAmount);
    const expenseRejectedFormatted = formatCurrencyWhole(expenseRejected.totalAmount);
    const expenseAllFormatted = formatCurrencyWhole(expenseSummary.totalAmount);
    const birthdaySlides = birthdayCardsToHeroSlides(buildBirthdayWishCards(birthdayAlerts));
    const summarySlides: DashboardHeroSlide[] = [
        {
            id: "dashboard",
            variant: "default",
            eyebrow: greeting,
            title: session.name ? `Hi, ${session.name.split(" ")[0]}` : "My Dashboard",
            subtitle: "Your work summary for today",
            badge: todayBadge,
            metrics: [
                { label: "Attendance", value: `${att.rate}%` },
                { label: "Tasks", value: String(pendingTasks) },
                { label: "Leave", value: String(leaveBalance) },
            ],
            href: "/employee-dashboard/attendance",
        },
        {
            id: "attendance",
            variant: "default",
            eyebrow: "Attendance",
            title: monthLabel,
            subtitle: "Your punch & presence record",
            badge: { text: `${att.present} days`, variant: "cyan" },
            href: "/employee-dashboard/attendance",
            metrics: [
                { label: "Present", value: String(att.present) },
                { label: "Absent", value: String(att.absent) },
                { label: "Leave", value: String(att.leave) },
            ],
        },
        {
            id: "tasks",
            variant: "default",
            eyebrow: "Tasks & leave",
            title: "Action Items",
            subtitle: "Pending work & leave balance",
            badge: {
                text: pendingTasks > 0 ? `${pendingTasks} pending` : "All clear",
                variant: pendingTasks > 0 ? "amber" : "cyan",
            },
            href: "/employee-dashboard/tasks",
            metrics: [
                { label: "Tasks", value: String(pendingTasks) },
                { label: "Leave", value: String(leaveBalance) },
                { label: "Due", value: String(dueThisWeek) },
            ],
        },
        {
            id: "expenses",
            variant: "default",
            eyebrow: "Expenses",
            title: "Claims",
            subtitle: "Track submissions this month",
            href: "/employee-dashboard/add-expense",
            metrics: [
                { label: "Total", value: expenseTotalCompact },
                { label: "Pending", value: String(expenseSummary.pendingCount) },
                { label: "Approved", value: String(expenseApproved.expenseCount) },
            ],
        },
    ];
    const corporateEvents = await getUpcomingCorporateEventsAlerts();
    const eventSlides = corporateEventsToHeroSlides(corporateEvents);
    const heroSlides: DashboardHeroSlide[] = [...birthdaySlides, ...eventSlides, ...summarySlides];

    // Personal Analytics Queries (strictly scoped to employeeId)
    const amcWorkDateCond = buildEmpDateRangeCond("COALESCE(user_issue_reporting_date, DATE(created_at))", fromDate, toDate);
    const workDateCond = buildEmpDateRangeCond("work_date", fromDate, toDate);
    const expDateCond = buildEmpDateRangeCond("expense_date", fromDate, toDate);
    const attAnalyticsCond = hasDateFilter
        ? buildEmpDateRangeCond("attendance_date", fromDate, toDate)
        : { sql: "DATE_FORMAT(attendance_date, '%Y-%m') = ?", params: [monthKey] };
    const trendWindowCond = (colExpr: string) =>
        hasDateFilter
            ? buildEmpDateRangeCond(colExpr, fromDate, toDate)
            : { sql: `${colExpr} >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m-01')`, params: [] as string[] };
    const amcTrendCond = trendWindowCond("COALESCE(user_issue_reporting_date, DATE(created_at))");
    const workTrendCond = trendWindowCond("work_date");
    const expTrendCond = trendWindowCond("expense_date");
    const att7EndExpr = toDate ? "?" : "CURDATE()";
    const att7Params = toDate ? [employeeId, toDate, toDate] : [employeeId];

    const [
        attSummaryRows,
        att7Rows,
        amcTotalRows,
        wamcTotalRows,
        workTotalRows,
        amcMonthRows,
        wamcMonthRows,
        workMonthRows,
        expStatusRows,
        expMonthRows,
        expCatRows,
    ] = await Promise.all([
        pool.query<RowDataPacket[]>(
            `SELECT status,
                    COUNT(*) AS c,
                    AVG(CASE WHEN working_seconds > 0 THEN working_seconds ELSE NULL END) AS avg_sec
             FROM employee_attendance
             WHERE employee_id = ? AND ${attAnalyticsCond.sql}
             GROUP BY status`,
            [employeeId, ...attAnalyticsCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(attendance_date, '%Y-%m-%d') AS dk,
                    SUM(CASE WHEN status IN ('present', 'half-day') THEN 1 ELSE 0 END) AS on_time,
                    SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) AS late_cnt
             FROM employee_attendance
             WHERE employee_id = ?
               AND attendance_date >= DATE_SUB(${att7EndExpr}, INTERVAL 6 DAY)
               AND attendance_date <= ${att7EndExpr}
             GROUP BY dk`,
            att7Params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c FROM admin_amc_work_records WHERE employee_id = ? AND work_type = 'amc' AND ${amcWorkDateCond.sql}`,
            [employeeId, ...amcWorkDateCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c FROM admin_without_amc_work_records WHERE employee_id = ? AND ${amcWorkDateCond.sql}`,
            [employeeId, ...amcWorkDateCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total_cnt,
                    SUM(CASE WHEN LOWER(TRIM(status)) = 'completed' THEN 1 ELSE 0 END) AS completed_cnt
             FROM employee_work_entries
             WHERE employee_id = ? AND ${workDateCond.sql}`,
            [employeeId, ...workDateCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(COALESCE(user_issue_reporting_date, DATE(created_at)), '%Y-%m') AS ym, COUNT(*) AS c
             FROM admin_amc_work_records
             WHERE employee_id = ? AND work_type = 'amc' AND ${amcTrendCond.sql}
             GROUP BY ym`,
            [employeeId, ...amcTrendCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(COALESCE(user_issue_reporting_date, DATE(created_at)), '%Y-%m') AS ym, COUNT(*) AS c
             FROM admin_without_amc_work_records
             WHERE employee_id = ? AND ${amcTrendCond.sql}
             GROUP BY ym`,
            [employeeId, ...amcTrendCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(work_date, '%Y-%m') AS ym, COUNT(*) AS c
             FROM employee_work_entries
             WHERE employee_id = ? AND ${workTrendCond.sql}
             GROUP BY ym`,
            [employeeId, ...workTrendCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT status, COUNT(*) AS c, COALESCE(SUM(amount), 0) AS amt
             FROM employee_expenses
             WHERE employee_id = ? AND ${expDateCond.sql}
             GROUP BY status`,
            [employeeId, ...expDateCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(expense_date, '%Y-%m') AS ym,
                    COALESCE(SUM(amount), 0) AS claimed_amt,
                    COALESCE(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) AS approved_amt
             FROM employee_expenses
             WHERE employee_id = ? AND ${expTrendCond.sql}
             GROUP BY ym`,
            [employeeId, ...expTrendCond.params],
        ),
        pool.query<RowDataPacket[]>(
            `SELECT category, COALESCE(SUM(amount), 0) AS amt
             FROM employee_expenses
             WHERE employee_id = ? AND ${expDateCond.sql}
             GROUP BY category
             ORDER BY amt DESC
             LIMIT 4`,
            [employeeId, ...expDateCond.params],
        ),
    ]);

    // Build month buckets for trends
    const endRef = toDate ? new Date(`${toDate}T12:00:00`) : now;
    const startRef = fromDate
        ? new Date(`${fromDate}T12:00:00`)
        : new Date(endRef.getFullYear(), endRef.getMonth() - 5, 1);
    const endMonthStart = new Date(endRef.getFullYear(), endRef.getMonth(), 1);
    const startMonthStart = new Date(startRef.getFullYear(), startRef.getMonth(), 1);
    const monthDiff =
        (endMonthStart.getFullYear() - startMonthStart.getFullYear()) * 12 +
        (endMonthStart.getMonth() - startMonthStart.getMonth());
    const clampedMonths = Math.min(11, Math.max(0, monthDiff));

    const amcM = new Map<string, number>();
    for (const r of amcMonthRows[0] as RowDataPacket[]) if (r.ym) amcM.set(String(r.ym), Number(r.c) || 0);
    const wamcM = new Map<string, number>();
    for (const r of wamcMonthRows[0] as RowDataPacket[]) if (r.ym) wamcM.set(String(r.ym), Number(r.c) || 0);
    const workM = new Map<string, number>();
    for (const r of workMonthRows[0] as RowDataPacket[]) if (r.ym) workM.set(String(r.ym), Number(r.c) || 0);
    const expM = new Map<string, { claimed: number; approved: number }>();
    for (const r of expMonthRows[0] as RowDataPacket[]) {
        if (r.ym) expM.set(String(r.ym), { claimed: Math.round(Number(r.claimed_amt) || 0), approved: Math.round(Number(r.approved_amt) || 0) });
    }

    const workMonthlyTrend: EmployeePersonalAnalytics["workAndAmc"]["monthlyTrend"] = [];
    const expMonthlyTrend: EmployeePersonalAnalytics["expenses"]["monthlyTrend"] = [];
    for (let offset = clampedMonths; offset >= 0; offset -= 1) {
        const d = new Date(endMonthStart.getFullYear(), endMonthStart.getMonth() - offset, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const label = d.toLocaleDateString("en-IN", { month: "short" });
        workMonthlyTrend.push({
            monthKey: ym,
            label,
            amcCount: amcM.get(ym) ?? 0,
            wamcCount: wamcM.get(ym) ?? 0,
            workCount: workM.get(ym) ?? 0,
        });
        expMonthlyTrend.push({
            monthKey: ym,
            label,
            claimed: expM.get(ym)?.claimed ?? 0,
            approved: expM.get(ym)?.approved ?? 0,
        });
    }

    // Attendance summary
    let attPresent = 0;
    let attLate = 0;
    let attLeave = 0;
    let attAbsent = 0;
    let avgSecSum = 0;
    let avgSecCnt = 0;
    for (const r of attSummaryRows[0] as RowDataPacket[]) {
        const s = String(r.status ?? "").trim().toLowerCase();
        const cnt = Number(r.c) || 0;
        if (s === "late") attLate += cnt;
        else if (s === "leave") attLeave += cnt;
        else if (s === "absent") attAbsent += cnt;
        else if (s === "present" || s === "half-day") attPresent += cnt;
        if (r.avg_sec != null && Number(r.avg_sec) > 0) {
            avgSecSum += Number(r.avg_sec) * cnt;
            avgSecCnt += cnt;
        }
    }
    const attTotalMarked = attPresent + attLate + attLeave + attAbsent;
    const attRateComputed = hasDateFilter
        ? attTotalMarked > 0
            ? Math.round(((attPresent + attLate) / attTotalMarked) * 100)
            : 0
        : att.rate;
    const avgWorkingHours = avgSecCnt > 0 ? Math.round((avgSecSum / avgSecCnt / 3600) * 10) / 10 : 0;

    const att7Map = new Map<string, { onTime: number; late: number }>();
    for (const r of att7Rows[0] as RowDataPacket[]) {
        if (r.dk) att7Map.set(String(r.dk), { onTime: Number(r.on_time) || 0, late: Number(r.late_cnt) || 0 });
    }
    const attTrend7Days: EmployeePersonalAnalytics["attendance"]["trend7Days"] = [];
    const attEndRef = toDate ? new Date(`${toDate}T12:00:00`) : now;
    for (let offset = 6; offset >= 0; offset -= 1) {
        const d = new Date(attEndRef.getFullYear(), attEndRef.getMonth(), attEndRef.getDate() - offset);
        const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        attTrend7Days.push({
            dateKey: dk,
            label: d.toLocaleDateString("en-IN", { weekday: "short" }),
            onTime: att7Map.get(dk)?.onTime ?? 0,
            late: att7Map.get(dk)?.late ?? 0,
        });
    }

    // Expense summary
    let expClaimed = 0;
    let expApproved = 0;
    let expPending = 0;
    let expRejected = 0;
    let expAppCnt = 0;
    let expPenCnt = 0;
    let expRejCnt = 0;
    for (const r of expStatusRows[0] as RowDataPacket[]) {
        const s = String(r.status ?? "").trim().toLowerCase();
        const cnt = Number(r.c) || 0;
        const amt = Math.round(Number(r.amt) || 0);
        expClaimed += amt;
        if (s === "approved") {
            expApproved += amt;
            expAppCnt += cnt;
        } else if (s === "pending") {
            expPending += amt;
            expPenCnt += cnt;
        } else if (s === "rejected") {
            expRejected += amt;
            expRejCnt += cnt;
        }
    }

    // Tasks summary (filtered by date if active)
    const filteredTasks = hasDateFilter
        ? tasks.filter((t) => {
              const d = String(t.createdAt ?? "").slice(0, 10);
              if (!d) return true;
              if (fromDate && d < fromDate) return false;
              if (toDate && d > toDate) return false;
              return true;
          })
        : tasks;
    const tCompleted = filteredTasks.filter((t) => t.status === "completed").length;
    const tInProg = filteredTasks.filter((t) => t.status === "in-progress").length;
    const tOverdue = filteredTasks.filter((t) => t.status === "overdue" || t.isOverdue).length;
    const tPending = Math.max(0, filteredTasks.length - tCompleted - tInProg - tOverdue);
    const tHigh = filteredTasks.filter((t) => t.priority === "high").length;

    // Leave summary
    const filteredLeaves = hasDateFilter
        ? leaveRequests.filter((r) => {
              const d = String(r.applied_on ?? "").slice(0, 10);
              if (!d) return true;
              if (fromDate && d < fromDate) return false;
              if (toDate && d > toDate) return false;
              return true;
          })
        : leaveRequests;

    const totalAllocated = policies.reduce((sum, p) => sum + p.days_per_year, 0);
    const totalUsed = policies.reduce((sum, p) => sum + (usedByPolicy.get(p.id) ?? 0), 0);

    const analytics: EmployeePersonalAnalytics = {
        attendance: {
            presentDays: hasDateFilter ? attPresent : att.present,
            lateDays: attLate,
            leaveDays: hasDateFilter ? attLeave : att.leave,
            absentDays: hasDateFilter ? attAbsent : att.absent,
            avgWorkingHours,
            attendanceRate: attRateComputed,
            trend7Days: attTrend7Days,
        },
        workAndAmc: {
            amcTotal: Number((amcTotalRows[0][0] as RowDataPacket)?.c) || 0,
            wamcTotal: Number((wamcTotalRows[0][0] as RowDataPacket)?.c) || 0,
            myWorkTotal: Number((workTotalRows[0][0] as RowDataPacket)?.total_cnt) || 0,
            myWorkCompleted: Number((workTotalRows[0][0] as RowDataPacket)?.completed_cnt) || 0,
            monthlyTrend: workMonthlyTrend,
        },
        tasks: {
            total: filteredTasks.length,
            completed: tCompleted,
            inProgress: tInProg,
            pending: tPending,
            overdue: tOverdue,
            highPriority: tHigh,
        },
        expenses: {
            claimedTotal: expClaimed,
            approvedTotal: expApproved,
            pendingTotal: expPending,
            rejectedTotal: expRejected,
            approvedCount: expAppCnt,
            pendingCount: expPenCnt,
            rejectedCount: expRejCnt,
            monthlyTrend: expMonthlyTrend,
            topCategories: (expCatRows[0] as RowDataPacket[]).map((r) => ({
                category: String(r.category ?? "Other"),
                amount: Math.round(Number(r.amt) || 0),
            })),
        },
        leave: {
            totalAllocated,
            totalUsed,
            totalRemaining: Math.max(0, totalAllocated - totalUsed),
            approvedRequests: filteredLeaves.filter((r) => r.status === "approved").length,
            pendingRequests: filteredLeaves.filter((r) => r.status === "pending" || r.status === "l1_approved").length,
            rejectedRequests: filteredLeaves.filter((r) => r.status === "rejected").length,
            byPolicy: policies.slice(0, 4).map((p) => ({
                code: p.code,
                name: p.name,
                used: usedByPolicy.get(p.id) ?? 0,
                allocated: p.days_per_year,
            })),
        },
    };

    return {
        appliedDateRange: { from: fromDate, to: toDate },
        employeeName: session.name,
        monthLabel,
        todayCheckedIn: checkedIn,
        punchSubtitle: dashboardTodayPunchLabel(checkedIn, todayRecord, checkInTime),
        stats: {
            daysPresent: att.present,
            leaveBalance,
            pendingTasks,
            expenseTotal: expenseAllFormatted,
            expenseSubtextApproved:
                expenseApproved.expenseCount > 0
                    ? `${expenseApproved.expenseCount} approved · ${expenseApprovedFormatted}`
                    : "No approved",
            expenseSubtextReject: `Reject ${expenseRejectedFormatted}`,
            expenseSubtextAll:
                expenseSummary.pendingCount > 0
                    ? `${expenseSummary.pendingCount} pending`
                    : expenseSummary.draftCount > 0
                        ? `${expenseSummary.draftCount} draft`
                        : "This month",
            expenseApprovedCount: expenseApproved.expenseCount,
            expenseRejectedCount: expenseRejected.expenseCount,
        },
        attendanceBars,
        attendanceRate: att.rate,
        tasks: taskItems,
        updates: buildUpdates({ leaveRequests, expenses }),
        recentActivity: buildActivityFeed({
            expenses,
            leaveRequests,
            tasks,
            checkedIn,
            checkInTime,
        }),
        heroSlides,
        corporateEvents,
        analytics,
    };
}

export function dashboardTodayPunchLabel(
    checkedIn: boolean,
    todayRecord?: AttendanceDayRecord,
    checkInTime?: string | null,
) {
    if (!checkedIn) return "Check in or view today's log";
    const time = checkInTime ?? displayCheckInTime(todayRecord?.checkIn);
    if (time) {
        return `Checked in at ${time}${todayRecord?.status ? ` · ${statusLabel(todayRecord.status)}` : ""}`;
    }
    return todayRecord?.status
        ? `Today: ${statusLabel(todayRecord.status)}`
        : "View today's attendance log";
}

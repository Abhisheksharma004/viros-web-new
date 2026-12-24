import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { ensureAdminDepartmentsTable } from "@/lib/adminDepartments";
import { ensureAdminEmployeesTable } from "@/lib/adminEmployees";
import { ensureEmployeeAccessDependencies } from "@/lib/adminEmployeeAccess";
import { ensureEmployeeExpensesTable } from "@/lib/employeeExpenses";
import { ensureEmployeeLeaveDataReady } from "@/lib/employeeLeave";
import { buildBirthdayWishCards, type BirthdayWishCardData } from "@/lib/employeeBirthdayCards";
import { fetchAdminBirthdayAlerts } from "@/lib/employeeBirthdays";
import { getUpcomingCorporateEventsAlerts, type CorporateEventApi } from "@/lib/corporateCalendar";
import { ensureAdminAmcAssetsTable } from "@/lib/adminAmcAssets";
import { ensureAdminAmcCompaniesTable } from "@/lib/adminAmcCompanies";
import { ensureAdminAmcWorkRecordsTable } from "@/lib/adminAmcWorkRecords";
import { ensureAdminWithoutAmcAssetsTable } from "@/lib/adminWithoutAmcAssets";
import { ensureAdminWithoutAmcWorkRecordsTable } from "@/lib/adminWithoutAmcWorkRecords";
import { ensureEmployeeAttendanceTable } from "@/lib/employeeAttendance";
import { ensureAdminPayrollTable } from "@/lib/adminPayroll";
import { ensureAdminTasksTables } from "@/lib/adminTasks";
import { ensureEmployeeWorkEntriesTable } from "@/lib/employeeWorkEntries";
import { ensureContactSubmissionsTable } from "@/lib/contactSubmissions";
import { ensureAdminProposalsTable } from "@/lib/adminProposals";
import { ensureProductOrdersTable } from "@/lib/productOrders";
import { ensureCareersTables } from "@/lib/careersDb";

export type AdminDashboardRecentEmployee = {
    employeeId: string;
    fullName: string;
    designation: string;
    department: string;
    status: string;
    initials: string;
    profilePhotoUrl?: string;
    href: string;
};

export type AdminDashboardDepartmentSlice = {
    name: string;
    count: number;
    color: string;
};

export type AdminDashboardActivity = {
    action: string;
    time: string;
    timeLabel: string;
    type: "success" | "info" | "warning";
    href?: string;
};

export type AdminDashboardAmcMonthlyPoint = {
    monthKey: string;
    label: string;
    amcCount: number;
    wamcCount: number;
};

export type AdminDashboardAmcEngineerPoint = {
    employeeId: string;
    name: string;
    profilePhotoUrl?: string;
    amcCount: number;
    wamcCount: number;
    totalCount: number;
};

export type AdminDashboardAmcAnalytics = {
    amcAssetsTotal: number;
    amcAssetsActive: number;
    amcAssetsMaintenance: number;
    amcAssetsInactive: number;
    wamcAssetsTotal: number;
    amcRecordsTotal: number;
    wamcRecordsTotal: number;
    amcCompaniesTotal: number;
    monthlyTrend: AdminDashboardAmcMonthlyPoint[];
    engineerBreakdown: AdminDashboardAmcEngineerPoint[];
};

export type AdminDashboardAttendanceAnalytics = {
    todayPresent: number;
    todayLate: number;
    todayLeave: number;
    todayAbsent: number;
    avgWorkingHours: number;
    trend7Days: Array<{ dateKey: string; label: string; onTime: number; late: number }>;
    departmentRates: Array<{ name: string; presentCount: number; totalStaff: number; ratePct: number }>;
};

export type AdminDashboardExpensePayrollAnalytics = {
    claimedTotal: number;
    approvedTotal: number;
    rejectedTotal: number;
    pendingTotal: number;
    approvedCount: number;
    pendingCount: number;
    rejectedCount: number;
    payrollPaidTotal: number;
    payrollCount: number;
    monthlyTrend: Array<{ monthKey: string; label: string; claimed: number; approved: number }>;
    topCategories: Array<{ category: string; amount: number; count: number }>;
};

export type AdminDashboardTaskWorkAnalytics = {
    totalTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    completedTasks: number;
    overdueTasks: number;
    highPriority: number;
    mediumPriority: number;
    lowPriority: number;
    workEntriesTotal: number;
    workEntriesCompleted: number;
    employeeProductivity: Array<{
        employeeId: string;
        name: string;
        profilePhotoUrl?: string;
        tasksCompleted: number;
        tasksOpen: number;
        workEntries: number;
    }>;
};

export type AdminDashboardLeaveAnalytics = {
    totalRequests: number;
    approvedCount: number;
    pendingCount: number;
    rejectedCount: number;
    monthlyTrend: Array<{ monthKey: string; label: string; approved: number; pending: number }>;
    byPolicy: Array<{ code: string; name: string; requests: number; days: number }>;
};

export type AdminDashboardPipelineAnalytics = {
    leadsTotal: number;
    leadsNew: number;
    proposalsTotal: number;
    proposalsApproved: number;
    proposalsValue: number;
    ordersTotal: number;
    ordersRevenue: number;
    ordersCompleted: number;
    jobOpeningsActive: number;
    jobApplicationsTotal: number;
    monthlyTrend: Array<{ monthKey: string; label: string; leads: number; proposals: number; orders: number }>;
};

export type AdminDashboardOverview = {
    appliedDateRange: { from: string | null; to: string | null };
    stats: {
        portalAccessCount: number;
        employeeCount: number;
        activeEmployeeCount: number;
        departmentCount: number;
        birthdaysThisMonth: number;
        pendingLeaveCount: number;
        pendingExpenseCount: number;
        newsletterSubscribers: number;
        corporateEventsCount: number;
    };
    recentEmployees: AdminDashboardRecentEmployee[];
    departments: AdminDashboardDepartmentSlice[];
    recentActivity: AdminDashboardActivity[];
    birthdayCards: BirthdayWishCardData[];
    corporateEvents: CorporateEventApi[];
    amcAnalytics: AdminDashboardAmcAnalytics;
    attendanceAnalytics: AdminDashboardAttendanceAnalytics;
    expensePayrollAnalytics: AdminDashboardExpensePayrollAnalytics;
    taskWorkAnalytics: AdminDashboardTaskWorkAnalytics;
    leaveAnalytics: AdminDashboardLeaveAnalytics;
    pipelineAnalytics: AdminDashboardPipelineAnalytics;
};

const DEPT_COLORS = ["#0a2a5e", "#00bcd4", "#8b5cf6", "#f59e0b", "#10b981", "#ef4444", "#6366f1", "#ec4899"];

const ACTIVE_EMPLOYEE_SQL = `(
    employee_status IS NULL
    OR TRIM(employee_status) = ''
    OR LOWER(TRIM(employee_status)) = 'active'
)`;

function initialsFromName(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function relativeTimeLabel(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const diffMs = Date.now() - d.getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"} ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

async function safeNewsletterQuery(
    sql: string,
): Promise<[RowDataPacket[], unknown]> {
    try {
        return await pool.query<RowDataPacket[]>(sql);
    } catch {
        return [[], []];
    }
}

function normalizeDateParam(val?: string | null): string | null {
    if (!val) return null;
    const trimmed = val.trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function buildDateRangeFilter(
    columnExpr: string,
    from: string | null,
    to: string | null,
): { sql: string; params: string[] } {
    const conds: string[] = [];
    const params: string[] = [];
    if (from) {
        conds.push(`${columnExpr} >= ?`);
        params.push(from);
    }
    if (to) {
        conds.push(`${columnExpr} <= ?`);
        params.push(to);
    }
    return {
        sql: conds.length > 0 ? conds.join(" AND ") : "1=1",
        params,
    };
}

export async function buildAdminDashboardOverview(dateRange?: {
    from?: string | null;
    to?: string | null;
}): Promise<AdminDashboardOverview> {
    let fromDate = normalizeDateParam(dateRange?.from);
    let toDate = normalizeDateParam(dateRange?.to);
    if (fromDate && toDate && fromDate > toDate) {
        [fromDate, toDate] = [toDate, fromDate];
    }
    const hasDateFilter = Boolean(fromDate || toDate);

    const amcWorkDateCond = buildDateRangeFilter("COALESCE(user_issue_reporting_date, DATE(created_at))", fromDate, toDate);
    const amcWorkJoinDateCond = buildDateRangeFilter("COALESCE(r.user_issue_reporting_date, DATE(r.created_at))", fromDate, toDate);
    const attDateCond = hasDateFilter
        ? buildDateRangeFilter("attendance_date", fromDate, toDate)
        : { sql: "attendance_date = CURDATE()", params: [] as string[] };
    const attMonthCond = hasDateFilter
        ? buildDateRangeFilter("attendance_date", fromDate, toDate)
        : { sql: "DATE_FORMAT(attendance_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')", params: [] as string[] };
    const expDateCond = buildDateRangeFilter("expense_date", fromDate, toDate);
    const payDateCond = hasDateFilter
        ? buildDateRangeFilter("DATE(created_at)", fromDate, toDate)
        : { sql: "1=1", params: [] as string[] };
    const taskDateCond = buildDateRangeFilter("DATE(created_at)", fromDate, toDate);
    const taskJoinDateCond = buildDateRangeFilter("DATE(t.created_at)", fromDate, toDate);
    const workDateCond = buildDateRangeFilter("work_date", fromDate, toDate);
    const workJoinDateCond = buildDateRangeFilter("w.work_date", fromDate, toDate);
    const leaveDateCond = buildDateRangeFilter("applied_on", fromDate, toDate);
    const createdDateCond = buildDateRangeFilter("DATE(created_at)", fromDate, toDate);

    const trendWindowCond = (colExpr: string) =>
        hasDateFilter
            ? buildDateRangeFilter(colExpr, fromDate, toDate)
            : {
                  sql: `${colExpr} >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m-01')`,
                  params: [] as string[],
              };

    const amcTrendCond = trendWindowCond("COALESCE(user_issue_reporting_date, DATE(created_at))");
    const expTrendCond = trendWindowCond("expense_date");
    const leaveTrendCond = trendWindowCond("applied_on");
    const createdTrendCond = trendWindowCond("DATE(created_at)");
    const att7EndExpr = toDate ? "?" : "CURDATE()";
    const att7Params = toDate ? [toDate, toDate] : [];
    await Promise.all([
        ensureAdminEmployeesTable(),
        ensureAdminDepartmentsTable(),
        ensureEmployeeAccessDependencies(),
        ensureEmployeeExpensesTable(),
        ensureEmployeeLeaveDataReady(),
        ensureAdminAmcAssetsTable(),
        ensureAdminAmcCompaniesTable(),
        ensureAdminAmcWorkRecordsTable(),
        ensureAdminWithoutAmcAssetsTable(),
        ensureAdminWithoutAmcWorkRecordsTable(),
        ensureEmployeeAttendanceTable(),
        ensureAdminPayrollTable(),
        ensureAdminTasksTables(),
        ensureEmployeeWorkEntriesTable(),
        ensureContactSubmissionsTable(),
        ensureAdminProposalsTable(),
        ensureProductOrdersTable(),
        ensureCareersTables(),
    ]);

    const [
        employeeRows,
        portalRows,
        departmentCountRows,
        deptGroupRows,
        leavePendingRows,
        expensePendingRows,
        newsletterRows,
        recentLeaveRows,
        recentExpenseRows,
        recentNewsletterRows,
        amcAssetsRows,
        wamcAssetsRows,
        amcCompaniesRows,
        amcRecordsTotalRows,
        wamcRecordsTotalRows,
        amcMonthlyRows,
        wamcMonthlyRows,
        amcEngineerRows,
        wamcEngineerRows,
        attendanceTodayRows,
        attendanceAvgHoursRows,
        attendance7DaysRows,
        attendanceDeptRows,
        expenseStatusRows,
        expenseMonthlyRows,
        expenseCatRows,
        payrollSummaryRows,
        taskStatusRows,
        taskPriorityRows,
        workEntriesRows,
        taskAssigneeProdRows,
        workProdRows,
        leaveStatusRows,
        leaveMonthlyRows,
        leavePolicyRows,
        leadsSummaryRows,
        proposalsSummaryRows,
        ordersSummaryRows,
        careersSummaryRows,
        leadsMonthlyRows,
        proposalsMonthlyRows,
        ordersMonthlyRows,
    ] = await Promise.all([
        pool.query<RowDataPacket[]>(
            `SELECT employee_id, full_name, designation, department, employee_status, profile_photo_url, created_at
             FROM admin_employees
             WHERE (is_deleted = 0 OR is_deleted IS NULL)
               AND (employee_status IS NULL OR TRIM(employee_status) = '' OR LOWER(TRIM(employee_status)) NOT LIKE '%resign%')
             ORDER BY created_at DESC
             LIMIT 8`,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c
             FROM admin_employee_access ea
             INNER JOIN admin_employees e ON e.employee_id = ea.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             WHERE LOWER(TRIM(ea.portal_status)) = 'active'`,
        ),
        pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS c FROM admin_departments`),
        pool.query<RowDataPacket[]>(
            `SELECT
                COALESCE(NULLIF(TRIM(department), ''), 'Unassigned') AS name,
                COUNT(*) AS count
             FROM admin_employees
             WHERE ${ACTIVE_EMPLOYEE_SQL} AND (is_deleted = 0 OR is_deleted IS NULL)
             GROUP BY name
             ORDER BY count DESC, name ASC
             LIMIT 8`,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c
             FROM employee_leave_requests lr
             INNER JOIN admin_employees e ON e.employee_id = lr.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             WHERE lr.status IN ('pending', 'l1_approved')`,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c
             FROM employee_expenses ex
             INNER JOIN admin_employees e ON e.employee_id = ex.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             WHERE ex.status = 'pending'`,
        ),
        safeNewsletterQuery(`SELECT COUNT(*) AS c FROM newsletter_subscriptions WHERE status = 'active'`),
        pool.query<RowDataPacket[]>(
            `SELECT lr.request_id,
                    COALESCE(e.full_name, lr.employee_id) AS employee_name,
                    lr.status,
                    lr.applied_on
             FROM employee_leave_requests lr
             INNER JOIN admin_employees e ON e.employee_id = lr.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             ORDER BY lr.applied_on DESC
             LIMIT 5`,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT ex.expense_id, ex.employee_name, ex.title, ex.amount, ex.status, ex.created_at
             FROM employee_expenses ex
             INNER JOIN admin_employees e ON e.employee_id = ex.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             ORDER BY ex.created_at DESC
             LIMIT 5`,
        ),
        safeNewsletterQuery(
            `SELECT email, subscribed_at
             FROM newsletter_subscriptions
             ORDER BY subscribed_at DESC
             LIMIT 5`,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT status, COUNT(*) AS c
             FROM admin_amc_assets
             GROUP BY status`,
        ),
        pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS c FROM admin_without_amc_assets`),
        pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS c FROM admin_amc_companies`),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c FROM admin_amc_work_records WHERE work_type = 'amc' AND ${amcWorkDateCond.sql}`,
            amcWorkDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c FROM admin_without_amc_work_records WHERE ${amcWorkDateCond.sql}`,
            amcWorkDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(COALESCE(user_issue_reporting_date, DATE(created_at)), '%Y-%m') AS ym,
                    COUNT(*) AS c
             FROM admin_amc_work_records
             WHERE work_type = 'amc'
               AND ${amcTrendCond.sql}
             GROUP BY ym`,
            amcTrendCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(COALESCE(user_issue_reporting_date, DATE(created_at)), '%Y-%m') AS ym,
                    COUNT(*) AS c
             FROM admin_without_amc_work_records
             WHERE ${amcTrendCond.sql}
             GROUP BY ym`,
            amcTrendCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT TRIM(r.employee_id) AS employee_id,
                    COALESCE(NULLIF(TRIM(MAX(e.full_name)), ''), NULLIF(TRIM(MAX(r.employee_name)), ''), NULLIF(TRIM(MAX(r.employee_id)), ''), 'Engineer') AS engineer_name,
                    MAX(e.profile_photo_url) AS profile_photo_url,
                    COUNT(*) AS c
             FROM admin_amc_work_records r
             LEFT JOIN admin_employees e ON e.employee_id = r.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             WHERE r.work_type = 'amc' AND ${amcWorkJoinDateCond.sql}
             GROUP BY TRIM(r.employee_id)`,
            amcWorkJoinDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT TRIM(r.employee_id) AS employee_id,
                    COALESCE(NULLIF(TRIM(MAX(e.full_name)), ''), NULLIF(TRIM(MAX(r.employee_name)), ''), NULLIF(TRIM(MAX(r.employee_id)), ''), 'Engineer') AS engineer_name,
                    MAX(e.profile_photo_url) AS profile_photo_url,
                    COUNT(*) AS c
             FROM admin_without_amc_work_records r
             LEFT JOIN admin_employees e ON e.employee_id = r.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             WHERE ${amcWorkJoinDateCond.sql}
             GROUP BY TRIM(r.employee_id)`,
            amcWorkJoinDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT status, COUNT(*) AS c
             FROM employee_attendance
             WHERE ${attDateCond.sql}
             GROUP BY status`,
            attDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT AVG(working_seconds) AS avg_sec
             FROM employee_attendance
             WHERE working_seconds IS NOT NULL AND working_seconds > 0
               AND ${attMonthCond.sql}`,
            attMonthCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(attendance_date, '%Y-%m-%d') AS dk,
                    SUM(CASE WHEN status IN ('present', 'half-day') THEN 1 ELSE 0 END) AS on_time,
                    SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) AS late_cnt
             FROM employee_attendance
             WHERE attendance_date >= DATE_SUB(${att7EndExpr}, INTERVAL 6 DAY)
               AND attendance_date <= ${att7EndExpr}
             GROUP BY dk`,
            att7Params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COALESCE(NULLIF(TRIM(e.department), ''), 'Unassigned') AS dept_name,
                    COUNT(DISTINCT e.employee_id) AS total_staff,
                    COUNT(DISTINCT CASE WHEN a.status IN ('present', 'late', 'half-day') THEN a.employee_id END) AS present_cnt
             FROM admin_employees e
             LEFT JOIN employee_attendance a ON a.employee_id = e.employee_id AND ${attDateCond.sql.replace(/attendance_date/g, "a.attendance_date")}
             WHERE ${ACTIVE_EMPLOYEE_SQL} AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             GROUP BY dept_name
             ORDER BY total_staff DESC
             LIMIT 6`,
            attDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT status, COUNT(*) AS c, COALESCE(SUM(amount), 0) AS total_amt
             FROM employee_expenses
             WHERE ${expDateCond.sql}
             GROUP BY status`,
            expDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(expense_date, '%Y-%m') AS ym,
                    COALESCE(SUM(amount), 0) AS claimed_amt,
                    COALESCE(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) AS approved_amt
             FROM employee_expenses
             WHERE ${expTrendCond.sql}
             GROUP BY ym`,
            expTrendCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT category, COUNT(*) AS c, COALESCE(SUM(amount), 0) AS total_amt
             FROM employee_expenses
             WHERE ${expDateCond.sql}
             GROUP BY category
             ORDER BY total_amt DESC
             LIMIT 4`,
            expDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS c, COALESCE(SUM(net_payable), 0) AS total_net
             FROM admin_payroll_payments
             WHERE payment_status = 'paid' AND ${payDateCond.sql}`,
            payDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT status, COUNT(*) AS c
             FROM admin_tasks
             WHERE ${taskDateCond.sql}
             GROUP BY status`,
            taskDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT priority, COUNT(*) AS c
             FROM admin_tasks
             WHERE ${taskDateCond.sql}
             GROUP BY priority`,
            taskDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total_cnt,
                    SUM(CASE WHEN LOWER(TRIM(status)) = 'completed' THEN 1 ELSE 0 END) AS completed_cnt
             FROM employee_work_entries
             WHERE ${workDateCond.sql}`,
            workDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT TRIM(ta.employee_id) AS employee_id,
                    COALESCE(NULLIF(TRIM(MAX(e.full_name)), ''), NULLIF(TRIM(MAX(ta.employee_name)), ''), TRIM(MAX(ta.employee_id))) AS emp_name,
                    MAX(e.profile_photo_url) AS profile_photo_url,
                    SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) AS completed_cnt,
                    SUM(CASE WHEN t.status != 'completed' THEN 1 ELSE 0 END) AS open_cnt
             FROM admin_task_assignees ta
             INNER JOIN admin_tasks t ON t.id = ta.task_id
             LEFT JOIN admin_employees e ON e.employee_id = ta.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             WHERE ${taskJoinDateCond.sql}
             GROUP BY TRIM(ta.employee_id)`,
            taskJoinDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT TRIM(w.employee_id) AS employee_id,
                    COALESCE(NULLIF(TRIM(MAX(e.full_name)), ''), NULLIF(TRIM(MAX(w.employee_name)), ''), TRIM(MAX(w.employee_id))) AS emp_name,
                    MAX(e.profile_photo_url) AS profile_photo_url,
                    COUNT(*) AS work_cnt
             FROM employee_work_entries w
             LEFT JOIN admin_employees e ON e.employee_id = w.employee_id AND (e.is_deleted = 0 OR e.is_deleted IS NULL)
             WHERE ${workJoinDateCond.sql}
             GROUP BY TRIM(w.employee_id)`,
            workJoinDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT status, COUNT(*) AS c
             FROM employee_leave_requests
             WHERE ${leaveDateCond.sql}
             GROUP BY status`,
            leaveDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(applied_on, '%Y-%m') AS ym,
                    SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_cnt,
                    SUM(CASE WHEN status IN ('pending', 'l1_approved') THEN 1 ELSE 0 END) AS pending_cnt
             FROM employee_leave_requests
             WHERE ${leaveTrendCond.sql}
             GROUP BY ym`,
            leaveTrendCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT policy_code, MAX(policy_name) AS policy_name, COUNT(*) AS req_cnt, COALESCE(SUM(days), 0) AS days_sum
             FROM employee_leave_requests
             WHERE ${leaveDateCond.sql}
             GROUP BY policy_code
             ORDER BY req_cnt DESC
             LIMIT 4`,
            leaveDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total_cnt,
                    SUM(CASE WHEN LOWER(TRIM(status)) = 'new' THEN 1 ELSE 0 END) AS new_cnt
             FROM contact_submissions
             WHERE ${createdDateCond.sql}`,
            createdDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total_cnt,
                    SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved_cnt,
                    COALESCE(SUM(proposed_amount), 0) AS total_val
             FROM admin_proposals
             WHERE ${createdDateCond.sql}`,
            createdDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total_cnt,
                    COALESCE(SUM(total_amount), 0) AS rev,
                    SUM(CASE WHEN LOWER(TRIM(order_status)) IN ('delivered', 'completed', 'confirmed') THEN 1 ELSE 0 END) AS completed_cnt
             FROM product_orders
             WHERE ${createdDateCond.sql}`,
            createdDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT (SELECT COUNT(*) FROM job_openings WHERE is_active = 1) AS active_jobs,
                    (SELECT COUNT(*) FROM job_applications WHERE ${createdDateCond.sql}) AS total_apps`,
            createdDateCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS c
             FROM contact_submissions
             WHERE ${createdTrendCond.sql}
             GROUP BY ym`,
            createdTrendCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS c
             FROM admin_proposals
             WHERE ${createdTrendCond.sql}
             GROUP BY ym`,
            createdTrendCond.params,
        ),
        pool.query<RowDataPacket[]>(
            `SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS c
             FROM product_orders
             WHERE ${createdTrendCond.sql}
             GROUP BY ym`,
            createdTrendCond.params,
        ),
    ]);

    const allEmployees = await pool.query<RowDataPacket[]>(
        `SELECT employee_status FROM admin_employees WHERE (is_deleted = 0 OR is_deleted IS NULL)`,
    );
    const employeeList = allEmployees[0] as RowDataPacket[];
    const employeeCount = employeeList.length;
    const activeEmployeeCount = employeeList.filter((row) => {
        const s = String(row.employee_status ?? "").trim().toLowerCase();
        return !s || s === "active";
    }).length;

    const recentEmployees: AdminDashboardRecentEmployee[] = (
        employeeRows[0] as RowDataPacket[]
    )
        .filter((row) => {
            const status = String(row.employee_status ?? "").trim().toLowerCase();
            return !status.includes("resign");
        })
        .slice(0, 5)
        .map((row) => {
            const fullName = String(row.full_name ?? "").trim() || "Employee";
            const status = String(row.employee_status ?? "").trim() || "Active";
            return {
                employeeId: String(row.employee_id ?? ""),
                fullName,
                designation: String(row.designation ?? "").trim() || "—",
                department: String(row.department ?? "").trim() || "—",
                status,
                initials: initialsFromName(fullName),
                profilePhotoUrl: typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "",
                href: "/admin-dashboard/employees",
            };
        });

    const deptRows = deptGroupRows[0] as RowDataPacket[];
    const departments: AdminDashboardDepartmentSlice[] = deptRows.map((row, index) => ({
        name: String(row.name),
        count: Number(row.count) || 0,
        color: DEPT_COLORS[index % DEPT_COLORS.length],
    }));

    type ActivityCandidate = AdminDashboardActivity & { sortTime: number };

    const activityCandidates: ActivityCandidate[] = [];

    for (const row of employeeRows[0] as RowDataPacket[]) {
        const created = row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? "");
        if (!created) continue;
        const name = String(row.full_name ?? "").trim() || "Employee";
        activityCandidates.push({
            action: `New employee added: ${name}`,
            time: created,
            timeLabel: relativeTimeLabel(created),
            type: "success",
            href: "/admin-dashboard/employees",
            sortTime: new Date(created).getTime() || 0,
        });
    }

    for (const row of recentLeaveRows[0] as RowDataPacket[]) {
        const applied = row.applied_on instanceof Date ? row.applied_on.toISOString() : String(row.applied_on ?? "");
        if (!applied) continue;
        const name = String(row.employee_name ?? "").trim() || "Employee";
        const status = String(row.status ?? "").replace(/_/g, " ");
        activityCandidates.push({
            action: `Leave request ${row.request_id}: ${name} — ${status}`,
            time: applied,
            timeLabel: relativeTimeLabel(applied),
            type: row.status === "rejected" ? "warning" : "info",
            href: "/admin-dashboard/leave-request",
            sortTime: new Date(applied).getTime() || 0,
        });
    }

    for (const row of recentExpenseRows[0] as RowDataPacket[]) {
        const created = row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? "");
        if (!created) continue;
        const name = String(row.employee_name ?? "").trim() || "Employee";
        const title = String(row.title ?? "").trim() || "Expense";
        activityCandidates.push({
            action: `Expense ${row.expense_id}: ${name} — ${title}`,
            time: created,
            timeLabel: relativeTimeLabel(created),
            type: row.status === "approved" ? "success" : row.status === "rejected" ? "warning" : "info",
            href: "/admin-dashboard/expense-management",
            sortTime: new Date(created).getTime() || 0,
        });
    }

    for (const row of recentNewsletterRows[0] as RowDataPacket[]) {
        const subscribed =
            row.subscribed_at instanceof Date ? row.subscribed_at.toISOString() : String(row.subscribed_at ?? "");
        if (!subscribed) continue;
        activityCandidates.push({
            action: `Newsletter signup: ${String(row.email ?? "")}`,
            time: subscribed,
            timeLabel: relativeTimeLabel(subscribed),
            type: "success",
            href: "/admin-dashboard/reports/newsletter",
            sortTime: new Date(subscribed).getTime() || 0,
        });
    }

    const recentActivity = activityCandidates
        .sort((a, b) => b.sortTime - a.sortTime)
        .slice(0, 8)
        .map(({ sortTime: _sortTime, ...item }) => item);

    const birthdayAlerts = await fetchAdminBirthdayAlerts();
    const birthdayCards = buildBirthdayWishCards(birthdayAlerts);
    const corporateEvents = await getUpcomingCorporateEventsAlerts();

    let amcAssetsActive = 0;
    let amcAssetsMaintenance = 0;
    let amcAssetsInactive = 0;
    for (const row of amcAssetsRows[0] as RowDataPacket[]) {
        const status = String(row.status ?? "").trim().toLowerCase();
        const cnt = Number(row.c) || 0;
        if (status === "maintenance") amcAssetsMaintenance += cnt;
        else if (status === "inactive") amcAssetsInactive += cnt;
        else amcAssetsActive += cnt;
    }
    const amcAssetsTotal = amcAssetsActive + amcAssetsMaintenance + amcAssetsInactive;

    const amcMonthMap = new Map<string, number>();
    for (const row of amcMonthlyRows[0] as RowDataPacket[]) {
        if (row.ym) amcMonthMap.set(String(row.ym), Number(row.c) || 0);
    }
    const wamcMonthMap = new Map<string, number>();
    for (const row of wamcMonthlyRows[0] as RowDataPacket[]) {
        if (row.ym) wamcMonthMap.set(String(row.ym), Number(row.c) || 0);
    }

    const monthlyTrend: AdminDashboardAmcMonthlyPoint[] = [];
    const now = new Date();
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

    for (let offset = clampedMonths; offset >= 0; offset -= 1) {
        const d = new Date(endMonthStart.getFullYear(), endMonthStart.getMonth() - offset, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const label = d.toLocaleDateString("en-IN", { month: "short" });
        monthlyTrend.push({
            monthKey: ym,
            label,
            amcCount: amcMonthMap.get(ym) ?? 0,
            wamcCount: wamcMonthMap.get(ym) ?? 0,
        });
    }

    const engineerMap = new Map<string, AdminDashboardAmcEngineerPoint>();
    for (const row of amcEngineerRows[0] as RowDataPacket[]) {
        const empId = String(row.employee_id ?? "").trim() || "unknown";
        const name = String(row.engineer_name ?? "").trim() || empId;
        const photo = typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "";
        const cnt = Number(row.c) || 0;
        const existing = engineerMap.get(empId);
        if (existing) {
            existing.amcCount += cnt;
            existing.totalCount += cnt;
            if (!existing.profilePhotoUrl && photo) existing.profilePhotoUrl = photo;
        } else {
            engineerMap.set(empId, {
                employeeId: empId,
                name,
                profilePhotoUrl: photo,
                amcCount: cnt,
                wamcCount: 0,
                totalCount: cnt,
            });
        }
    }
    for (const row of wamcEngineerRows[0] as RowDataPacket[]) {
        const empId = String(row.employee_id ?? "").trim() || "unknown";
        const name = String(row.engineer_name ?? "").trim() || empId;
        const photo = typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "";
        const cnt = Number(row.c) || 0;
        const existing = engineerMap.get(empId);
        if (existing) {
            existing.wamcCount += cnt;
            existing.totalCount += cnt;
            if (!existing.profilePhotoUrl && photo) existing.profilePhotoUrl = photo;
            if (existing.name === existing.employeeId && name !== empId) {
                existing.name = name;
            }
        } else {
            engineerMap.set(empId, {
                employeeId: empId,
                name,
                profilePhotoUrl: photo,
                amcCount: 0,
                wamcCount: cnt,
                totalCount: cnt,
            });
        }
    }
    const engineerBreakdown = Array.from(engineerMap.values())
        .filter((e) => e.totalCount > 0)
        .sort((a, b) => b.totalCount - a.totalCount || a.name.localeCompare(b.name))
        .slice(0, 8);

    const amcAnalytics: AdminDashboardAmcAnalytics = {
        amcAssetsTotal,
        amcAssetsActive,
        amcAssetsMaintenance,
        amcAssetsInactive,
        wamcAssetsTotal: Number((wamcAssetsRows[0][0] as RowDataPacket)?.c) || 0,
        amcRecordsTotal: Number((amcRecordsTotalRows[0][0] as RowDataPacket)?.c) || 0,
        wamcRecordsTotal: Number((wamcRecordsTotalRows[0][0] as RowDataPacket)?.c) || 0,
        amcCompaniesTotal: Number((amcCompaniesRows[0][0] as RowDataPacket)?.c) || 0,
        monthlyTrend,
        engineerBreakdown,
    };

    // Attendance Analytics
    let todayPresent = 0;
    let todayLate = 0;
    let todayLeave = 0;
    for (const row of attendanceTodayRows[0] as RowDataPacket[]) {
        const s = String(row.status ?? "").trim().toLowerCase();
        const cnt = Number(row.c) || 0;
        if (s === "late") todayLate += cnt;
        else if (s === "leave") todayLeave += cnt;
        else if (s === "present" || s === "half-day") todayPresent += cnt;
    }
    const todayAbsent = Math.max(0, activeEmployeeCount - todayPresent - todayLate - todayLeave);
    const avgSec = Number((attendanceAvgHoursRows[0][0] as RowDataPacket)?.avg_sec) || 0;
    const avgWorkingHours = avgSec > 0 ? Math.round((avgSec / 3600) * 10) / 10 : 0;

    const att7Map = new Map<string, { onTime: number; late: number }>();
    for (const row of attendance7DaysRows[0] as RowDataPacket[]) {
        if (row.dk) {
            att7Map.set(String(row.dk), {
                onTime: Number(row.on_time) || 0,
                late: Number(row.late_cnt) || 0,
            });
        }
    }
    const trend7Days: AdminDashboardAttendanceAnalytics["trend7Days"] = [];
    const attEndRef = toDate ? new Date(`${toDate}T12:00:00`) : now;
    for (let offset = 6; offset >= 0; offset -= 1) {
        const d = new Date(attEndRef.getFullYear(), attEndRef.getMonth(), attEndRef.getDate() - offset);
        const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const label = d.toLocaleDateString("en-IN", { weekday: "short" });
        const hit = att7Map.get(dk);
        trend7Days.push({
            dateKey: dk,
            label,
            onTime: hit?.onTime ?? 0,
            late: hit?.late ?? 0,
        });
    }
    const departmentRates = (attendanceDeptRows[0] as RowDataPacket[]).map((row) => {
        const totalStaff = Number(row.total_staff) || 0;
        const presentCount = Number(row.present_cnt) || 0;
        return {
            name: String(row.dept_name ?? "Unassigned"),
            presentCount,
            totalStaff,
            ratePct: totalStaff > 0 ? Math.round((presentCount / totalStaff) * 100) : 0,
        };
    });
    const attendanceAnalytics: AdminDashboardAttendanceAnalytics = {
        todayPresent,
        todayLate,
        todayLeave,
        todayAbsent,
        avgWorkingHours,
        trend7Days,
        departmentRates,
    };

    // Expense & Payroll Analytics
    let claimedTotal = 0;
    let approvedTotal = 0;
    let rejectedTotal = 0;
    let pendingTotal = 0;
    let approvedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;
    for (const row of expenseStatusRows[0] as RowDataPacket[]) {
        const s = String(row.status ?? "").trim().toLowerCase();
        const cnt = Number(row.c) || 0;
        const amt = Number(row.total_amt) || 0;
        claimedTotal += amt;
        if (s === "approved") {
            approvedTotal += amt;
            approvedCount += cnt;
        } else if (s === "rejected") {
            rejectedTotal += amt;
            rejectedCount += cnt;
        } else if (s === "pending") {
            pendingTotal += amt;
            pendingCount += cnt;
        }
    }
    const expMonthMap = new Map<string, { claimed: number; approved: number }>();
    for (const row of expenseMonthlyRows[0] as RowDataPacket[]) {
        if (row.ym) {
            expMonthMap.set(String(row.ym), {
                claimed: Math.round(Number(row.claimed_amt) || 0),
                approved: Math.round(Number(row.approved_amt) || 0),
            });
        }
    }
    const expenseMonthlyTrend = monthlyTrend.map((m) => ({
        monthKey: m.monthKey,
        label: m.label,
        claimed: expMonthMap.get(m.monthKey)?.claimed ?? 0,
        approved: expMonthMap.get(m.monthKey)?.approved ?? 0,
    }));
    const topCategories = (expenseCatRows[0] as RowDataPacket[]).map((row) => ({
        category: String(row.category ?? "Other"),
        amount: Math.round(Number(row.total_amt) || 0),
        count: Number(row.c) || 0,
    }));
    const expensePayrollAnalytics: AdminDashboardExpensePayrollAnalytics = {
        claimedTotal: Math.round(claimedTotal),
        approvedTotal: Math.round(approvedTotal),
        rejectedTotal: Math.round(rejectedTotal),
        pendingTotal: Math.round(pendingTotal),
        approvedCount,
        pendingCount,
        rejectedCount,
        payrollPaidTotal: Math.round(Number((payrollSummaryRows[0][0] as RowDataPacket)?.total_net) || 0),
        payrollCount: Number((payrollSummaryRows[0][0] as RowDataPacket)?.c) || 0,
        monthlyTrend: expenseMonthlyTrend,
        topCategories,
    };

    // Task & Field Work Analytics
    let pendingTasks = 0;
    let inProgressTasks = 0;
    let completedTasks = 0;
    let overdueTasks = 0;
    for (const row of taskStatusRows[0] as RowDataPacket[]) {
        const s = String(row.status ?? "").trim().toLowerCase();
        const cnt = Number(row.c) || 0;
        if (s === "completed") completedTasks += cnt;
        else if (s === "in-progress") inProgressTasks += cnt;
        else if (s === "overdue") overdueTasks += cnt;
        else pendingTasks += cnt;
    }
    let highPriority = 0;
    let mediumPriority = 0;
    let lowPriority = 0;
    for (const row of taskPriorityRows[0] as RowDataPacket[]) {
        const p = String(row.priority ?? "").trim().toLowerCase();
        const cnt = Number(row.c) || 0;
        if (p === "high") highPriority += cnt;
        else if (p === "low") lowPriority += cnt;
        else mediumPriority += cnt;
    }
    const prodMap = new Map<
        string,
        {
            employeeId: string;
            name: string;
            profilePhotoUrl?: string;
            tasksCompleted: number;
            tasksOpen: number;
            workEntries: number;
        }
    >();
    for (const row of taskAssigneeProdRows[0] as RowDataPacket[]) {
        const empId = String(row.employee_id ?? "").trim() || "unknown";
        const name = String(row.emp_name ?? "").trim() || empId;
        const photo = typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "";
        prodMap.set(empId, {
            employeeId: empId,
            name,
            profilePhotoUrl: photo,
            tasksCompleted: Number(row.completed_cnt) || 0,
            tasksOpen: Number(row.open_cnt) || 0,
            workEntries: 0,
        });
    }
    for (const row of workProdRows[0] as RowDataPacket[]) {
        const empId = String(row.employee_id ?? "").trim() || "unknown";
        const name = String(row.emp_name ?? "").trim() || empId;
        const photo = typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "";
        const cnt = Number(row.work_cnt) || 0;
        const existing = prodMap.get(empId);
        if (existing) {
            existing.workEntries += cnt;
            if (!existing.profilePhotoUrl && photo) existing.profilePhotoUrl = photo;
        } else {
            prodMap.set(empId, {
                employeeId: empId,
                name,
                profilePhotoUrl: photo,
                tasksCompleted: 0,
                tasksOpen: 0,
                workEntries: cnt,
            });
        }
    }
    const employeeProductivity = Array.from(prodMap.values())
        .sort((a, b) => b.tasksCompleted + b.workEntries - (a.tasksCompleted + a.workEntries))
        .slice(0, 6);

    const taskWorkAnalytics: AdminDashboardTaskWorkAnalytics = {
        totalTasks: pendingTasks + inProgressTasks + completedTasks + overdueTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
        highPriority,
        mediumPriority,
        lowPriority,
        workEntriesTotal: Number((workEntriesRows[0][0] as RowDataPacket)?.total_cnt) || 0,
        workEntriesCompleted: Number((workEntriesRows[0][0] as RowDataPacket)?.completed_cnt) || 0,
        employeeProductivity,
    };

    // Leave Analytics
    let leaveApproved = 0;
    let leavePending = 0;
    let leaveRejected = 0;
    let leaveTotal = 0;
    for (const row of leaveStatusRows[0] as RowDataPacket[]) {
        const s = String(row.status ?? "").trim().toLowerCase();
        const cnt = Number(row.c) || 0;
        leaveTotal += cnt;
        if (s === "approved") leaveApproved += cnt;
        else if (s === "pending" || s === "l1_approved") leavePending += cnt;
        else if (s === "rejected") leaveRejected += cnt;
    }
    const leaveMonthMap = new Map<string, { approved: number; pending: number }>();
    for (const row of leaveMonthlyRows[0] as RowDataPacket[]) {
        if (row.ym) {
            leaveMonthMap.set(String(row.ym), {
                approved: Number(row.approved_cnt) || 0,
                pending: Number(row.pending_cnt) || 0,
            });
        }
    }
    const leaveAnalytics: AdminDashboardLeaveAnalytics = {
        totalRequests: leaveTotal,
        approvedCount: leaveApproved,
        pendingCount: leavePending,
        rejectedCount: leaveRejected,
        monthlyTrend: monthlyTrend.map((m) => ({
            monthKey: m.monthKey,
            label: m.label,
            approved: leaveMonthMap.get(m.monthKey)?.approved ?? 0,
            pending: leaveMonthMap.get(m.monthKey)?.pending ?? 0,
        })),
        byPolicy: (leavePolicyRows[0] as RowDataPacket[]).map((row) => ({
            code: String(row.policy_code ?? "LV"),
            name: String(row.policy_name ?? "Leave"),
            requests: Number(row.req_cnt) || 0,
            days: Number(row.days_sum) || 0,
        })),
    };

    // Pipeline Analytics (Leads, Proposals, Orders, Careers)
    const leadsMonthMap = new Map<string, number>();
    for (const row of leadsMonthlyRows[0] as RowDataPacket[]) {
        if (row.ym) leadsMonthMap.set(String(row.ym), Number(row.c) || 0);
    }
    const propMonthMap = new Map<string, number>();
    for (const row of proposalsMonthlyRows[0] as RowDataPacket[]) {
        if (row.ym) propMonthMap.set(String(row.ym), Number(row.c) || 0);
    }
    const ordMonthMap = new Map<string, number>();
    for (const row of ordersMonthlyRows[0] as RowDataPacket[]) {
        if (row.ym) ordMonthMap.set(String(row.ym), Number(row.c) || 0);
    }
    const pipelineAnalytics: AdminDashboardPipelineAnalytics = {
        leadsTotal: Number((leadsSummaryRows[0][0] as RowDataPacket)?.total_cnt) || 0,
        leadsNew: Number((leadsSummaryRows[0][0] as RowDataPacket)?.new_cnt) || 0,
        proposalsTotal: Number((proposalsSummaryRows[0][0] as RowDataPacket)?.total_cnt) || 0,
        proposalsApproved: Number((proposalsSummaryRows[0][0] as RowDataPacket)?.approved_cnt) || 0,
        proposalsValue: Math.round(Number((proposalsSummaryRows[0][0] as RowDataPacket)?.total_val) || 0),
        ordersTotal: Number((ordersSummaryRows[0][0] as RowDataPacket)?.total_cnt) || 0,
        ordersRevenue: Math.round(Number((ordersSummaryRows[0][0] as RowDataPacket)?.rev) || 0),
        ordersCompleted: Number((ordersSummaryRows[0][0] as RowDataPacket)?.completed_cnt) || 0,
        jobOpeningsActive: Number((careersSummaryRows[0][0] as RowDataPacket)?.active_jobs) || 0,
        jobApplicationsTotal: Number((careersSummaryRows[0][0] as RowDataPacket)?.total_apps) || 0,
        monthlyTrend: monthlyTrend.map((m) => ({
            monthKey: m.monthKey,
            label: m.label,
            leads: leadsMonthMap.get(m.monthKey) ?? 0,
            proposals: propMonthMap.get(m.monthKey) ?? 0,
            orders: ordMonthMap.get(m.monthKey) ?? 0,
        })),
    };

    return {
        appliedDateRange: { from: fromDate, to: toDate },
        stats: {
            portalAccessCount: Number((portalRows[0][0] as RowDataPacket)?.c) || 0,
            employeeCount,
            activeEmployeeCount,
            departmentCount: Number((departmentCountRows[0][0] as RowDataPacket)?.c) || 0,
            birthdaysThisMonth: birthdayCards.length,
            pendingLeaveCount: Number((leavePendingRows[0][0] as RowDataPacket)?.c) || 0,
            pendingExpenseCount: Number((expensePendingRows[0][0] as RowDataPacket)?.c) || 0,
            newsletterSubscribers: Number((newsletterRows[0][0] as RowDataPacket)?.c) || 0,
            corporateEventsCount: corporateEvents.length,
        },
        recentEmployees,
        departments,
        recentActivity,
        birthdayCards,
        corporateEvents,
        amcAnalytics,
        attendanceAnalytics,
        expensePayrollAnalytics,
        taskWorkAnalytics,
        leaveAnalytics,
        pipelineAnalytics,
    };
}

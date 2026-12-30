import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { ensureAdminEmployeesTable } from "@/lib/adminEmployees";
import { adminUpdateEmployeeAttendanceRecord } from "@/lib/adminAttendance";
import { IST_TIMEZONE, todayDateOnly, toDateOnlyString } from "@/lib/dateOnly";

const TABLE = "employee_attendance_regularizations";

export type RegularizationStatus = "pending" | "approved" | "rejected";

export type AttendanceRegularizationApi = {
    id: number;
    employeeId: string;
    employeeName: string;
    department: string;
    profilePhotoUrl: string;
    attendanceDate: string;
    requestedCheckIn: string;
    requestedCheckOut: string;
    reason: string;
    status: RegularizationStatus;
    adminNote: string;
    reviewedBy: string;
    reviewedAt: string | null;
    createdAt: string;
};

type RegularizationRow = RowDataPacket & {
    id: number;
    employee_id: string;
    full_name?: string | null;
    department?: string | null;
    profile_photo_url?: string | null;
    attendance_date: Date | string;
    requested_check_in: string | null;
    requested_check_out: string | null;
    reason: string;
    status: RegularizationStatus;
    admin_note: string | null;
    reviewed_by: string | null;
    reviewed_at: Date | string | null;
    created_at: Date | string;
};

let ensurePromise: Promise<void> | null = null;

export async function ensureAttendanceRegularizationsTable() {
    if (ensurePromise) return ensurePromise;
    ensurePromise = (async () => {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS ${TABLE} (
                id INT AUTO_INCREMENT PRIMARY KEY,
                employee_id VARCHAR(64) NOT NULL,
                attendance_date DATE NOT NULL,
                requested_check_in VARCHAR(16) NULL,
                requested_check_out VARCHAR(16) NULL,
                reason TEXT NOT NULL,
                status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
                admin_note TEXT NULL,
                reviewed_by VARCHAR(128) NULL,
                reviewed_at DATETIME NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_reg_emp_date (employee_id, attendance_date),
                INDEX idx_reg_status (status)
            )
        `);
    })().catch((err) => {
        ensurePromise = null;
        throw err;
    });
    return ensurePromise;
}

function mapRow(row: RegularizationRow): AttendanceRegularizationApi {
    return {
        id: row.id,
        employeeId: String(row.employee_id ?? "").trim(),
        employeeName: String(row.full_name ?? "").trim() || String(row.employee_id ?? "").trim(),
        department: String(row.department ?? "").trim(),
        profilePhotoUrl: typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "",
        attendanceDate: toDateOnlyString(row.attendance_date),
        requestedCheckIn: String(row.requested_check_in ?? "").trim(),
        requestedCheckOut: String(row.requested_check_out ?? "").trim(),
        reason: String(row.reason ?? "").trim(),
        status: row.status,
        adminNote: String(row.admin_note ?? "").trim(),
        reviewedBy: String(row.reviewed_by ?? "").trim(),
        reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : "",
    };
}

function isValidTimeHHMM(val: string): boolean {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(val);
}

export async function submitRegularizationRequest(
    employeeId: string,
    input: {
        attendanceDate: string;
        checkInTime?: string;
        checkOutTime?: string;
        reason: string;
    },
): Promise<AttendanceRegularizationApi> {
    await ensureAttendanceRegularizationsTable();

    const empId = employeeId.trim().toUpperCase();
    const dateIso = toDateOnlyString(input.attendanceDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
        throw new Error("Please select a valid attendance date.");
    }
    const today = todayDateOnly(IST_TIMEZONE);
    if (dateIso > today) {
        throw new Error("Cannot submit regularization for a future date.");
    }

    const checkIn = (input.checkInTime ?? "").trim();
    const checkOut = (input.checkOutTime ?? "").trim();
    if (!checkIn && !checkOut) {
        throw new Error("Provide at least Check-In or Check-Out time.");
    }
    if (checkIn && !isValidTimeHHMM(checkIn)) {
        throw new Error("Invalid Check-In time format (HH:MM).");
    }
    if (checkOut && !isValidTimeHHMM(checkOut)) {
        throw new Error("Invalid Check-Out time format (HH:MM).");
    }

    const reason = (input.reason ?? "").trim();
    if (reason.length < 3) {
        throw new Error("Please enter a valid reason (at least 3 characters).");
    }

    const [dupRows] = await pool.query<RowDataPacket[]>(
        `SELECT id FROM ${TABLE} WHERE employee_id = ? AND attendance_date = ? AND status = 'pending' LIMIT 1`,
        [empId, dateIso],
    );
    if (dupRows[0]) {
        throw new Error("A pending regularization request already exists for this date.");
    }

    const [res] = await pool.query<ResultSetHeader>(
        `INSERT INTO ${TABLE} (employee_id, attendance_date, requested_check_in, requested_check_out, reason, status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [empId, dateIso, checkIn || null, checkOut || null, reason],
    );

    const [rows] = await pool.query<RegularizationRow[]>(
        `SELECT * FROM ${TABLE} WHERE id = ? LIMIT 1`,
        [res.insertId],
    );
    return mapRow(rows[0]);
}

export async function listEmployeeRegularizations(
    employeeId: string,
): Promise<AttendanceRegularizationApi[]> {
    await ensureAttendanceRegularizationsTable();
    const [rows] = await pool.query<RegularizationRow[]>(
        `SELECT * FROM ${TABLE} WHERE employee_id = ? ORDER BY created_at DESC LIMIT 30`,
        [employeeId.trim().toUpperCase()],
    );
    return rows.map(mapRow);
}

export async function listAdminRegularizations(
    statusFilter?: string,
): Promise<AttendanceRegularizationApi[]> {
    await ensureAdminEmployeesTable();
    await ensureAttendanceRegularizationsTable();

    const filter =
        statusFilter === "pending" || statusFilter === "approved" || statusFilter === "rejected"
            ? statusFilter
            : "";

    const [rows] = await pool.query<RegularizationRow[]>(
        `SELECT r.*, e.full_name, e.department, e.profile_photo_url
         FROM ${TABLE} r
         LEFT JOIN admin_employees e ON e.employee_id = r.employee_id
         ${filter ? "WHERE r.status = ?" : ""}
         ORDER BY FIELD(r.status, 'pending', 'approved', 'rejected'), r.created_at DESC
         LIMIT 100`,
        filter ? [filter] : [],
    );
    return rows.map(mapRow);
}

export async function reviewRegularizationRequest(
    id: number,
    input: {
        action: "approve" | "reject";
        adminNote?: string;
        reviewedBy: string;
    },
): Promise<AttendanceRegularizationApi> {
    await ensureAttendanceRegularizationsTable();

    const [rows] = await pool.query<RegularizationRow[]>(
        `SELECT * FROM ${TABLE} WHERE id = ? LIMIT 1`,
        [id],
    );
    const req = rows[0];
    if (!req) {
        throw new Error("Regularization request not found.");
    }
    if (req.status !== "pending") {
        throw new Error(`Request is already ${req.status}.`);
    }

    const dateIso = toDateOnlyString(req.attendance_date);
    const adminNote = (input.adminNote ?? "").trim();

    if (input.action === "approve") {
        await adminUpdateEmployeeAttendanceRecord(req.employee_id, dateIso, {
            checkInTime: req.requested_check_in ?? undefined,
            checkOutTime: req.requested_check_out ?? undefined,
            note: adminNote
                ? `Regularized: ${req.reason} (${adminNote})`
                : `Regularized: ${req.reason}`,
        });
    }

    const nextStatus: RegularizationStatus = input.action === "approve" ? "approved" : "rejected";
    await pool.query(
        `UPDATE ${TABLE}
         SET status = ?, admin_note = ?, reviewed_by = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [nextStatus, adminNote || null, input.reviewedBy, id],
    );

    const [updated] = await pool.query<RegularizationRow[]>(
        `SELECT r.*, e.full_name, e.department, e.profile_photo_url
         FROM ${TABLE} r
         LEFT JOIN admin_employees e ON e.employee_id = r.employee_id
         WHERE r.id = ? LIMIT 1`,
        [id],
    );
    return mapRow(updated[0]);
}

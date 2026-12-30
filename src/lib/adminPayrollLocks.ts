import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";

const LOCKS_TABLE = "admin_payroll_locks";
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

let ensureLockPromise: Promise<void> | null = null;

export async function ensurePayrollLocksTable() {
    if (ensureLockPromise) return ensureLockPromise;
    ensureLockPromise = (async () => {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS ${LOCKS_TABLE} (
                payroll_month VARCHAR(7) PRIMARY KEY,
                is_locked TINYINT(1) NOT NULL DEFAULT 1,
                locked_by VARCHAR(128) NULL,
                locked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    })().catch((err) => {
        ensureLockPromise = null;
        throw err;
    });
    return ensureLockPromise;
}

export async function isPayrollMonthLocked(payrollMonth: string): Promise<boolean> {
    const month = payrollMonth.trim();
    if (!MONTH_PATTERN.test(month)) return false;
    await ensurePayrollLocksTable();
    const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT is_locked FROM ${LOCKS_TABLE} WHERE payroll_month = ? LIMIT 1`,
        [month],
    );
    return Number(rows[0]?.is_locked ?? 0) === 1;
}

export async function setPayrollMonthLock(
    payrollMonth: string,
    locked: boolean,
    lockedBy: string,
): Promise<boolean> {
    const month = payrollMonth.trim();
    if (!MONTH_PATTERN.test(month)) {
        throw new Error("Invalid payroll month (YYYY-MM)");
    }
    await ensurePayrollLocksTable();
    await pool.query(
        `INSERT INTO ${LOCKS_TABLE} (payroll_month, is_locked, locked_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE is_locked = VALUES(is_locked), locked_by = VALUES(locked_by)`,
        [month, locked ? 1 : 0, lockedBy || "Administrator"],
    );
    return locked;
}

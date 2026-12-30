import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import {
    isPayrollMonthLocked,
    setPayrollMonthLock,
} from "@/lib/adminPayrollLocks";

export async function GET(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const payrollMonth = (searchParams.get("payroll_month") ?? "").trim();
        const locked = await isPayrollMonthLocked(payrollMonth);
        return NextResponse.json({ payrollMonth, locked }, { headers: { "Cache-Control": "no-store" } });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to check lock status";
        return NextResponse.json({ message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const payrollMonth = typeof body.payroll_month === "string" ? body.payroll_month.trim() : "";
        const locked = Boolean(body.locked);
        const nextState = await setPayrollMonthLock(
            payrollMonth,
            locked,
            session.name || session.email || "Administrator",
        );
        return NextResponse.json({
            payrollMonth,
            locked: nextState,
            message: nextState
                ? `Payroll for ${payrollMonth} is now locked.`
                : `Payroll for ${payrollMonth} has been unlocked.`,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to update lock status";
        return NextResponse.json({ message }, { status: 400 });
    }
}

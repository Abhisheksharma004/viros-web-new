import { NextResponse } from "next/server";
import { listPayrollPayments } from "@/lib/adminPayroll";
import { getEmployeeSession } from "@/lib/employeeSession";

export async function GET() {
    try {
        const session = await getEmployeeSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const payments = await listPayrollPayments({
            employeeId: session.employeeId,
            limit: 120,
        });

        let totalNetPaid = 0;
        let totalGrossEarned = 0;
        let totalDeductions = 0;

        for (const p of payments) {
            totalNetPaid += Number(p.net_payable) || 0;
            totalGrossEarned += Number(p.earned_gross) || 0;
            totalDeductions +=
                (Number(p.pf) || 0) +
                (Number(p.esi) || 0) +
                (Number(p.tds) || 0) +
                (Number(p.leave_deduction) || 0) +
                (Number(p.absent_deduction) || 0) +
                (Number(p.advance_deduction) || 0);
        }

        return NextResponse.json({
            payments,
            summary: {
                slipsCount: payments.length,
                totalNetPaid: Math.round(totalNetPaid * 100) / 100,
                totalGrossEarned: Math.round(totalGrossEarned * 100) / 100,
                totalDeductions: Math.round(totalDeductions * 100) / 100,
                latestMonth: payments[0]?.payroll_month ?? null,
            },
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Error fetching employee payroll:", error);
        return NextResponse.json(
            { message: "Failed to load payroll records", error: message },
            { status: 500 },
        );
    }
}

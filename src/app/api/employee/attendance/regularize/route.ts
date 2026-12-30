import { NextResponse } from "next/server";
import { getEmployeeSession } from "@/lib/employeeSession";
import {
    listEmployeeRegularizations,
    submitRegularizationRequest,
} from "@/lib/attendanceRegularization";

export async function GET() {
    try {
        const session = await getEmployeeSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const requests = await listEmployeeRegularizations(session.employeeId);
        return NextResponse.json({ requests });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to load requests";
        return NextResponse.json({ message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await getEmployeeSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const created = await submitRegularizationRequest(session.employeeId, {
            attendanceDate: typeof body.attendanceDate === "string" ? body.attendanceDate : "",
            checkInTime: typeof body.checkInTime === "string" ? body.checkInTime : "",
            checkOutTime: typeof body.checkOutTime === "string" ? body.checkOutTime : "",
            reason: typeof body.reason === "string" ? body.reason : "",
        });
        return NextResponse.json({ message: "Regularization request submitted", request: created }, { status: 201 });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to submit request";
        return NextResponse.json({ message }, { status: 400 });
    }
}

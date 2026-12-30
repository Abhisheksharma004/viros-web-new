import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import {
    listAdminRegularizations,
    reviewRegularizationRequest,
} from "@/lib/attendanceRegularization";

export async function GET(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status") ?? "";
        const requests = await listAdminRegularizations(status);
        return NextResponse.json({ requests });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to load regularization requests";
        return NextResponse.json({ message }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const id = Number(body.id);
        const action = body.action === "approve" ? "approve" : body.action === "reject" ? "reject" : null;
        if (!Number.isFinite(id) || id < 1 || !action) {
            return NextResponse.json({ message: "Invalid regularization review payload" }, { status: 400 });
        }

        const updated = await reviewRegularizationRequest(id, {
            action,
            adminNote: typeof body.adminNote === "string" ? body.adminNote : "",
            reviewedBy: session.name || session.email || "Administrator",
        });
        return NextResponse.json({
            message: action === "approve" ? "Regularization approved and attendance updated" : "Regularization rejected",
            request: updated,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to review request";
        return NextResponse.json({ message }, { status: 400 });
    }
}

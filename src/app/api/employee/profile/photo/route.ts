import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { ensureAdminEmployeesTable } from "@/lib/adminEmployees";
import { getEmployeeSession } from "@/lib/employeeSession";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: Request) {
    try {
        const session = await getEmployeeSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const formData = await request.formData();
        const file = formData.get("file");

        if (!(file instanceof File)) {
            return NextResponse.json({ message: "Please select an image file" }, { status: 400 });
        }

        if (!ALLOWED_MIME_TYPES.has(file.type)) {
            return NextResponse.json(
                { message: "Only JPG, PNG, or WebP images are allowed" },
                { status: 400 },
            );
        }

        if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
            return NextResponse.json(
                { message: "Image must be smaller than 2 MB" },
                { status: 400 },
            );
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const profilePhotoUrl = `data:${file.type};base64,${buffer.toString("base64")}`;

        await ensureAdminEmployeesTable();

        const [existing] = await pool.query<RowDataPacket[]>(
            "SELECT id FROM admin_employees WHERE employee_id = ? LIMIT 1",
            [session.employeeId],
        );

        if (existing[0]) {
            await pool.query(
                "UPDATE admin_employees SET profile_photo_url = ? WHERE employee_id = ?",
                [profilePhotoUrl, session.employeeId],
            );
        } else {
            await pool.query(
                `INSERT INTO admin_employees (employee_id, full_name, official_email, employee_status, profile_photo_url)
                 VALUES (?, ?, ?, 'Active', ?)`,
                [
                    session.employeeId,
                    session.name || session.employeeId,
                    session.email || null,
                    profilePhotoUrl,
                ],
            );
        }

        return NextResponse.json({
            message: "Profile photo updated successfully",
            profilePhotoUrl,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Error uploading employee profile photo:", error);
        return NextResponse.json(
            { message: "Failed to upload profile photo", error: message },
            { status: 500 },
        );
    }
}

export async function DELETE() {
    try {
        const session = await getEmployeeSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        await ensureAdminEmployeesTable();

        await pool.query(
            "UPDATE admin_employees SET profile_photo_url = NULL WHERE employee_id = ?",
            [session.employeeId],
        );

        return NextResponse.json({
            message: "Profile photo removed",
            profilePhotoUrl: "",
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Error removing employee profile photo:", error);
        return NextResponse.json(
            { message: "Failed to remove profile photo", error: message },
            { status: 500 },
        );
    }
}

import type { ResultSetHeader } from "mysql2";
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { ensureAdminEmployeesTable } from "@/lib/adminEmployees";
import { getAdminSession } from "@/lib/adminSession";

type Ctx = { params: Promise<{ id: string }> };

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: Request, { params }: Ctx) {
    try {
        const adminSession = await getAdminSession();
        if (!adminSession) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { id: idParam } = await params;
        const id = Number(idParam);
        if (!Number.isFinite(id) || id < 1) {
            return NextResponse.json({ message: "Invalid employee id" }, { status: 400 });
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

        const [result] = await pool.query<ResultSetHeader>(
            "UPDATE admin_employees SET profile_photo_url = ? WHERE id = ?",
            [profilePhotoUrl, id],
        );

        if (result.affectedRows === 0) {
            return NextResponse.json({ message: "Employee not found" }, { status: 404 });
        }

        return NextResponse.json({
            message: "Employee profile photo updated",
            profilePhotoUrl,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Error uploading employee photo (admin):", error);
        return NextResponse.json(
            { message: "Failed to upload employee photo", error: message },
            { status: 500 },
        );
    }
}

export async function DELETE(_request: Request, { params }: Ctx) {
    try {
        const adminSession = await getAdminSession();
        if (!adminSession) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { id: idParam } = await params;
        const id = Number(idParam);
        if (!Number.isFinite(id) || id < 1) {
            return NextResponse.json({ message: "Invalid employee id" }, { status: 400 });
        }

        await ensureAdminEmployeesTable();

        const [result] = await pool.query<ResultSetHeader>(
            "UPDATE admin_employees SET profile_photo_url = NULL WHERE id = ?",
            [id],
        );

        if (result.affectedRows === 0) {
            return NextResponse.json({ message: "Employee not found" }, { status: 404 });
        }

        return NextResponse.json({
            message: "Employee profile photo removed",
            profilePhotoUrl: "",
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Error removing employee photo (admin):", error);
        return NextResponse.json(
            { message: "Failed to remove employee photo", error: message },
            { status: 500 },
        );
    }
}

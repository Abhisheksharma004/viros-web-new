import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import {
    addDailyThought,
    deleteDailyThought,
    getDailyThought,
    listAllDailyThoughts,
    updateDailyThought,
} from "@/lib/dailyThoughts";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const includeAll = searchParams.get("all") === "1";

        if (includeAll) {
            const session = await getAdminSession();
            if (!session) {
                return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
            }
            const [thought, thoughts] = await Promise.all([
                getDailyThought(),
                listAllDailyThoughts(),
            ]);
            return NextResponse.json(
                { thought, thoughts },
                { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" } },
            );
        }

        const thought = await getDailyThought();
        return NextResponse.json(
            { thought },
            { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" } },
        );
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to load daily thought";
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
        const created = await addDailyThought({
            quote: typeof body.quote === "string" ? body.quote : "",
            author: typeof body.author === "string" ? body.author : "",
            category: typeof body.category === "string" ? body.category : "",
            pinnedDate: typeof body.pinnedDate === "string" ? body.pinnedDate : null,
        });
        return NextResponse.json({ message: "Daily thought saved", thought: created }, { status: 201 });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to save thought";
        return NextResponse.json({ message }, { status: 400 });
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
        if (!Number.isFinite(id) || id < 1) {
            return NextResponse.json({ message: "Invalid thought id" }, { status: 400 });
        }
        await updateDailyThought(id, {
            isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
            pinnedDate: body.pinnedDate === null || typeof body.pinnedDate === "string" ? body.pinnedDate : undefined,
        });
        return NextResponse.json({ message: "Thought updated" });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to update thought";
        return NextResponse.json({ message }, { status: 400 });
    }
}

export async function DELETE(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const id = Number(searchParams.get("id"));
        if (!Number.isFinite(id) || id < 1) {
            return NextResponse.json({ message: "Invalid thought id" }, { status: 400 });
        }
        await deleteDailyThought(id);
        return NextResponse.json({ message: "Thought deleted" });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to delete thought";
        return NextResponse.json({ message }, { status: 500 });
    }
}

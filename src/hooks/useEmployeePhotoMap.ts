"use client";

import { useEffect, useState } from "react";

type EmployeeApiLite = {
    employee_id?: string;
    profile_photo_url?: string | null;
};

/** Fetches employee_id -> profile_photo_url map for Admin HRMS tables. */
export function useEmployeePhotoMap(): Record<string, string> {
    const [photoMap, setPhotoMap] = useState<Record<string, string>>({});

    useEffect(() => {
        let active = true;

        const load = async () => {
            try {
                const res = await fetch("/api/admin/employees", { cache: "no-store" });
                if (!res.ok || !active) return;
                const rows = (await res.json()) as EmployeeApiLite[];
                if (!Array.isArray(rows) || !active) return;

                const next: Record<string, string> = {};
                for (const row of rows) {
                    const id = typeof row.employee_id === "string" ? row.employee_id.trim() : "";
                    const url = typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "";
                    if (id && url) next[id] = url;
                }
                setPhotoMap(next);
            } catch {
                // Non-critical visual enhancement
            }
        };

        void load();
        return () => {
            active = false;
        };
    }, []);

    return photoMap;
}

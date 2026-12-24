import type { Metadata } from "next";
import pool from "@/lib/db";
import PartnerSolutionsClient from "@/components/PartnerSolutionsClient";

export const metadata: Metadata = {
    title: "Solution Partner | Cisco, Veeam, Inflow, Dell & AIDC Partners",
    description:
        "Explore VIROS authorized partner solutions including Cisco networking & security, Veeam backup & recovery, Inflow Technologies, Dell PowerEdge servers & workstations, and Zebra/Honeywell AIDC hardware.",
};

async function getPartnerLogos() {
    try {
        const [rows]: any = await pool.query(
            "SELECT name, logo_url FROM partners WHERE is_active = TRUE ORDER BY display_order ASC"
        );
        if (!Array.isArray(rows)) return [];
        return rows.map((r: any) => ({
            name: String(r.name || ""),
            logo_url: String(r.logo_url || ""),
        }));
    } catch {
        return [];
    }
}

async function getAidcProductImages() {
    try {
        const [rows]: any = await pool.query(
            "SELECT name, category, image_url FROM products WHERE image_url IS NOT NULL AND image_url != '' ORDER BY is_featured DESC, id DESC LIMIT 12"
        );
        if (!Array.isArray(rows)) return [];
        return rows
            .map((r: any) => {
                const raw = String(r.image_url || "");
                let img = raw.trim();
                if (raw.startsWith("[")) {
                    try {
                        const parsed = JSON.parse(raw);
                        if (Array.isArray(parsed) && parsed[0]) img = String(parsed[0]).trim();
                    } catch {
                        // ignore
                    }
                } else if (raw.includes(",")) {
                    img = raw.split(",")[0].trim();
                }
                return {
                    name: String(r.name || ""),
                    category: String(r.category || ""),
                    image_url: img,
                };
            })
            .filter((item) => item.image_url);
    } catch {
        return [];
    }
}

export default async function PartnerSolutionsPage() {
    const [dbPartners, dbProducts] = await Promise.all([
        getPartnerLogos(),
        getAidcProductImages(),
    ]);

    return (
        <PartnerSolutionsClient
            dbPartners={dbPartners}
            dbProducts={dbProducts}
        />
    );
}

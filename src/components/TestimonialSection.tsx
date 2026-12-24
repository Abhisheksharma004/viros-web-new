import pool from "@/lib/db";
import TestimonialSpotlightClient from "./TestimonialSpotlightClient";

const fallbackTestimonials = [
    {
        id: 1,
        name: "Operations Director",
        role: "Supply Chain & Logistics",
        company: "Enterprise Manufacturing Partner",
        content:
            "VIROS streamlined our warehouse labeling and barcode scanning across multiple facilities with genuine Zebra hardware and responsive AMC support.",
        rating: 5,
    },
    {
        id: 2,
        name: "IT & Infrastructure Head",
        role: "Warehouse Automation",
        company: "Distribution & Retail Network",
        content:
            "From industrial thermal printers to custom ribbons and ERP integration, their engineering team delivered zero-downtime deployment.",
        rating: 5,
    },
];

async function getTestimonials() {
    try {
        const [rows]: any = await pool.query(
            "SELECT id, name, role, company, content, rating FROM testimonials WHERE status = 'Approved' ORDER BY display_order ASC"
        );
        if (!Array.isArray(rows) || rows.length === 0) return [];
        return rows.map((r: any) => ({
            id: Number(r.id),
            name: String(r.name || "Client"),
            role: String(r.role || ""),
            company: String(r.company || ""),
            content: String(r.content || ""),
            rating: Number(r.rating) || 5,
        }));
    } catch (error) {
        if (process.env.NODE_ENV !== 'production' && error && typeof error === 'object' && 'code' in error && error.code !== 'ECONNREFUSED') {
            console.error('Error fetching testimonials:', error);
        }
        return [];
    }
}

export default async function TestimonialSection() {
    const dbTestimonials = await getTestimonials();
    const testimonials = dbTestimonials.length > 0 ? dbTestimonials : fallbackTestimonials;

    return <TestimonialSpotlightClient testimonials={testimonials} />;
}

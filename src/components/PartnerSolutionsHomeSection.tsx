import Image from "next/image";
import Link from "next/link";
import pool from "@/lib/db";
import { Network, HardDriveDownload, ShieldCheck, Server, Printer, ArrowRight } from "lucide-react";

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

const partnerHighlights = [
    {
        id: "cisco",
        name: "Cisco Systems",
        category: "Networking & Security",
        keywords: ["cisco"],
        summary: "Catalyst switches, Meraki cloud Wi-Fi, Firepower firewalls & SmartNet AMC.",
        icon: Network,
        color: "#049fd9",
    },
    {
        id: "veeam",
        name: "Veeam Software",
        category: "Backup & Recovery",
        keywords: ["veeam"],
        summary: "Veeam Data Platform, VM/server backup, M365 backup & ransomware recovery.",
        icon: HardDriveDownload,
        color: "#00b336",
    },
    {
        id: "inflow",
        name: "Inflow Technologies",
        category: "IT Security & Surveillance",
        keywords: ["inflow"],
        summary: "Next-gen firewalls, enterprise Wi-Fi, IP surveillance & access control.",
        icon: ShieldCheck,
        color: "#0078D4",
    },
    {
        id: "dell",
        name: "Dell Technologies",
        category: "Servers & Workstations",
        keywords: ["dell"],
        summary: "PowerEdge servers, Precision workstations, PowerStore storage & ProSupport.",
        icon: Server,
        color: "#007db8",
    },
    {
        id: "aidc",
        name: "Zebra, Honeywell, TSC & Sato",
        category: "AIDC & Barcode Hardware",
        keywords: ["zebra", "honeywell", "tsc", "sato"],
        summary: "Industrial barcode printers, 2D scanners, mobile computers & UHF RFID.",
        icon: Printer,
        color: "#04163b",
    },
];

export default async function PartnerSolutionsHomeSection() {
    const dbPartners = await getPartnerLogos();

    const findLogo = (keywords: string[]) => {
        return dbPartners.find((p) => {
            const lower = p.name.toLowerCase();
            return keywords.some((kw) => lower.includes(kw));
        });
    };

    return (
        <section id="partner-solutions" className="py-12 sm:py-20 lg:py-24 bg-[#F9F7F1] border-t border-gray-200/80 overflow-x-clip">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-8 sm:space-y-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div className="max-w-2xl space-y-2">
                        <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#0078D4]">
                            Authorized Partner Ecosystem
                        </span>
                        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                            Solution Partner
                        </h2>
                        <p className="text-sm sm:text-lg font-light text-[#424242]">
                            End-to-end sales, deployment, and AMC support across global IT &amp; AIDC OEMs.
                        </p>
                    </div>
                    <Link
                        href="/partner-solutions"
                        className="inline-flex w-full sm:w-auto justify-center items-center min-h-[44px] gap-2 px-5 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-xs sm:text-sm font-medium rounded-full transition-all self-start md:self-auto shrink-0"
                    >
                        <span>Explore all solution partners</span>
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>

                {/* Responsive Zero-Orphan Partner Grid: 1-Col App Cards on Mobile, 2+2+1 Full-Width on Tablet, 3+2 on Small Laptop, 5-Col Row on Wide Desktop */}
                <div className="grid grid-cols-1 sm:grid-cols-6 xl:grid-cols-5 gap-3.5 sm:gap-5">
                    {partnerHighlights.map((item, idx) => {
                        const Icon = item.icon;
                        const matched = findLogo(item.keywords);
                        const smSpan = idx === 4 ? "sm:col-span-6" : "sm:col-span-3";
                        const lgSpan = idx < 3 ? "lg:col-span-2" : "lg:col-span-3";
                        const isTabletBanner = idx === 4;

                        return (
                            <Link
                                key={item.id}
                                href="/partner-solutions"
                                className={`group bg-white rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 border border-gray-200/80 hover:border-[#0078D4]/50 hover:shadow-md active:scale-[0.98] transition-all duration-200 flex ${
                                    isTabletBanner
                                        ? "flex-col sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-stretch lg:justify-between"
                                        : "flex-col justify-between"
                                } gap-3.5 sm:gap-4 ${smSpan} ${lgSpan} xl:col-span-1`}
                            >
                                <div className={`space-y-3 sm:space-y-4 ${isTabletBanner ? "sm:max-w-xl lg:max-w-none" : ""}`}>
                                    {/* Logo or Brand Badge + Mobile Arrow */}
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="h-10 sm:h-12 flex items-center">
                                            {matched?.logo_url ? (
                                                <div className="relative w-28 h-9 sm:h-10">
                                                    <Image
                                                        src={matched.logo_url}
                                                        alt={item.name}
                                                        fill
                                                        className="object-contain object-left"
                                                    />
                                                </div>
                                            ) : (
                                                <div
                                                    className="h-9 sm:h-10 px-3 rounded-[10px] text-white inline-flex items-center gap-2 text-xs font-semibold tracking-tight"
                                                    style={{ backgroundColor: item.color }}
                                                >
                                                    <Icon className="w-4 h-4 stroke-[1.75]" />
                                                    <span>{item.name.split(" ")[0].toUpperCase()}</span>
                                                </div>
                                            )}
                                        </div>
                                        <span className="sm:hidden text-xs font-medium text-[#0078D4] inline-flex items-center gap-0.5 shrink-0">
                                            View <span aria-hidden="true">&rsaquo;</span>
                                        </span>
                                    </div>

                                    <div>
                                        <span className="text-[11px] font-medium uppercase tracking-wider text-[#0078D4] block mb-1">
                                            {item.category}
                                        </span>
                                        <h3 className="text-base sm:text-lg font-medium text-black group-hover:text-[#0078D4] transition-colors leading-snug">
                                            {item.name}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-[#424242] mt-1 leading-relaxed">
                                            {item.summary}
                                        </p>
                                    </div>
                                </div>

                                <div className="hidden sm:inline-flex pt-1 text-xs font-medium text-[#0078D4] items-center gap-1 group-hover:underline shrink-0">
                                    <span>View products &amp; support</span>
                                    <span aria-hidden="true">&rsaquo;</span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import InquiryPopup from "./InquiryPopup";
import {
    Network,
    ShieldCheck,
    Server,
    HardDriveDownload,
    Printer,
    Search,
    ArrowRight,
    Wrench,
} from "lucide-react";

interface DbPartner {
    name: string;
    logo_url: string;
}

interface DbProductThumb {
    name: string;
    category: string;
    image_url: string;
}

interface PartnerProductItem {
    title: string;
    detail: string;
    visualType: "switch" | "wifi" | "firewall" | "backup" | "cloud" | "server" | "workstation" | "storage" | "printer" | "scanner" | "rfid" | "camera";
    image?: string;
}

interface PartnerSolution {
    id: string;
    name: string;
    matchKeywords: string[];
    badge: string;
    category: "Networking & Security" | "Backup & Cloud" | "Servers & Workstations" | "AIDC & Hardware";
    tagline: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    heroImage?: string;
    brandColor: string;
    products: PartnerProductItem[];
    supportServices: string[];
}

const partnerSolutions: PartnerSolution[] = [
    {
        id: "cisco",
        name: "Cisco Systems",
        matchKeywords: ["cisco"],
        badge: "Authorized Partner",
        category: "Networking & Security",
        tagline: "Enterprise Networking, Cloud Wi-Fi & Cybersecurity",
        description:
            "End-to-end sales, licensing, deployment, and managed support for Cisco networking and security infrastructure across offices, warehouses, and plants.",
        icon: Network,
        brandColor: "#049fd9",
        products: [
            {
                title: "Cisco Catalyst Switches",
                detail: "L2 / L3 managed core & access switching for high-uptime LANs.",
                visualType: "switch",
            },
            {
                title: "Cisco Meraki Cloud Wi-Fi",
                detail: "Cloud-managed access points & switches with central dashboard.",
                visualType: "wifi",
            },
            {
                title: "Cisco Firepower NGFW",
                detail: "Next-generation firewalls with intrusion prevention & VPN.",
                visualType: "firewall",
            },
            {
                title: "ISR / ASR Routers & SD-WAN",
                detail: "Multi-branch WAN routing, failover & SmartNet licensing.",
                visualType: "switch",
            },
        ],
        supportServices: [
            "Architecture & Sizing",
            "Installation & Configuration",
            "SmartNet & AMC Support",
            "License Renewals",
        ],
    },
    {
        id: "veeam",
        name: "Veeam Software",
        matchKeywords: ["veeam"],
        badge: "Backup & Recovery Partner",
        category: "Backup & Cloud",
        tagline: "Modern Data Protection, Backup & Ransomware Recovery",
        description:
            "Protect mission-critical servers, virtual machines, and Microsoft 365 workloads with immutable backups and rapid disaster recovery.",
        icon: HardDriveDownload,
        brandColor: "#00b336",
        products: [
            {
                title: "Veeam Data Platform",
                detail: "Unified backup, monitoring & recovery across hybrid environments.",
                visualType: "backup",
            },
            {
                title: "Veeam Backup & Replication",
                detail: "Fast image-level backup for VMware, Hyper-V & physical servers.",
                visualType: "server",
            },
            {
                title: "Backup for Microsoft 365",
                detail: "Protect Exchange Online, SharePoint, OneDrive & Teams data.",
                visualType: "cloud",
            },
            {
                title: "Immutable Ransomware Vault",
                detail: "Air-gapped hardened repositories & instant VM recovery.",
                visualType: "firewall",
            },
        ],
        supportServices: [
            "Backup Policy Design",
            "DR Drill & Testing",
            "License Consulting",
            "24/7 Technical Support",
        ],
    },
    {
        id: "inflow",
        name: "Inflow Technologies",
        matchKeywords: ["inflow"],
        badge: "Solutions Partner",
        category: "Networking & Security",
        tagline: "Value-Added IT Security, Networking & Surveillance",
        description:
            "Through our strategic partnership with Inflow Technologies, we deliver enterprise cybersecurity, structured networking, and smart surveillance systems.",
        icon: ShieldCheck,
        heroImage: "/partner-products/inflow-security.jpg",
        brandColor: "#0078D4",
        products: [
            {
                title: "Next-Gen Firewalls & Zero-Trust",
                detail: "Perimeter & endpoint threat protection for enterprise networks.",
                visualType: "firewall",
                image: "/partner-products/inflow-security.jpg",
            },
            {
                title: "IP Surveillance & Access Control",
                detail: "HD dome/bullet IP cameras, NVRs & biometric door access.",
                visualType: "camera",
            },
            {
                title: "Enterprise Wi-Fi & Cabling",
                detail: "Structured Cat6/fiber cabling & campus-wide wireless coverage.",
                visualType: "wifi",
            },
            {
                title: "Data Center Power & Racks",
                detail: "Online UPS systems, server racks & multi-vendor integration.",
                visualType: "server",
            },
        ],
        supportServices: [
            "Multi-Vendor Sourcing",
            "Site Survey & Deployment",
            "Security Hardening",
            "On-Site AMC",
        ],
    },
    {
        id: "dell",
        name: "Dell Technologies",
        matchKeywords: ["dell"],
        badge: "Server & Workstation Partner",
        category: "Servers & Workstations",
        tagline: "PowerEdge Servers, Precision Workstations & Storage",
        description:
            "High-availability compute, CAD/AI workstations, and scalable enterprise storage configured, delivered, and supported for demanding business workloads.",
        icon: Server,
        brandColor: "#007db8",
        products: [
            {
                title: "Dell PowerEdge Servers",
                detail: "Rack & tower servers sized for ERP, databases & virtualization.",
                visualType: "server",
            },
            {
                title: "Dell Precision Workstations",
                detail: "ISV-certified mobile & tower workstations for CAD & AI.",
                visualType: "workstation",
            },
            {
                title: "Dell PowerStore & PowerVault",
                detail: "High-speed SAN / NAS enterprise storage & RAID arrays.",
                visualType: "storage",
            },
            {
                title: "Latitude & OptiPlex Fleet",
                detail: "Commercial laptops & desktops with ProSupport coverage.",
                visualType: "workstation",
            },
        ],
        supportServices: [
            "Custom Server Sizing",
            "OS & VM Deployment",
            "ProSupport & Warranty",
            "Hardware Maintenance",
        ],
    },
    {
        id: "aidc-oems",
        name: "Zebra, Honeywell, TSC & Sato",
        matchKeywords: ["zebra", "honeywell", "tsc", "sato"],
        badge: "Authorized AIDC Partner",
        category: "AIDC & Hardware",
        tagline: "Industrial Barcode Printers, Scanners, Mobile Computers & RFID",
        description:
            "Complete Automatic Identification & Data Capture hardware, custom labels/ribbons, and warehouse automation solutions.",
        icon: Printer,
        brandColor: "#04163b",
        products: [
            {
                title: "Industrial Barcode Printers",
                detail: "High-volume 4-inch & 6-inch thermal transfer label printers.",
                visualType: "printer",
            },
            {
                title: "2D Rugged Barcode Scanners",
                detail: "Wired & wireless handheld imagers for retail and warehouse.",
                visualType: "scanner",
            },
            {
                title: "Android Mobile Computers",
                detail: "Enterprise rugged PDAs for real-time inventory & dispatch.",
                visualType: "rfid",
            },
            {
                title: "UHF RFID & Custom Labels",
                detail: "Fixed RFID readers, smart tags & wax/resin ribbons.",
                visualType: "printer",
            },
        ],
        supportServices: [
            "On-Site Installation",
            "ERP / WMS Integration",
            "Printhead & Part Replacement",
            "Comprehensive AMC",
        ],
    },
];

const categories = [
    "All Partners",
    "Networking & Security",
    "Backup & Cloud",
    "Servers & Workstations",
    "AIDC & Hardware",
] as const;

function ProductMiniThumb({ type }: { type: PartnerProductItem["visualType"] }) {
    switch (type) {
        case "switch":
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <rect x="4" y="14" width="56" height="20" rx="3" fill="#04163b" />
                    <rect x="10" y="20" width="6" height="6" rx="1" fill="#38bdf8" />
                    <rect x="19" y="20" width="6" height="6" rx="1" fill="#38bdf8" />
                    <rect x="28" y="20" width="6" height="6" rx="1" fill="#0078D4" />
                    <rect x="37" y="20" width="6" height="6" rx="1" fill="#0078D4" />
                    <circle cx="51" cy="24" r="2.5" fill="#22c55e" />
                </svg>
            );
        case "wifi":
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <rect x="14" y="10" width="36" height="28" rx="7" fill="#eef4fc" stroke="#0078D4" strokeWidth="2" />
                    <circle cx="32" cy="24" r="5" fill="#0078D4" />
                    <path d="M22 18c6-5 14-5 20 0" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
                </svg>
            );
        case "firewall":
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <path d="M32 6l18 7v13c0 10-8 16-18 19-10-3-18-9-18-19V13l18-7z" fill="#e0f2fe" stroke="#0078D4" strokeWidth="2" />
                    <path d="M26 24l4 4 8-8" stroke="#04163b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "backup":
        case "cloud":
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <rect x="10" y="10" width="44" height="28" rx="4" fill="#041b44" />
                    <rect x="16" y="16" width="24" height="4" rx="1" fill="#22c55e" />
                    <rect x="16" y="24" width="24" height="4" rx="1" fill="#38bdf8" />
                    <circle cx="46" cy="22" r="3" fill="#22c55e" />
                </svg>
            );
        case "server":
        case "storage":
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <rect x="8" y="8" width="48" height="14" rx="3" fill="#04163b" />
                    <rect x="8" y="26" width="48" height="14" rx="3" fill="#0b2a66" />
                    <circle cx="48" cy="15" r="2" fill="#38bdf8" />
                    <circle cx="48" cy="33" r="2" fill="#22c55e" />
                    <rect x="14" y="13" width="18" height="4" rx="1" fill="#64748b" />
                    <rect x="14" y="31" width="18" height="4" rx="1" fill="#64748b" />
                </svg>
            );
        case "workstation":
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <rect x="18" y="6" width="28" height="36" rx="4" fill="#04163b" />
                    <rect x="23" y="11" width="18" height="14" rx="2" fill="#0b2a66" />
                    <line x1="23" y1="32" x2="41" y2="32" stroke="#0078D4" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            );
        case "camera":
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <circle cx="32" cy="24" r="16" fill="#eef4fc" stroke="#04163b" strokeWidth="2" />
                    <circle cx="32" cy="24" r="7" fill="#04163b" />
                    <circle cx="34" cy="22" r="2" fill="#38bdf8" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 64 48" className="w-11 h-9" fill="none">
                    <rect x="12" y="12" width="40" height="24" rx="4" fill="#04163b" />
                    <rect x="20" y="6" width="24" height="8" rx="1" fill="#94a3b8" />
                    <rect x="20" y="30" width="24" height="12" rx="1" fill="#ffffff" stroke="#cbd5e1" />
                </svg>
            );
    }
}

function PartnerShowcaseVisual({ id, name }: { id: string; name: string }) {
    if (id === "cisco") {
        return (
            <svg viewBox="0 0 420 220" className="w-full h-full max-h-[220px]" fill="none" aria-label={name}>
                <rect x="30" y="116" width="250" height="50" rx="8" fill="#04163b" stroke="#1e4b85" strokeWidth="1.5" />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <rect key={i} x={46 + i * 22} y="132" width="14" height="16" rx="2" fill={i < 4 ? "#38bdf8" : "#0078D4"} />
                ))}
                <circle cx="255" cy="141" r="6" fill="#22c55e" />
                <rect x="298" y="62" width="96" height="96" rx="18" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
                <circle cx="346" cy="110" r="16" fill="#e0f2fe" stroke="#0078D4" strokeWidth="2.5" />
                <circle cx="346" cy="110" r="5" fill="#0078D4" />
                <path d="M56 76c20-18 48-18 68 0" stroke="#0078D4" strokeWidth="3" strokeLinecap="round" />
                <path d="M70 90c12-10 28-10 40 0" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            </svg>
        );
    }
    if (id === "veeam") {
        return (
            <svg viewBox="0 0 420 220" className="w-full h-full max-h-[220px]" fill="none" aria-label={name}>
                <rect x="44" y="48" width="210" height="122" rx="12" fill="#041b44" stroke="#1e4b85" strokeWidth="1.5" />
                {[0, 1, 2, 3].map((row) => (
                    <g key={row}>
                        <rect x="64" y={66 + row * 24} width="136" height="14" rx="3" fill="#0b2a66" />
                        <circle cx="222" cy={73 + row * 24} r="4" fill="#22c55e" />
                    </g>
                ))}
                <path d="M328 56l48 18v34c0 28-20 46-48 56-28-10-48-28-48-56V74l48-18z" fill="#e8f5e9" stroke="#00b336" strokeWidth="3" />
                <path d="M310 108l12 12 24-24" stroke="#00b336" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 420 220" className="w-full h-full max-h-[220px]" fill="none" aria-label={name}>
            <rect x="34" y="84" width="220" height="82" rx="10" fill="#04163b" stroke="#334155" strokeWidth="1.5" />
            {[0, 1, 2, 3, 4, 5].map((bay) => (
                <rect key={bay} x={52 + bay * 24} y="106" width="16" height="36" rx="2" fill="#0b2a66" />
            ))}
            <circle cx="228" cy="112" r="5" fill="#38bdf8" />
            <circle cx="228" cy="134" r="5" fill="#22c55e" />
            <rect x="278" y="36" width="106" height="136" rx="12" fill="#041b44" stroke="#1e4b85" strokeWidth="2" />
            <rect x="296" y="56" width="70" height="58" rx="6" fill="#0b2a66" />
            <line x1="296" y1="136" x2="366" y2="136" stroke="#0078D4" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="331" cy="154" r="5" fill="#38bdf8" />
        </svg>
    );
}

export default function PartnerSolutionsClient({
    dbPartners,
    dbProducts,
}: {
    dbPartners: DbPartner[];
    dbProducts: DbProductThumb[];
}) {
    const [activeCategory, setActiveCategory] = useState<string>("All Partners");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedPartner, setSelectedPartner] = useState<PartnerSolution | null>(null);

    const getMatchedLogos = (keywords: string[]): DbPartner[] => {
        if (!dbPartners || dbPartners.length === 0) return [];
        return dbPartners.filter((p) => {
            const lower = p.name.toLowerCase();
            return keywords.some((kw) => lower.includes(kw));
        });
    };

    const filteredPartners = useMemo(() => {
        return partnerSolutions.filter((partner) => {
            const matchesCategory =
                activeCategory === "All Partners" || partner.category === activeCategory;
            const q = searchQuery.trim().toLowerCase();
            if (!q) return matchesCategory;
            const matchesSearch =
                partner.name.toLowerCase().includes(q) ||
                partner.tagline.toLowerCase().includes(q) ||
                partner.description.toLowerCase().includes(q) ||
                partner.products.some(
                    (p) => p.title.toLowerCase().includes(q) || p.detail.toLowerCase().includes(q)
                ) ||
                partner.supportServices.some((s) => s.toLowerCase().includes(q));
            return matchesCategory && matchesSearch;
        });
    }, [activeCategory, searchQuery]);

    return (
        <div className="bg-white text-black">
            {/* Deep Blue Microsoft Surface-Style Hero */}
            <section className="bg-[#04163b] text-white py-14 sm:py-24 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
                <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14 relative z-10">
                    <div className="max-w-3xl space-y-4">
                        <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
                            Authorized Partner Ecosystem
                        </span>
                        <h1 className="text-3xl sm:text-5xl lg:text-[60px] font-light leading-[1.08] tracking-tight">
                            Solution Partner Built for Enterprise
                        </h1>
                        <p className="text-sm sm:text-xl font-light text-white/80 leading-relaxed max-w-2xl">
                            From Cisco networking and Veeam backup to Dell servers, Inflow security, and Zebra/Honeywell AIDC hardware — explore the OEM products we sell, deploy, and support.
                        </p>
                        <div className="pt-3 flex flex-wrap items-center gap-4">
                            <a
                                href="#partner-directory"
                                className="px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-sm font-medium rounded-full transition-colors"
                            >
                                Explore Partner Lineup
                            </a>
                            <Link
                                href="/contact"
                                className="inline-flex items-center gap-1 text-sm sm:text-base font-normal text-white hover:underline"
                            >
                                <span>Talk to sales</span>
                                <span aria-hidden="true">&rsaquo;</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Filter & Search Bar */}
            <section id="partner-directory" className="py-12 sm:py-20 bg-white">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14 space-y-10">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-gray-200">
                        {/* Segmented Pill Tabs */}
                        <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1 bg-[#F5F5F7] rounded-full">
                            {categories.map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setActiveCategory(cat)}
                                    className={`px-4 py-1.5 rounded-full text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer ${activeCategory === cat
                                        ? "bg-white text-black font-medium shadow-xs"
                                        : "text-[#424242] hover:text-black"
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        {/* Search Box */}
                        <div className="relative w-full lg:w-80">
                            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search Cisco, Veeam, Dell, switches..."
                                className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-300 text-xs sm:text-sm focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none"
                            />
                        </div>
                    </div>

                    {/* New 50/50 Split Showcase Partner Cards */}
                    {filteredPartners.length === 0 ? (
                        <div className="bg-[#F5F5F7] rounded-[20px] p-12 text-center">
                            <p className="text-base font-light text-[#262626]">
                                No matching partner solutions found for &ldquo;{searchQuery}&rdquo;.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveCategory("All Partners");
                                    setSearchQuery("");
                                }}
                                className="mt-4 px-5 py-2 bg-[#0078D4] text-white text-xs font-medium rounded-full cursor-pointer"
                            >
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-8 sm:space-y-10">
                            {filteredPartners.map((partner, idx) => {
                                const Icon = partner.icon;
                                const matchedLogos = getMatchedLogos(partner.matchKeywords);
                                const aidcHeroImg = partner.id === "aidc-oems" ? dbProducts[0]?.image_url : "";
                                const mainVisualImg = partner.heroImage || aidcHeroImg;
                                const isEven = idx % 2 === 0;

                                return (
                                    <div
                                        key={partner.id}
                                        className="rounded-[20px] bg-[#F5F5F7] border border-gray-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                                    >
                                        {/* Showcase Visual Column */}
                                        <div
                                            className={`lg:col-span-5 bg-white p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 ${isEven ? "lg:border-r lg:order-1" : "lg:border-l lg:order-2"} border-gray-200/80`}
                                        >
                                            {/* Top Company Logo Row */}
                                            <div className="flex items-center justify-between gap-3">
                                                {matchedLogos.length > 0 ? (
                                                    <div className="flex items-center gap-3 flex-wrap">
                                                        {matchedLogos.slice(0, 3).map((logo) => (
                                                            <div key={logo.name} className="relative w-20 h-10">
                                                                <Image
                                                                    src={logo.logo_url}
                                                                    alt={logo.name}
                                                                    fill
                                                                    className="object-contain object-left"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div
                                                        className="h-10 px-4 rounded-[10px] text-white inline-flex items-center gap-2 font-semibold text-sm tracking-tight"
                                                        style={{ backgroundColor: partner.brandColor }}
                                                    >
                                                        <Icon className="w-4 h-4 stroke-[1.75]" />
                                                        <span>{partner.name.split(" ")[0].toUpperCase()}</span>
                                                    </div>
                                                )}

                                                <span className="px-3 py-1 rounded-full bg-[#F5F5F7] text-[#1a1a1a] text-[11px] font-medium shrink-0">
                                                    {partner.badge}
                                                </span>
                                            </div>

                                            {/* Large Featured Product Image / Visual */}
                                            <div className="flex-1 flex items-center justify-center bg-[#F5F5F7] rounded-[16px] p-5 min-h-[210px] sm:min-h-[250px]">
                                                {mainVisualImg ? (
                                                    <img
                                                        src={mainVisualImg}
                                                        alt={`${partner.name} product lineup`}
                                                        className="max-h-[220px] max-w-full object-contain"
                                                    />
                                                ) : (
                                                    <PartnerShowcaseVisual id={partner.id} name={partner.name} />
                                                )}
                                            </div>

                                            {/* Support & Services Pills */}
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                    <Wrench className="w-3.5 h-3.5 text-[#0078D4]" />
                                                    <span>Sales, Deployment &amp; Support</span>
                                                </div>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {partner.supportServices.map((srv) => (
                                                        <span
                                                            key={srv}
                                                            className="px-2.5 py-1 rounded-full bg-[#F5F5F7] text-[11px] text-[#262626]"
                                                        >
                                                            {srv}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Details & Product Lineup Column */}
                                        <div
                                            className={`lg:col-span-7 p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-6 ${isEven ? "lg:order-2" : "lg:order-1"}`}
                                        >
                                            <div className="space-y-5">
                                                <div>
                                                    <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block mb-1">
                                                        {partner.category}
                                                    </span>
                                                    <h2 className="text-2xl sm:text-[32px] font-light text-black leading-tight">
                                                        {partner.name}
                                                    </h2>
                                                    <p className="text-sm sm:text-base font-light text-[#424242] mt-2 leading-relaxed">
                                                        {partner.description}
                                                    </p>
                                                </div>

                                                {/* Detailed Products Grid with Product Thumbnail Images */}
                                                <div className="space-y-2.5">
                                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1a1a1a]">
                                                        Products We Deal &amp; Supply
                                                    </h3>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                        {partner.products.map((prod, pIdx) => {
                                                            const dbThumb =
                                                                partner.id === "aidc-oems"
                                                                    ? dbProducts[pIdx]?.image_url
                                                                    : prod.image;
                                                            return (
                                                                <div
                                                                    key={prod.title}
                                                                    className="bg-white rounded-[14px] p-3.5 border border-gray-200/80 flex items-center gap-3.5"
                                                                >
                                                                    <div className="w-14 h-12 rounded-[10px] bg-[#F5F5F7] flex items-center justify-center shrink-0 overflow-hidden p-1">
                                                                        {dbThumb ? (
                                                                            <img
                                                                                src={dbThumb}
                                                                                alt={prod.title}
                                                                                className="max-h-full max-w-full object-contain"
                                                                            />
                                                                        ) : (
                                                                            <ProductMiniThumb type={prod.visualType} />
                                                                        )}
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <h4 className="text-xs sm:text-sm font-medium text-[#1a1a1a] leading-snug">
                                                                            {prod.title}
                                                                        </h4>
                                                                        <p className="text-[11px] text-[#616161] mt-0.5 line-clamp-2 leading-snug">
                                                                            {prod.detail}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Action Bar */}
                                            <div className="pt-4 border-t border-gray-200/80 flex flex-wrap items-center justify-between gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedPartner(partner)}
                                                    className="px-5 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs sm:text-sm font-medium rounded-full inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                                >
                                                    <span>Request {partner.name.split(" ")[0]} Quote</span>
                                                    <ArrowRight className="w-4 h-4" />
                                                </button>

                                                <Link
                                                    href="/contact"
                                                    className="text-xs sm:text-sm font-normal text-[#0078D4] hover:underline inline-flex items-center gap-1"
                                                >
                                                    <span>Schedule technical call</span>
                                                    <span aria-hidden="true">&rsaquo;</span>
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Bottom Enterprise CTA */}
            <section className="py-16 sm:py-20 bg-[#F9F7F1] border-t border-gray-200">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
                    <div className="rounded-[20px] bg-[#04163b] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                        <div className="max-w-2xl space-y-2">
                            <h2 className="text-2xl sm:text-4xl font-light leading-tight">
                                Need a complete multi-vendor IT &amp; AIDC setup?
                            </h2>
                            <p className="text-sm sm:text-base font-light text-white/75">
                                Our solution architects can bundle Cisco networking, Dell servers, Veeam backup, and barcode automation into one turnkey deployment.
                            </p>
                        </div>
                        <Link
                            href="/contact"
                            className="px-6 py-3 bg-[#0078D4] hover:bg-[#106ebe] text-white text-sm font-medium rounded-full transition-colors shrink-0"
                        >
                            Contact Enterprise Sales
                        </Link>
                    </div>
                </div>
            </section>

            {/* Reused InquiryPopup for Partner Quotes */}
            {selectedPartner && (
                <InquiryPopup
                    isOpen={Boolean(selectedPartner)}
                    onClose={() => setSelectedPartner(null)}
                    productName={`${selectedPartner.name} Solutions`}
                    productCategory={selectedPartner.category}
                    productImage={
                        selectedPartner.heroImage ||
                        (selectedPartner.id === "aidc-oems" ? dbProducts[0]?.image_url : undefined)
                    }
                    productDescription={selectedPartner.description}
                    productSpecs={selectedPartner.products.map((p) => `${p.title}: ${p.detail}`)}
                />
            )}
        </div>
    );
}

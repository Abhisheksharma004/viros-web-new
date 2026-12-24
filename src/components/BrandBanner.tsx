"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ShieldCheck, Layers, Radio, Wrench, CheckCircle2, ArrowUpRight } from "lucide-react";

const securitySlides = [
    {
        id: "protection",
        tab: "Maximise protection",
        eyebrow: "Hardware & Warranty Assurance",
        title: "Built-in enterprise reliability from the ground up",
        description:
            "Every Zebra, Honeywell, TSC, and Sato device supplied by VIROS comes with genuine OEM warranty, firmware integrity, and dedicated AMC support.",
        image: "/hlogo.png",
        ctaText: "Explore warranty",
        ctaHref: "/warranty",
        icon: ShieldCheck,
        metric: "100%",
        metricLabel: "Genuine OEM Hardware",
        highlights: [
            { title: "Authorized OEM Partner", detail: "Direct warranty & certified spare parts" },
            { title: "Firmware & Driver Setup", detail: "Pre-configured for enterprise networks" },
            { title: "Proactive AMC Coverage", detail: "Scheduled preventive maintenance visits" },
        ],
    },
    {
        id: "labels",
        tab: "Custom manufacturing",
        eyebrow: "Consumables & Labeling",
        title: "Precision barcode labels & thermal ribbons",
        description:
            "In-house manufacturing of thermal transfer labels, wax/resin ribbons, and asset tags engineered for extreme warehouse and industrial environments.",
        image: "/blogo.jpeg",
        ctaText: "Browse consumables",
        ctaHref: "/products",
        icon: Layers,
        metric: "Custom",
        metricLabel: "Die-Cut Sizes & Materials",
        highlights: [
            { title: "Thermal Transfer & Direct", detail: "Paper, Polyester, Polypropylene & Cryo" },
            { title: "Wax, Wax-Resin & Resin", detail: "Smudge-proof, chemical & heat resistant" },
            { title: "Tamper-Evident Asset Tags", detail: "Pre-printed barcodes, QR & RFID inlays" },
        ],
    },
    {
        id: "wms",
        tab: "Warehouse intelligence",
        eyebrow: "Automation & Traceability",
        title: "Real-time inventory & RFID automation",
        description:
            "Connect handheld scanners, mobile computers, and fixed RFID readers directly into your ERP and warehouse management workflows.",
        image: "/hlogo.png",
        ctaText: "Explore services",
        ctaHref: "/services",
        icon: Radio,
        metric: "99.9%",
        metricLabel: "Scan & Tracking Accuracy",
        highlights: [
            { title: "UHF RFID Gateways", detail: "Bulk pallet & carton reading in seconds" },
            { title: "Rugged Mobile Computing", detail: "Android enterprise PDAs for floor teams" },
            { title: "ERP & WMS Sync", detail: "Seamless SAP, Oracle & custom API hooks" },
        ],
    },
    {
        id: "support",
        tab: "Lifecycle support",
        eyebrow: "Deployment & Engineering",
        title: "Zero-downtime deployment & maintenance",
        description:
            "From on-site installation and driver setup to rapid repair turnaround, our engineering team keeps your operations moving 24/7.",
        image: "/blogo.jpeg",
        ctaText: "Talk to sales",
        ctaHref: "/contact",
        icon: Wrench,
        metric: "24/7",
        metricLabel: "Dedicated Technical Desk",
        highlights: [
            { title: "On-Site Commissioning", detail: "Printer calibration, network & Wi-Fi setup" },
            { title: "Rapid Repair Turnaround", detail: "Printhead, roller & board-level service" },
            { title: "Standby Unit Support", detail: "Keep production lines running nonstop" },
        ],
    },
];

export default function BrandBanner() {
    const [activeIdx, setActiveIdx] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [touchStartX, setTouchStartX] = useState<number | null>(null);

    useEffect(() => {
        if (isHovered) return;
        const timer = setInterval(() => {
            setActiveIdx((prev) => (prev + 1) % securitySlides.length);
        }, 4500);
        return () => clearInterval(timer);
    }, [isHovered]);

    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStartX(e.targetTouches[0].clientX);
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX === null) return;
        const diff = touchStartX - e.changedTouches[0].clientX;
        if (diff > 50) {
            setActiveIdx((prev) => (prev + 1) % securitySlides.length);
        } else if (diff < -50) {
            setActiveIdx((prev) => (prev - 1 + securitySlides.length) % securitySlides.length);
        }
        setTouchStartX(null);
    };

    const current = securitySlides[activeIdx];
    const ActiveIcon = current.icon;

    return (
        <section id="security-slides" className="w-full bg-[#F9F7F1] py-12 sm:py-20 lg:py-28">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                {/* Centered Light-Weight Intro Header */}
                <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-14">
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black leading-tight tracking-tight mb-3 sm:mb-4">
                        Secured work starts here
                    </h2>
                    <p className="text-sm sm:text-lg lg:text-xl font-light text-[#262626] leading-relaxed">
                        Defend your supply chain and scale operations with genuine AIDC hardware, custom consumables, and proactive support.
                    </p>
                </div>

                {/* Large Centered Deep-Blue Rounded Interactive Stage (20px radius, touch-swipeable) */}
                <div
                    className="relative bg-[#041b44] text-white rounded-[16px] sm:rounded-[20px] overflow-hidden p-5 sm:p-8 lg:p-14 min-h-[420px] sm:min-h-[480px] flex flex-col justify-between border border-white/10"
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >
                    {/* Subtle Surface-style Ambient Glow */}
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_55%,rgba(0,120,212,0.22),transparent_60%)] pointer-events-none" />

                    {/* Top Row: 4 Progress Tabs (Swipeable on Mobile) */}
                    <div className="relative z-10 mb-7 sm:mb-10">
                        <div className="flex sm:grid sm:grid-cols-4 gap-4 sm:gap-5 w-full overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
                            {securitySlides.map((slide, idx) => {
                                const isActive = idx === activeIdx;
                                return (
                                    <button
                                        key={slide.id}
                                        type="button"
                                        onClick={() => {
                                            setActiveIdx(idx);
                                        }}
                                        className="text-left group cursor-pointer min-w-[140px] sm:min-w-0 snap-start shrink-0 sm:shrink"
                                    >
                                        <div className="h-[3px] w-full bg-white/15 rounded-full overflow-hidden mb-2.5">
                                            {isActive ? (
                                                <div
                                                    key={`banner-prog-${activeIdx}-${isHovered}`}
                                                    className={`h-full bg-[#0078D4] ${isHovered ? "w-full" : "animate-accordion-progress"}`}
                                                />
                                            ) : (
                                                <div className="h-full w-0 group-hover:w-1/2 bg-white/40 transition-all duration-300" />
                                            )}
                                        </div>
                                        <span className={`text-xs sm:text-[13px] transition-colors ${isActive ? "text-white font-medium" : "text-white/55 group-hover:text-white/90"}`}>
                                            {slide.tab}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Stage Content Split */}
                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-7 sm:gap-10 lg:gap-12">
                        <div className="lg:col-span-5 space-y-5">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
                                {current.eyebrow}
                            </span>
                            <h3 className="text-2xl sm:text-[32px] font-light text-white leading-[1.2]">
                                {current.title}
                            </h3>
                            <p className="text-sm sm:text-lg font-light text-white/75 leading-relaxed">
                                {current.description}
                            </p>
                            <div className="pt-2">
                                <Link
                                    href={current.ctaHref}
                                    className="inline-flex items-center gap-1.5 text-sm sm:text-base font-normal text-white hover:text-[#38bdf8] hover:underline transition-colors"
                                >
                                    <span>{current.ctaText}</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>

                        {/* Dark Frosted Glass Architectural Visual Panel with Clean Image Showcase */}
                        <div className="lg:col-span-7">
                            <div className="rounded-[16px] bg-white/[0.04] backdrop-blur-md border border-white/10 p-4 sm:p-6 space-y-4">
                                {/* Clean Full-Width Image Frame */}
                                <div className="rounded-[12px] overflow-hidden bg-white p-1.5 sm:p-2">
                                    <Image
                                        src={current.image}
                                        alt={current.title}
                                        width={2500}
                                        height={950}
                                        className="w-full h-auto block rounded-[8px]"
                                        priority
                                    />
                                </div>

                                {/* Compact Metric + 3 Feature Pills */}
                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-[8px] bg-[#0078D4]/20 border border-[#0078D4]/40 flex items-center justify-center text-[#38bdf8] shrink-0">
                                            <ActiveIcon className="w-4 h-4 stroke-[1.75]" />
                                        </div>
                                        <div>
                                            <span className="text-base font-medium text-white">{current.metric}</span>
                                            <span className="text-xs text-white/60 ml-2">{current.metricLabel}</span>
                                        </div>
                                    </div>
                                    <Link
                                        href={current.ctaHref}
                                        aria-label={current.ctaText}
                                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#0078D4] flex items-center justify-center text-white transition-colors"
                                    >
                                        <ArrowUpRight className="w-4 h-4" />
                                    </Link>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {current.highlights.map((item) => (
                                        <div
                                            key={item.title}
                                            className="rounded-[10px] bg-white/[0.04] border border-white/5 px-3 py-2.5 flex items-start gap-2"
                                        >
                                            <CheckCircle2 className="w-3.5 h-3.5 text-[#0078D4] shrink-0 mt-0.5" />
                                            <div>
                                                <div className="text-xs font-medium text-white leading-snug">
                                                    {item.title}
                                                </div>
                                                <div className="text-[11px] text-white/55 mt-0.5 leading-snug">
                                                    {item.detail}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

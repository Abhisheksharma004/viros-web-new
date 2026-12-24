"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, ShieldCheck, CheckCircle2, Eye, X, ChevronLeft, ChevronRight, Building2 } from "lucide-react";

interface Certificate {
    id: number | string;
    title: string;
    issuer: string;
    year: string;
    image_url?: string;
    image?: string;
    description?: string;
}

const fallbackCertificates: Certificate[] = [
    {
        id: 1,
        title: "ISO 9001:2015 Certification",
        issuer: "International Organization for Standardization",
        year: "2023",
        image_url: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=800&q=80",
        description: "Certified for Quality Management Systems in hardware distribution and service.",
    },
    {
        id: 2,
        title: "Zebra Premier Business Partner",
        issuer: "Zebra Technologies",
        year: "2022",
        image_url: "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=800&q=80",
        description: "Recognized as a top-tier partner for delivering excellence in Zebra solutions.",
    },
    {
        id: 3,
        title: "Honeywell Platinum Partner",
        issuer: "Honeywell",
        year: "2023",
        image_url: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80",
        description: "Awarded for outstanding performance in industrial automation and safety solutions.",
    },
    {
        id: 4,
        title: "Excellence in Customer Service",
        issuer: "Industry Awards 2023",
        year: "2023",
        image_url: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80",
        description: "Voted best-in-class for client support and technical assistance.",
    },
    {
        id: 5,
        title: "Sustainability Leadership Award",
        issuer: "Green Tech Initiative",
        year: "2022",
        image_url: "https://images.unsplash.com/photo-1542601906990-b4d3fb7d5763?auto=format&fit=crop&w=800&q=80",
        description: "Honored for commitment to eco-friendly practices in hardware lifecycle management.",
    },
];

function CertificateVisual({
    src,
    title,
    className = "",
}: {
    src?: string;
    title: string;
    className?: string;
}) {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    if (!src || failed) {
        return (
            <div className={`w-full h-full bg-[#041b44] flex flex-col items-center justify-center p-6 text-white ${className}`}>
                <div className="w-12 h-12 rounded-2xl bg-[#0078D4]/20 border border-[#0078D4]/40 flex items-center justify-center mb-3 text-[#38bdf8]">
                    <Award className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-white/80 text-center line-clamp-2">{title}</span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={title}
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover ${className}`}
        />
    );
}

export default function CertificatesPage() {
    const [isVisible, setIsVisible] = useState(false);
    const [certificates, setCertificates] = useState<Certificate[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
    const [activeYear, setActiveYear] = useState<string>("All");

    useEffect(() => {
        setIsVisible(true);

        const fetchCertificates = async () => {
            try {
                const response = await fetch("/api/certificates?active=true");
                if (!response.ok) {
                    setCertificates(fallbackCertificates);
                    return;
                }
                const data = await response.json();
                setCertificates(Array.isArray(data) ? data : fallbackCertificates);
            } catch (error) {
                console.error("Error fetching certificates:", error);
                setCertificates(fallbackCertificates);
            } finally {
                setIsLoading(false);
            }
        };

        fetchCertificates();
    }, []);

    const displayCertificates = certificates.length > 0 ? certificates : fallbackCertificates;

    const years = useMemo(() => {
        const uniqueYears = Array.from(
            new Set(
                displayCertificates
                    .map((c) => (c.year ? String(c.year).trim() : ""))
                    .filter(Boolean)
            )
        ).sort((a, b) => b.localeCompare(a));
        return ["All", ...uniqueYears];
    }, [displayCertificates]);

    const filteredCertificates = useMemo(() => {
        if (activeYear === "All") return displayCertificates;
        return displayCertificates.filter((c) => String(c.year || "").trim() === activeYear);
    }, [displayCertificates, activeYear]);

    const selectedCert = selectedIdx !== null ? filteredCertificates[selectedIdx] ?? null : null;

    useEffect(() => {
        if (selectedIdx === null) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setSelectedIdx(null);
            } else if (e.key === "ArrowRight") {
                setSelectedIdx((prev) =>
                    prev === null ? null : (prev + 1) % filteredCertificates.length
                );
            } else if (e.key === "ArrowLeft") {
                setSelectedIdx((prev) =>
                    prev === null
                        ? null
                        : (prev - 1 + filteredCertificates.length) % filteredCertificates.length
                );
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [selectedIdx, filteredCertificates.length]);

    const trustMetrics = [
        {
            value: `${displayCertificates.length}+`,
            label: "Active Certifications & Honors",
        },
        {
            value: "ISO 9001",
            label: "Quality Management Standard",
        },
        {
            value: "OEM Tier-1",
            label: "Authorized Hardware Partners",
        },
        {
            value: "100%",
            label: "Genuine Warranty Compliance",
        },
    ];

    return (
        <div className="min-h-screen bg-white text-black antialiased overflow-x-clip">
            {/* Deep Blue Surface Hero Section */}
            <section className="relative bg-[#04163b] text-white py-12 sm:py-16 lg:py-24 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
                <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div
                        className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 transition-all duration-700 ${
                            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                        }`}
                    >
                        {/* Left Editorial Content */}
                        <div className="lg:col-span-6">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-3">
                                Awards &amp; Recognitions
                            </span>

                            <h1 className="text-3xl sm:text-5xl lg:text-[54px] xl:text-[62px] font-light text-white leading-[1.06] tracking-tight mb-4 sm:mb-5">
                                Excellence recognized across every standard
                            </h1>

                            <p className="text-sm sm:text-lg lg:text-xl font-light text-white/80 leading-relaxed max-w-2xl mb-7 sm:mb-8">
                                Proving our commitment to enterprise quality, technical capability, and genuine OEM hardware reliability through verified certifications and industry honors.
                            </p>

                            <div className="flex flex-col xs:flex-row sm:flex-wrap items-stretch xs:items-center gap-3 sm:gap-5">
                                <a
                                    href="#certificates-showcase"
                                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all text-center"
                                >
                                    Browse Certifications
                                </a>
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                                >
                                    <span>Partner with VIROS</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>

                        {/* Right Frosted Surface Certification Showcase Visual */}
                        <div className="lg:col-span-6">
                            <div className="rounded-[18px] sm:rounded-[22px] bg-white/[0.05] backdrop-blur-md border border-white/15 p-2.5 sm:p-3.5 shadow-2xl">
                                <div className="relative aspect-[16/9] w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-[#041b44]">
                                    <Image
                                        src="/certificates-hero.jpg"
                                        alt="VIROS Enterprise Certification and Excellence Recognition"
                                        fill
                                        priority
                                        sizes="(max-width: 1023px) 100vw, 50vw"
                                        className="object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/50 via-transparent to-transparent pointer-events-none" />
                                    <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#04163b]/80 backdrop-blur-md border border-white/15 text-white text-xs font-medium">
                                        <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                                        <span>ISO &amp; OEM Tier-1 Verified</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Warm Cream Verification Metrics Strip */}
            <section className="py-10 sm:py-16 bg-[#F9F7F1] border-b border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
                        {trustMetrics.map((metric) => (
                            <div
                                key={metric.label}
                                className="bg-white rounded-[16px] sm:rounded-[20px] p-4 sm:p-7 border border-gray-200/70 flex flex-col justify-between"
                            >
                                <div className="text-2xl sm:text-4xl lg:text-5xl font-light text-[#0078D4] mb-1.5 sm:mb-2 break-words">
                                    {metric.value}
                                </div>
                                <div className="text-xs sm:text-sm font-medium text-[#262626] leading-snug">
                                    {metric.label}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Main Certificates Grid Section */}
            <section id="certificates-showcase" className="py-12 sm:py-20 lg:py-24 bg-white">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-8 sm:space-y-12">
                    {/* Header + Responsive Year Filter Pills */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
                        <div className="max-w-2xl space-y-2">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#0078D4]">
                                Verified Credentials
                            </span>
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                                Official Accreditations
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-[#424242]">
                                Click any credential card to inspect full certificate documentation and issuer verification details.
                            </p>
                        </div>

                        {/* Swipeable Filter Pills on Mobile */}
                        {years.length > 2 && (
                            <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1 bg-[#F5F5F7] rounded-full self-start md:self-auto">
                                {years.map((yr) => (
                                    <button
                                        key={yr}
                                        type="button"
                                        onClick={() => {
                                            setActiveYear(yr);
                                            setSelectedIdx(null);
                                        }}
                                        className={`px-3.5 sm:px-4 py-1.5 min-h-[34px] rounded-full text-xs sm:text-sm font-normal whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                                            activeYear === yr
                                                ? "bg-white text-black font-medium shadow-xs"
                                                : "text-[#424242] hover:text-black"
                                        }`}
                                    >
                                        {yr}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Certificates Cards Grid (Balanced across Mobile, Tablet & Desktop) */}
                    {isLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                            {[1, 2, 3].map((i) => (
                                <div
                                    key={i}
                                    className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-5 sm:p-6 animate-pulse space-y-4"
                                >
                                    <div className="aspect-[16/10] bg-gray-200 rounded-[12px]" />
                                    <div className="h-4 bg-gray-200 rounded w-1/3" />
                                    <div className="h-6 bg-gray-200 rounded w-3/4" />
                                    <div className="h-4 bg-gray-100 rounded w-full" />
                                </div>
                            ))}
                        </div>
                    ) : filteredCertificates.length === 0 ? (
                        <div className="bg-[#F5F5F7] rounded-[20px] p-10 sm:p-16 text-center space-y-3">
                            <ShieldCheck className="w-10 h-10 text-[#0078D4] mx-auto" />
                            <h3 className="text-xl font-light text-black">
                                No certificates found for {activeYear}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setActiveYear("All")}
                                className="px-5 py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white text-sm font-medium rounded-full transition-colors cursor-pointer"
                            >
                                Show All Certifications
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-6 gap-5 sm:gap-6 lg:gap-7">
                            {filteredCertificates.map((cert, index) => {
                                const total = filteredCertificates.length;
                                const isFeaturedWideSm = total % 2 === 1 && index === total - 1;
                                const smSpan = total === 1 || isFeaturedWideSm ? "sm:col-span-6" : "sm:col-span-3";

                                let lgSpan = "lg:col-span-2";
                                if (total === 1) {
                                    lgSpan = "lg:col-span-6";
                                } else if (total === 2 || total === 4) {
                                    lgSpan = "lg:col-span-3";
                                } else if (total % 3 === 2 && index >= total - 2) {
                                    lgSpan = "lg:col-span-3";
                                } else if (total % 3 === 1 && index >= total - 4) {
                                    lgSpan = "lg:col-span-3";
                                }

                                const isHorizontalSmFeatured =
                                    isFeaturedWideSm && total > 1 && lgSpan !== "lg:col-span-3";
                                const imgSrc = cert.image_url || cert.image;

                                return (
                                    <article
                                        key={cert.id ?? index}
                                        onClick={() => setSelectedIdx(index)}
                                        className={`group bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 border border-gray-200/70 hover:border-[#0078D4]/40 hover:bg-white hover:shadow-lg active:scale-[0.99] transition-all duration-300 cursor-pointer flex flex-col justify-between ${smSpan} ${lgSpan} ${
                                            isHorizontalSmFeatured
                                                ? "sm:grid sm:grid-cols-2 sm:gap-6 sm:items-center lg:flex lg:flex-col lg:items-stretch lg:gap-0"
                                                : ""
                                        }`}
                                    >
                                        {/* Preview Image Frame */}
                                        <div
                                            className={`relative aspect-[16/10] w-full rounded-[12px] overflow-hidden bg-[#041b44] shrink-0 ${
                                                isHorizontalSmFeatured ? "mb-4 sm:mb-0 lg:mb-5" : "mb-4 sm:mb-5"
                                            }`}
                                        >
                                            <CertificateVisual
                                                src={imgSrc}
                                                title={cert.title}
                                                className="group-hover:scale-105 transition-transform duration-700"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/55 via-transparent to-transparent" />

                                            {/* Year Pill Top Right */}
                                            {cert.year && (
                                                <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-white/95 text-[#04163b] text-xs font-semibold shadow-xs">
                                                    {cert.year}
                                                </span>
                                            )}

                                            {/* Verified Badge Bottom Left */}
                                            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#04163b]/80 backdrop-blur-md text-white text-[11px] font-medium border border-white/15">
                                                <CheckCircle2 className="w-3.5 h-3.5 text-[#38bdf8]" />
                                                Verified
                                            </span>
                                        </div>

                                        {/* Card Copy & CTA */}
                                        <div className="flex flex-col flex-1 justify-between">
                                            <div>
                                                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-[#0078D4] mb-1.5">
                                                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                                                    <span className="truncate">{cert.issuer}</span>
                                                </div>

                                                <h3 className="text-lg sm:text-xl font-medium text-black group-hover:text-[#0078D4] transition-colors leading-snug mb-2">
                                                    {cert.title}
                                                </h3>

                                                {cert.description && (
                                                    <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed line-clamp-3 mb-4">
                                                        {cert.description}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="pt-2 border-t border-gray-200/80 flex items-center justify-between">
                                                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0078D4] group-hover:underline">
                                                    <Eye className="w-4 h-4" />
                                                    <span>View certificate</span>
                                                </span>
                                                <span aria-hidden="true" className="text-[#0078D4] text-base leading-none">
                                                    &rsaquo;
                                                </span>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Bottom Deep Blue CTA Banner */}
            <section className="py-12 sm:py-20 bg-[#F9F7F1] border-t border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="rounded-[16px] sm:rounded-[20px] bg-[#04163b] text-white p-7 sm:p-12 lg:p-14 text-center space-y-5 sm:space-y-6 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(0,120,212,0.25),transparent_55%)] pointer-events-none" />
                        <div className="relative z-10 space-y-4 sm:space-y-5">
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight">
                                Partner with a Certified Leader
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-white/80 max-w-2xl mx-auto">
                                Trust your enterprise IT &amp; AIDC infrastructure to an OEM-authorized team backed by ISO-grade processes and responsive support.
                            </p>
                            <div className="pt-1 sm:pt-2 flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center justify-center gap-3 sm:gap-5">
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center min-h-[44px] px-7 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                                >
                                    Get in Touch
                                </Link>
                                <Link
                                    href="/partner-solutions"
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                                >
                                    <span>Explore Partner Solutions</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Light-Mode Microsoft Surface Certificate Viewer Modal */}
            {selectedCert && (
                <div
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#04163b]/65 backdrop-blur-xs p-0 sm:p-4"
                    onClick={() => setSelectedIdx(null)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-white rounded-t-2xl sm:rounded-[20px] shadow-2xl border border-gray-200 max-w-4xl w-full max-h-[92dvh] flex flex-col overflow-hidden animate-slideUp"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="h-[3px] w-full bg-[#0078D4] shrink-0" />

                        {/* Modal Header */}
                        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F5F5F7] border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-[8px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center shrink-0">
                                    <Award className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-[11px] font-medium uppercase tracking-wider text-[#0078D4] truncate">
                                        {selectedCert.issuer}
                                    </div>
                                    <h3 className="text-sm sm:text-base font-medium text-black truncate">
                                        {selectedCert.title}
                                    </h3>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                {selectedCert.year && (
                                    <span className="hidden xs:inline-block px-3 py-1 rounded-full bg-white border border-gray-200 text-xs font-medium text-[#262626]">
                                        {selectedCert.year}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setSelectedIdx(null)}
                                    className="p-1.5 min-w-[36px] min-h-[36px] rounded-full text-[#616161] hover:text-black hover:bg-gray-200/70 flex items-center justify-center transition-colors cursor-pointer"
                                    aria-label="Close certificate preview"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Modal Scrollable Preview Body */}
                        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 sm:space-y-5">
                            <div className="rounded-[14px] bg-[#F5F5F7] border border-gray-200/80 p-3 sm:p-5 flex items-center justify-center min-h-[220px] sm:min-h-[360px]">
                                <CertificateVisual
                                    src={selectedCert.image_url || selectedCert.image}
                                    title={selectedCert.title}
                                    className="max-h-[52dvh] w-auto !object-contain rounded-[10px]"
                                />
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#107c10]">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            Verified Credential
                                        </span>
                                        {selectedCert.year && (
                                            <span className="text-xs text-[#616161]">
                                                &bull; Issued {selectedCert.year}
                                            </span>
                                        )}
                                    </div>
                                    {selectedCert.description && (
                                        <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                                            {selectedCert.description}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer with Prev / Next Navigation */}
                        <div className="px-4 sm:px-6 py-3 bg-[#F5F5F7] border-t border-gray-200 flex items-center justify-between gap-3 shrink-0">
                            {filteredCertificates.length > 1 ? (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedIdx((prev) =>
                                                prev === null
                                                    ? 0
                                                    : (prev - 1 + filteredCertificates.length) %
                                                      filteredCertificates.length
                                            )
                                        }
                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-full bg-white border border-gray-200 hover:border-[#0078D4] text-xs font-medium text-[#1a1a1a] transition-colors cursor-pointer"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                        <span className="hidden xs:inline">Prev</span>
                                    </button>
                                    <span className="text-xs text-[#616161] px-1">
                                        {(selectedIdx ?? 0) + 1} / {filteredCertificates.length}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedIdx((prev) =>
                                                prev === null
                                                    ? 0
                                                    : (prev + 1) % filteredCertificates.length
                                            )
                                        }
                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-full bg-white border border-gray-200 hover:border-[#0078D4] text-xs font-medium text-[#1a1a1a] transition-colors cursor-pointer"
                                    >
                                        <span className="hidden xs:inline">Next</span>
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <span />
                            )}

                            <button
                                type="button"
                                onClick={() => setSelectedIdx(null)}
                                className="px-5 py-1.5 min-h-[36px] rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

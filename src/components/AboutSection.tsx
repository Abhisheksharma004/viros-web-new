"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function AboutSection() {
    const [isVisible, setIsVisible] = useState(false);
    const [content, setContent] = useState<any>(null);
    const [stats, setStats] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeAccordion, setActiveAccordion] = useState(0);
    const [isAccordionHovered, setIsAccordionHovered] = useState(false);
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        if (isAccordionHovered) return;
        const timer = setInterval(() => {
            setActiveAccordion((prev) => (prev + 1) % 4);
        }, 4500);
        return () => clearInterval(timer);
    }, [isAccordionHovered]);

    useEffect(() => {
        // Fetch dynamic content from API
        const fetchContent = async () => {
            try {
                const [contentRes, statsRes] = await Promise.all([
                    fetch('/api/about/content'),
                    fetch('/api/about/stats')
                ]);

                const contentData = await contentRes.json();
                const statsData = await statsRes.json();

                setContent(contentData);
                setStats(Array.isArray(statsData) ? statsData : []);
            } catch (error) {
                console.error('Error fetching homepage about content:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchContent();

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                }
            },
            { threshold: 0.1 }
        );

        const section = document.getElementById("homepage-about");
        if (section) observer.observe(section);

        return () => {
            if (section) observer.unobserve(section);
        };
    }, []);

    const badge = content?.homepage_badge || "";
    const title = content?.homepage_title || "";
    const description = content?.homepage_description || "";
    const imageUrl = content?.homepage_image_url || "";
    const cardTitle = content?.homepage_card_title || "";
    const cardSubtitle = content?.homepage_card_subtitle || "";
    const displayStats = stats.length > 0 ? stats : [];

    const accordionItems = [
        {
            title: "Power that keeps up",
            body: description || "Enterprise-grade industrial printers, rugged mobile computers, and high-speed scanners built for continuous multi-shift warehouse and factory floor operations.",
        },
        {
            title: "Built for longevity",
            body: cardSubtitle || "Authorized OEM hardware from Zebra, Honeywell, TSC, and Sato backed by genuine spare parts and proactive annual maintenance contracts.",
        },
        {
            title: "Seamless ERP & WMS integration",
            body: "Deploy barcode and RFID tracking that connects directly with your existing warehouse management, inventory, and billing software.",
        },
        {
            title: "Nationwide enterprise support",
            body: cardTitle
                ? `${cardTitle} — Dedicated technical specialists helping manufacturing, logistics, healthcare, and retail teams minimize downtime.`
                : "Dedicated technical specialists helping manufacturing, logistics, healthcare, and retail teams minimize downtime.",
        },
    ];

    return (
        <section
            id="performance-accordion"
            className="py-12 sm:py-20 lg:py-28 bg-[#04163b] text-white relative overflow-hidden"
            onMouseEnter={() => setIsAccordionHovered(true)}
            onMouseLeave={() => setIsAccordionHovered(false)}
        >
            <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14 relative z-10">
                {/* Centered Blue Section Intro */}
                <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-16">
                    {badge && (
                        <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-2 sm:mb-3">
                            {badge}
                        </span>
                    )}
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight tracking-tight">
                        {title || "Performance that delivers"}
                    </h2>
                </div>

                {/* Full-Bleed Deep Blue Hardware Stage with Floating Frosted Accordion Cards on Left */}
                <div className="relative rounded-[16px] sm:rounded-[20px] overflow-hidden bg-[#061e4d] border border-white/10 min-h-[460px] sm:min-h-[540px] grid grid-cols-1 lg:grid-cols-12 items-center">
                    {/* Subtle Blue Ambient Glow */}
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_40%,rgba(0,120,212,0.24),transparent_60%)] pointer-events-none z-0" />

                    {/* Background Image with Blue Scrim (Hidden cleanly if URL fails) */}
                    {imageUrl && !imgError && (
                        <div className="absolute inset-0 z-0">
                            <Image
                                src={imageUrl}
                                alt="Warehouse Operations"
                                fill
                                className="object-cover opacity-35"
                                onError={() => setImgError(true)}
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-[#04163b]/95 via-[#04163b]/75 to-[#04163b]/35" />
                        </div>
                    )}

                    {/* Left Frosted Accordion Stack */}
                    <div className="lg:col-span-6 p-4 sm:p-8 lg:p-12 space-y-2.5 sm:space-y-3 relative z-10">
                        {accordionItems.map((item, idx) => {
                            const isOpen = activeAccordion === idx;
                            return (
                                <div
                                    key={item.title}
                                    className={`rounded-[12px] transition-all overflow-hidden backdrop-blur-md border ${isOpen
                                        ? "bg-[#0b2a66]/90 border-white/20"
                                        : "bg-[#0b2a66]/55 hover:bg-[#0b2a66]/75 border-white/10"
                                        }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => setActiveAccordion(idx)}
                                        className="w-full min-h-[48px] px-4 py-3.5 sm:px-6 sm:py-5 flex items-center justify-between gap-3 text-left cursor-pointer"
                                    >
                                        <span className="text-sm sm:text-lg lg:text-xl font-normal text-white leading-snug">
                                            {item.title}
                                        </span>
                                        {!isOpen && (
                                            <span className="text-white/70 text-lg sm:text-xl leading-none shrink-0">+</span>
                                        )}
                                    </button>
                                    {isOpen && (
                                        <div>
                                            <p className="px-4 pb-4 sm:px-6 sm:pb-5 text-xs sm:text-base font-light text-white/80 leading-relaxed">
                                                {item.body}
                                            </p>
                                            <div className="h-[3px] w-full bg-white/10">
                                                <div
                                                    key={`prog-${activeAccordion}-${isAccordionHovered}`}
                                                    className={`h-full bg-[#0078D4] ${isAccordionHovered ? "w-full" : "animate-accordion-progress"}`}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        <div className="pt-3 sm:pt-4">
                            <Link
                                href="/about"
                                className="inline-flex w-full sm:w-auto min-h-[44px] justify-center items-center px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                            >
                                Read our story
                            </Link>
                        </div>
                    </div>

                    {/* Right Stats & Visual Highlight */}
                    <div className="lg:col-span-6 p-4 pt-0 sm:p-8 sm:pt-0 lg:p-12 relative z-10 flex flex-col justify-end">
                        {displayStats.length > 0 && (
                            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                {displayStats.map((stat, index) => (
                                    <div
                                        key={index}
                                        className="bg-[#04163b]/70 backdrop-blur-md border border-white/15 rounded-[12px] p-3.5 sm:p-5"
                                    >
                                        <div className="text-xl xs:text-2xl sm:text-3xl xl:text-4xl font-light text-white mb-0.5 sm:mb-1 break-words">{stat.value}</div>
                                        <div className="text-[11px] sm:text-sm text-white/70 font-light leading-snug">{stat.label}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

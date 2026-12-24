"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";

import { Printer, Code, Tags, Settings, Monitor, CheckCircle2 } from "lucide-react";

const iconMap: Record<string, React.ReactNode> = {
    Printer: <Printer size={32} />,
    Code: <Code size={32} />,
    Tags: <Tags size={32} />,
    Settings: <Settings size={32} />,
    Monitor: <Monitor size={32} />,
};

export default function FeaturedServices() {
    const [isVisible, setIsVisible] = useState(false);
    const [services, setServices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchServices = async () => {
            try {
                const response = await fetch('/api/services');
                const data = await response.json();
                const parsedData = data.map((s: any) => ({
                    ...s,
                    features: typeof s.features === 'string' ? JSON.parse(s.features) : s.features
                }));
                setServices(parsedData);
            } catch (err) {
                console.error("Failed to fetch services:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchServices();
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                }
            },
            { threshold: 0.1 }
        );

        const section = document.getElementById("featured-services");
        if (section) observer.observe(section);

        return () => {
            if (section) observer.unobserve(section);
        };
    }, []);

    return (
        <section id="ai-carousel" className="py-12 sm:py-20 lg:py-28 bg-white relative overflow-x-clip">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                {/* Centered Surface Editorial Header */}
                <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-14">
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black leading-tight tracking-tight mb-3 sm:mb-4">
                        Achieve more with end-to-end AIDC
                    </h2>
                    <p className="text-sm sm:text-lg lg:text-xl font-light text-[#262626] leading-relaxed">
                        Perform, produce and innovate with enterprise barcode, RFID, and software solutions.
                    </p>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="animate-pulse space-y-4">
                                <div className="aspect-[16/10] sm:aspect-[4/3] bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px]" />
                                <div className="h-6 bg-gray-200 rounded w-2/3" />
                                <div className="h-4 bg-gray-100 rounded w-full" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={`grid grid-cols-1 sm:grid-cols-6 gap-5 sm:gap-6 lg:gap-7 transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-95'}`}>
                        {services.map((service, idx) => {
                            const total = services.length;
                            const isFeaturedWideSm = total % 2 === 1 && idx === total - 1;
                            const smSpanClass = total === 1 || isFeaturedWideSm ? "sm:col-span-6" : "sm:col-span-3";

                            let lgSpanClass = "lg:col-span-2";
                            if (total === 1) {
                                lgSpanClass = "lg:col-span-6";
                            } else if (total === 2 || total === 4) {
                                lgSpanClass = "lg:col-span-3";
                            } else if (total % 3 === 2 && idx >= total - 2) {
                                lgSpanClass = "lg:col-span-3";
                            } else if (total % 3 === 1 && idx >= total - 4) {
                                lgSpanClass = "lg:col-span-3";
                            }

                            const isHorizontalSmFeatured = isFeaturedWideSm && total > 1 && lgSpanClass !== "lg:col-span-3";

                            return (
                                <div
                                    key={service.slug}
                                    className={`group flex flex-col ${smSpanClass} ${lgSpanClass} ${isHorizontalSmFeatured ? "sm:grid sm:grid-cols-2 sm:gap-6 sm:items-center lg:flex lg:flex-col lg:items-stretch lg:gap-0 bg-[#F5F5F7]/70 sm:p-5 lg:p-0 lg:bg-transparent rounded-[20px]" : ""}`}
                                >
                                    {/* Rounded Media Card (16:10 on Phone, 4:3 on Tablet/Desktop) */}
                                    <Link
                                        href={`/services/${service.slug}`}
                                        className={`relative aspect-[16/10] sm:aspect-[4/3] w-full rounded-[16px] sm:rounded-[20px] overflow-hidden bg-[#041b44] block shrink-0 active:scale-[0.99] transition-transform ${isHorizontalSmFeatured ? "mb-4 sm:mb-0 lg:mb-5" : "mb-4 sm:mb-5"}`}
                                    >
                                        <Image
                                            src={service.image_url}
                                            alt={service.title}
                                            fill
                                            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                                            className="object-cover transition-transform duration-700 group-hover:scale-105 opacity-95"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#041b44]/60 via-transparent to-transparent" />
                                        <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-9 h-9 rounded-full bg-[#0078D4]/90 text-white flex items-center justify-center shadow-sm">
                                            <span className="scale-75">
                                                {iconMap[service.icon_name] || <Printer size={22} />}
                                            </span>
                                        </div>
                                    </Link>

                                    {/* Clean Captions */}
                                    <div className="flex flex-col flex-1">
                                        <h3 className="text-lg sm:text-xl lg:text-2xl font-normal text-black mb-1.5 sm:mb-2 leading-snug">
                                            {service.title}
                                        </h3>
                                        <p className="text-sm sm:text-base font-light text-[#424242] leading-relaxed line-clamp-3 mb-3">
                                            {service.description}
                                        </p>
                                        <div className="mt-auto pt-1">
                                            <Link
                                                href={`/services/${service.slug}`}
                                                className="inline-flex items-center gap-1 min-h-[36px] text-sm sm:text-[15px] font-normal text-[#0078D4] hover:underline"
                                            >
                                                <span>Explore solutions</span>
                                                <span aria-hidden="true" className="text-base leading-none">&rsaquo;</span>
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
    );
}

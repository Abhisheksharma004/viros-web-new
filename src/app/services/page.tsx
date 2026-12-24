"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import InquiryPopup from "@/components/InquiryPopup";
import {
    Printer,
    Code,
    Tags,
    Settings,
    Monitor,
    RefreshCcw,
    Palmtree,
    Check,
    Layers,
} from "lucide-react";

const ICON_MAP: Record<string, React.ReactElement> = {
    Printer: <Printer size={22} />,
    Code: <Code size={22} />,
    Tags: <Tags size={22} />,
    Settings: <Settings size={22} />,
    Monitor: <Monitor size={22} />,
    RefreshCcw: <RefreshCcw size={22} />,
    Palmtree: <Palmtree size={22} />,
};

interface PageContent {
    hero_badge: string;
    hero_title: string;
    hero_description: string;
    process_badge: string;
    process_title: string;
    process_description: string;
    process_steps: Array<{
        step: string;
        title: string;
        description: string;
    }>;
    cta_title: string;
    cta_description: string;
    cta_primary_button: string;
    cta_secondary_button: string;
    inquiry_product_name: string;
    inquiry_product_category: string;
    inquiry_product_description: string;
}

const safeParseList = (value: unknown) => {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

export default function ServicesPage() {
    const [services, setServices] = useState<any[]>([]);
    const [pageContent, setPageContent] = useState<PageContent | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isVisible, setIsVisible] = useState(false);
    const [isPopupOpen, setIsPopupOpen] = useState(false);

    useEffect(() => {
        setIsVisible(true);

        const fetchData = async () => {
            try {
                const timestamp = Date.now();

                const [servicesRes, contentRes] = await Promise.all([
                    fetch(`/api/services?_t=${timestamp}`, {
                        cache: "no-store",
                        headers: {
                            "Cache-Control": "no-cache, no-store, must-revalidate",
                            Pragma: "no-cache",
                        },
                    }),
                    fetch(`/api/services/content?_t=${timestamp}`, {
                        cache: "no-store",
                        headers: {
                            "Cache-Control": "no-cache, no-store, must-revalidate",
                            Pragma: "no-cache",
                        },
                    }),
                ]);

                if (servicesRes.ok) {
                    const servicesData = await servicesRes.json();
                    const activeServices = Array.isArray(servicesData)
                        ? servicesData
                              .filter((s: any) => s.status === "Active")
                              .map((s: any) => ({
                                  ...s,
                                  features: safeParseList(s.features),
                                  benefits: safeParseList(s.benefits),
                                  specifications: safeParseList(s.specifications),
                                  process: safeParseList(s.process),
                                  faqs: safeParseList(s.faqs),
                              }))
                        : [];
                    setServices(activeServices);
                }

                if (contentRes.ok) {
                    const contentData = await contentRes.json();
                    setPageContent(contentData);
                }
            } catch (err) {
                console.error("Failed to fetch data", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F9F7F1] p-6">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-[#0078D4] border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-medium text-[#424242]">Loading services...</p>
                </div>
            </div>
        );
    }

    const heroVisualSrc =
        services[0]?.image_url ||
        "https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&w=1000&q=80";
    const processSteps = pageContent?.process_steps || [];

    return (
        <div className="min-h-screen bg-white text-black antialiased overflow-x-clip">
            {/* Deep Blue Surface Hero Split */}
            <section className="relative bg-[#04163b] text-white py-12 sm:py-16 lg:py-24 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
                <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div
                        className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 transition-all duration-700 ${
                            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                        }`}
                    >
                        {/* Left Editorial Copy */}
                        <div className="lg:col-span-6">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-3">
                                {pageContent?.hero_badge || "Our Expertise"}
                            </span>

                            <h1 className="text-3xl sm:text-5xl lg:text-[52px] xl:text-[60px] font-light text-white leading-[1.08] tracking-tight mb-4 sm:mb-5 [&_span]:text-[#38bdf8]">
                                {pageContent?.hero_title ? (
                                    <span dangerouslySetInnerHTML={{ __html: pageContent.hero_title }} />
                                ) : (
                                    <>
                                        Complete AIDC,{" "}
                                        <span className="text-[#38bdf8]">IT Hardware &amp; Software Solutions</span>
                                    </>
                                )}
                            </h1>

                            <p className="text-sm sm:text-lg lg:text-xl font-light text-white/80 leading-relaxed max-w-2xl mb-7 sm:mb-8">
                                {pageContent?.hero_description ||
                                    "We provide end-to-end solutions for all your identification, warehouse automation, IT infrastructure, and enterprise tracking needs."}
                            </p>

                            <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3 sm:gap-5">
                                <a
                                    href="#services-catalog"
                                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                                >
                                    Explore Solutions
                                </a>
                                <button
                                    type="button"
                                    onClick={() => setIsPopupOpen(true)}
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline cursor-pointer"
                                >
                                    <span>{pageContent?.cta_primary_button || "Request a Quote"}</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </button>
                            </div>
                        </div>

                        {/* Right Frosted Service Showcase Card */}
                        <div className="lg:col-span-6">
                            <div className="rounded-[18px] sm:rounded-[22px] bg-white/[0.06] backdrop-blur-md border border-white/15 p-2.5 sm:p-3.5 shadow-2xl">
                                <div className="relative aspect-[16/10] w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-[#041b44]">
                                    <Image
                                        src={heroVisualSrc}
                                        alt={services[0]?.title || "Enterprise AIDC and IT Solutions"}
                                        fill
                                        priority
                                        sizes="(max-width: 1023px) 100vw, 50vw"
                                        className="object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/65 via-transparent to-transparent pointer-events-none" />
                                    <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#04163b]/85 backdrop-blur-md border border-white/15 text-white text-xs font-medium">
                                        <Layers className="w-4 h-4 text-[#38bdf8]" />
                                        <span>{services.length}+ Enterprise Service Domains</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Alternating 50/50 Surface Services Catalog */}
            <section id="services-catalog" className="py-12 sm:py-20 lg:py-24 bg-[#F9F7F1] border-b border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-10 sm:space-y-14">
                    {services.map((service, index) => {
                        const isReverse = index % 2 === 1;
                        return (
                            <article
                                key={service.id}
                                className="bg-white rounded-[18px] sm:rounded-[22px] border border-gray-200/80 overflow-hidden shadow-xs"
                            >
                                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                                    {/* Media Column */}
                                    <div
                                        className={`lg:col-span-6 p-3 sm:p-5 bg-[#F5F5F7] flex items-center ${
                                            isReverse ? "lg:order-2" : ""
                                        }`}
                                    >
                                        <Link
                                            href={`/services/${service.slug}`}
                                            className="relative aspect-[16/10] sm:aspect-[4/3] w-full rounded-[14px] sm:rounded-[16px] overflow-hidden bg-[#041b44] block group"
                                        >
                                            <Image
                                                src={
                                                    service.image_url ||
                                                    "https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&w=800&q=80"
                                                }
                                                alt={service.title}
                                                fill
                                                sizes="(max-width: 1023px) 100vw, 50vw"
                                                className="object-cover group-hover:scale-105 transition-transform duration-700"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/55 via-transparent to-transparent" />
                                            <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 w-10 h-10 rounded-full bg-[#0078D4] text-white flex items-center justify-center shadow-md">
                                                {ICON_MAP[service.icon_name] || <Printer size={20} />}
                                            </div>
                                        </Link>
                                    </div>

                                    {/* Content Column */}
                                    <div
                                        className={`lg:col-span-6 p-5 sm:p-8 lg:p-12 flex flex-col justify-center space-y-5 ${
                                            isReverse ? "lg:order-1" : ""
                                        }`}
                                    >
                                        <div className="space-y-2.5">
                                            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                                                Enterprise Service 0{index + 1}
                                            </span>
                                            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-light text-black leading-tight">
                                                {service.title}
                                            </h2>
                                            <p className="text-sm sm:text-base font-light text-[#424242] leading-relaxed">
                                                {service.description}
                                            </p>
                                        </div>

                                        {Array.isArray(service.features) && service.features.length > 0 && (
                                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                                {service.features.map((feature: string, i: number) => (
                                                    <li
                                                        key={i}
                                                        className="flex items-start gap-2.5 rounded-[12px] bg-[#F5F5F7] px-3.5 py-2.5 text-xs sm:text-sm text-[#262626]"
                                                    >
                                                        <span className="w-5 h-5 rounded-full bg-[#0078D4]/15 text-[#0078D4] flex items-center justify-center shrink-0 mt-0.5">
                                                            <Check className="w-3 h-3 stroke-[2.5]" />
                                                        </span>
                                                        <span className="leading-snug">{feature}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        <div className="pt-2 flex flex-wrap items-center gap-4">
                                            <Link
                                                href={`/services/${service.slug}`}
                                                className="inline-flex items-center justify-center min-h-[44px] w-full xs:w-auto px-6 py-2.5 rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium transition-all"
                                            >
                                                <span>Explore Solutions</span>
                                                <span aria-hidden="true" className="ml-1.5 text-base leading-none">&rsaquo;</span>
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => setIsPopupOpen(true)}
                                                className="inline-flex items-center justify-center min-h-[40px] w-full xs:w-auto text-sm text-[#0078D4] hover:underline font-normal cursor-pointer"
                                            >
                                                Request consultation &rsaquo;
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>

            {/* Deep Blue Process Stage */}
            {processSteps.length > 0 && (
                <section className="py-12 sm:py-20 lg:py-24 bg-[#04163b] text-white relative overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(0,120,212,0.22),transparent_55%)] pointer-events-none" />
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 relative z-10 space-y-10 sm:space-y-14">
                        <div className="text-center max-w-3xl mx-auto space-y-3">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
                                {pageContent?.process_badge || "Our Process"}
                            </span>
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white tracking-tight">
                                {pageContent?.process_title || "How We Deliver Excellence"}
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-white/75 leading-relaxed">
                                {pageContent?.process_description ||
                                    "Our proven methodology ensures that every deployment is tailored cleanly to your enterprise operations."}
                            </p>
                        </div>

                        <div
                            className={`grid grid-cols-1 sm:grid-cols-2 ${
                                processSteps.length === 3
                                    ? "lg:grid-cols-3"
                                    : processSteps.length === 4
                                    ? "lg:grid-cols-4"
                                    : "lg:grid-cols-4"
                            } gap-4 sm:gap-6`}
                        >
                            {processSteps.map((step, index) => (
                                <div
                                    key={index}
                                    className="bg-[#0b2a66]/75 backdrop-blur-md border border-white/15 rounded-[16px] sm:rounded-[20px] p-6 sm:p-7 flex flex-col justify-between space-y-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-3xl sm:text-4xl font-light text-[#38bdf8]">
                                            {String(step.step).padStart(2, "0")}
                                        </span>
                                        <span className="w-8 h-[2px] bg-[#0078D4] rounded-full" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg sm:text-xl font-medium text-white mb-2">
                                            {step.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-white/75 leading-relaxed">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Warm Cream Bottom CTA Card */}
            <section className="py-12 sm:py-20 bg-[#F9F7F1] border-t border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="rounded-[16px] sm:rounded-[20px] bg-[#04163b] text-white p-7 sm:p-12 lg:p-14 text-center space-y-5 sm:space-y-6 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(0,120,212,0.25),transparent_55%)] pointer-events-none" />
                        <div className="relative z-10 space-y-4 sm:space-y-5">
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight">
                                {pageContent?.cta_title || "Ready to Transform Your Business?"}
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-white/80 max-w-2xl mx-auto">
                                {pageContent?.cta_description ||
                                    "Contact us today for a free consultation and discover how our AIDC and IT solutions can streamline your operations."}
                            </p>
                            <div className="pt-1 sm:pt-2 flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center justify-center gap-3 sm:gap-5">
                                <button
                                    type="button"
                                    onClick={() => setIsPopupOpen(true)}
                                    className="inline-flex items-center justify-center min-h-[44px] px-7 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all cursor-pointer"
                                >
                                    {pageContent?.cta_primary_button || "Get a Custom Quote"}
                                </button>
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                                >
                                    <span>{pageContent?.cta_secondary_button || "Contact Our Team"}</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Inquiry Popup */}
            <InquiryPopup
                isOpen={isPopupOpen}
                onClose={() => setIsPopupOpen(false)}
                productName={pageContent?.inquiry_product_name || "AIDC & IT Solutions"}
                productCategory={pageContent?.inquiry_product_category || "Services"}
                productDescription={
                    pageContent?.inquiry_product_description ||
                    "Get a customized quote for our complete AIDC, IT Hardware & Software solutions tailored to your business needs."
                }
            />
        </div>
    );
}

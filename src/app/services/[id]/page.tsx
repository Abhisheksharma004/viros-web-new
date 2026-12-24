import pool from "@/lib/db";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
    Printer,
    Code,
    Tags,
    Settings,
    Monitor,
    ArrowLeft,
    Check,
    Building2,
} from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const iconMap: Record<string, React.ReactNode> = {
    Printer: <Printer size={24} />,
    Code: <Code size={24} />,
    Tags: <Tags size={24} />,
    Settings: <Settings size={24} />,
    Monitor: <Monitor size={24} />,
};

const safeParseArray = (value: unknown) => {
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

export async function generateStaticParams() {
    try {
        const [rows]: any = await pool.query("SELECT slug as id FROM services");
        return rows;
    } catch (error: any) {
        if (error?.code !== "ECONNREFUSED") {
            console.error("Error in generateStaticParams:", error);
        }
        return [];
    }
}

export default async function ServiceDetailsPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    const [rows]: any = await pool.query("SELECT * FROM services WHERE slug = ?", [id]);
    const service = rows[0];

    if (!service) {
        notFound();
    }

    const benefits = safeParseArray(service.benefits);
    const specifications = safeParseArray(service.specifications);
    const process = safeParseArray(service.process);
    const faqs = safeParseArray(service.faqs);
    const brands = safeParseArray(service.brands);
    const products = safeParseArray(service.products);
    const useCases = safeParseArray(service.useCases);

    return (
        <div className="min-h-screen bg-white text-black antialiased overflow-x-clip">
            {/* Deep Blue Surface Hero Split */}
            <section className="relative bg-[#04163b] text-white py-12 sm:py-16 lg:py-24 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
                <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
                        <div className="lg:col-span-6">
                            <Link
                                href="/services"
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-normal text-white/75 hover:text-white transition-colors mb-4"
                            >
                                <ArrowLeft className="w-4 h-4" /> Back to Services
                            </Link>

                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/25 border border-[#0078D4]/45 text-[#38bdf8] flex items-center justify-center shrink-0">
                                    {iconMap[service.icon_name] || <Printer size={24} />}
                                </div>
                                <span className="text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
                                    Enterprise Solution
                                </span>
                            </div>

                            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-light text-white leading-[1.06] tracking-tight mb-4 sm:mb-5">
                                {service.title}
                            </h1>

                            <p className="text-sm sm:text-lg lg:text-xl font-light text-white/80 leading-relaxed max-w-2xl mb-7 sm:mb-8">
                                {service.description}
                            </p>

                            <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3 sm:gap-5">
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                                >
                                    Request Custom Quote
                                </Link>
                                <Link
                                    href="/products"
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                                >
                                    <span>Browse Hardware</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>

                        {/* Right Showcase Frame */}
                        <div className="lg:col-span-6">
                            <div className="rounded-[18px] sm:rounded-[22px] bg-white/[0.06] backdrop-blur-md border border-white/15 p-2.5 sm:p-3.5 shadow-2xl">
                                <div className="relative aspect-[16/10] w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-[#041b44]">
                                    <Image
                                        src={
                                            service.image_url ||
                                            "https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&w=1000&q=80"
                                        }
                                        alt={service.title}
                                        fill
                                        priority
                                        sizes="(max-width: 1023px) 100vw, 50vw"
                                        className="object-cover"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Partner Brands Bar */}
            {brands.length > 0 && (
                <section className="py-10 sm:py-12 bg-[#F9F7F1] border-b border-gray-200/80">
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                        <span className="block text-center text-xs font-medium uppercase tracking-widest text-[#0078D4] mb-6 sm:mb-8">
                            Trusted Partner Brands
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8 items-center">
                            {brands.map((brand: any, idx: number) => (
                                <div
                                    key={brand.name || idx}
                                    className="flex items-center justify-center p-2 hover:scale-105 transition-transform"
                                >
                                    <div className="relative h-12 w-32 sm:w-36">
                                        <Image
                                            src={brand.logo}
                                            alt={brand.name || "Partner Brand"}
                                            fill
                                            className="object-contain"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Overview, Specifications & Key Benefits */}
            <section className="py-12 sm:py-20 lg:py-24 bg-white">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                        {/* Overview & Technical Specs */}
                        <div className="lg:col-span-6 space-y-8">
                            <div>
                                <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block mb-2">
                                    Solution Architecture
                                </span>
                                <h2 className="text-2xl sm:text-4xl font-light text-black mb-5">
                                    Overview
                                </h2>
                                <div className="text-sm sm:text-base font-light text-[#424242] leading-relaxed whitespace-pre-wrap">
                                    {service.long_description}
                                </div>
                            </div>

                            {specifications.length > 0 && (
                                <div className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] border border-gray-200/70 overflow-hidden">
                                    <div className="px-5 sm:px-6 py-4 border-b border-gray-200/80 font-medium text-base text-black">
                                        Technical Specifications
                                    </div>
                                    <div className="p-5 sm:p-6">
                                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                                            {specifications.map((spec: any, idx: number) => (
                                                <div
                                                    key={spec.label || idx}
                                                    className="border-b border-gray-200/60 pb-3 last:border-0 sm:last:border-b"
                                                >
                                                    <dt className="text-[11px] font-medium text-[#616161] uppercase tracking-wider">
                                                        {spec.label}
                                                    </dt>
                                                    <dd className="mt-1 text-sm sm:text-base font-medium text-black">
                                                        {spec.value}
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Key Benefits */}
                        <div className="lg:col-span-6">
                            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block mb-2">
                                Enterprise Value
                            </span>
                            <h2 className="text-2xl sm:text-4xl font-light text-black mb-6">
                                Key Benefits
                            </h2>
                            <div className="grid grid-cols-1 gap-4">
                                {benefits.map((benefit: any, idx: number) => (
                                    <div
                                        key={benefit.title || idx}
                                        className="flex items-start gap-4 p-5 sm:p-6 bg-[#F5F5F7] rounded-[16px] border border-gray-200/60"
                                    >
                                        <div className="shrink-0 w-9 h-9 rounded-full bg-[#0078D4]/15 text-[#0078D4] flex items-center justify-center mt-0.5">
                                            <Check className="w-4 h-4 stroke-[2.2]" />
                                        </div>
                                        <div>
                                            <h3 className="text-base sm:text-lg font-medium text-black mb-1">
                                                {benefit.title}
                                            </h3>
                                            <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                                                {benefit.description}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Featured Products */}
            {products.length > 0 && (
                <section className="py-12 sm:py-20 bg-[#F9F7F1] border-y border-gray-200/80">
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-10">
                        <div className="text-center max-w-3xl mx-auto space-y-2.5">
                            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                                Recommended Systems
                            </span>
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                                Featured Products &amp; Solutions
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-[#424242]">
                                Explore hardware and software components tailored to this solution domain.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                            {products.map((product: any, idx: number) => (
                                <div
                                    key={product.name || idx}
                                    className="group bg-white rounded-[16px] sm:rounded-[20px] overflow-hidden border border-gray-200/80 hover:border-[#0078D4]/40 hover:shadow-md transition-all flex flex-col"
                                >
                                    <div className="relative aspect-[16/10] bg-[#F5F5F7] overflow-hidden">
                                        <Image
                                            src={product.image || product.image_url}
                                            alt={product.name}
                                            fill
                                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                        {product.category && (
                                            <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#04163b]/85 text-white text-[11px] font-medium">
                                                {product.category}
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-5 flex-1">
                                        <h3 className="text-base sm:text-lg font-medium text-black mb-1.5 group-hover:text-[#0078D4] transition-colors">
                                            {product.name}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                                            {product.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Industry Use Cases */}
            {useCases.length > 0 && (
                <section className="py-12 sm:py-20 bg-white">
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-10">
                        <div className="text-center max-w-3xl mx-auto space-y-2.5">
                            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                                Real-World Deployment
                            </span>
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                                Industry Use Cases
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-[#424242]">
                                See how businesses across industries solve operational bottlenecks with VIROS.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                            {useCases.map((useCase: any, idx: number) => (
                                <div
                                    key={useCase.industry || idx}
                                    className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-6 sm:p-7 border border-gray-200/70 space-y-4"
                                >
                                    <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center">
                                        <Building2 className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-lg sm:text-xl font-medium text-black">
                                        {useCase.industry}
                                    </h3>
                                    <div className="space-y-3 pt-1">
                                        <div>
                                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                Challenge
                                            </span>
                                            <p className="text-xs sm:text-sm font-light text-[#424242] mt-1 leading-relaxed">
                                                {useCase.scenario}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0078D4]">
                                                Solution
                                            </span>
                                            <p className="text-xs sm:text-sm font-light text-[#262626] mt-1 leading-relaxed">
                                                {useCase.solution}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Deep Blue Process Stage */}
            {process.length > 0 && (
                <section className="py-12 sm:py-20 bg-[#04163b] text-white relative overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(0,120,212,0.22),transparent_55%)] pointer-events-none" />
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 relative z-10 space-y-10">
                        <div className="text-center max-w-3xl mx-auto space-y-2.5">
                            <span className="text-xs font-medium uppercase tracking-widest text-[#38bdf8] block">
                                Workflow
                            </span>
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white tracking-tight">
                                Our Service Process
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                            {process.map((step: any, idx: number) => (
                                <div
                                    key={step.title || idx}
                                    className="bg-[#0b2a66]/75 backdrop-blur-md border border-white/15 rounded-[16px] sm:rounded-[20px] p-6 sm:p-7 flex flex-col justify-between space-y-4"
                                >
                                    <span className="text-3xl font-light text-[#38bdf8]">
                                        {String(step.step || idx + 1).padStart(2, "0")}
                                    </span>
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

            {/* FAQs Section */}
            {faqs.length > 0 && (
                <section className="py-12 sm:py-20 bg-white">
                    <div className="max-w-4xl mx-auto px-4 sm:px-8 lg:px-10">
                        <h2 className="text-2xl sm:text-[32px] font-light text-black pb-6 border-b border-gray-200">
                            Frequently asked questions
                        </h2>
                        <div className="divide-y divide-gray-200 border-b border-gray-200">
                            {faqs.map((faq: any, idx: number) => (
                                <div key={faq.question || idx} className="py-5 space-y-2">
                                    <h3 className="text-base sm:text-xl font-normal text-black">
                                        {faq.question}
                                    </h3>
                                    <p className="text-sm sm:text-base font-light text-[#424242] leading-relaxed">
                                        {faq.answer}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Bottom Deep Blue CTA Banner */}
            <section className="py-12 sm:py-20 bg-[#F9F7F1] border-t border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="rounded-[16px] sm:rounded-[20px] bg-[#04163b] text-white p-7 sm:p-12 lg:p-14 text-center space-y-5 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(0,120,212,0.25),transparent_55%)] pointer-events-none" />
                        <div className="relative z-10 space-y-4">
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight">
                                Ready to upgrade your operations?
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-white/80 max-w-2xl mx-auto">
                                Get a custom quote for {service.title} today. Our specialists are ready to assist your team.
                            </p>
                            <div className="pt-2">
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center min-h-[44px] px-7 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                                >
                                    Contact Us Now
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

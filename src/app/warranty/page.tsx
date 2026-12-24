"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    ShieldCheck,
    ScanBarcode,
    CheckCircle2,
    AlertCircle,
    XCircle,
    Zap,
    Headphones,
    ArrowRight,
    HelpCircle,
} from "lucide-react";

const COVERAGE_PLANS = [
    {
        icon: ShieldCheck,
        title: "1-Year Standard",
        description:
            "Comprehensive coverage on genuine OEM parts, printhead mechanisms, and certified technical labor for manufacturing defects.",
    },
    {
        icon: Zap,
        title: "Express Replacement",
        description:
            "Standby or express replacement hardware options keep critical warehouse and factory operations running smoothly without downtime.",
    },
    {
        icon: Headphones,
        title: "24/7 Tech Support",
        description:
            "Direct access to our certified enterprise engineering desk for firmware recovery, calibration, and dispatch follow-ups.",
    },
];

export default function WarrantyPage() {
    const [isVisible, setIsVisible] = useState(false);
    const [serial, setSerial] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "active" | "expired" | "invalid">("idle");
    const [resultData, setResultData] = useState<any>(null);

    useEffect(() => {
        setIsVisible(true);
    }, []);

    const handleCheck = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!serial.trim()) return;
        setStatus("loading");

        try {
            const response = await fetch("/api/warranties/check", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ serial_number: serial.trim() }),
            });

            if (response.ok) {
                const data = await response.json();
                setStatus(data.status as "active" | "expired");
                setResultData(data);
            } else {
                setStatus("invalid");
                setResultData(null);
            }
        } catch (error) {
            console.error("Error checking warranty:", error);
            setStatus("invalid");
            setResultData(null);
        }
    };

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
                        {/* Left Editorial Content */}
                        <div className="lg:col-span-6">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-3">
                                Official Support &amp; Protection
                            </span>

                            <h1 className="text-3xl sm:text-5xl lg:text-[56px] xl:text-[62px] font-light text-white leading-[1.06] tracking-tight mb-4 sm:mb-5">
                                Check hardware warranty &amp; AMC status
                            </h1>

                            <p className="text-sm sm:text-lg lg:text-xl font-light text-white/80 leading-relaxed max-w-2xl mb-7 sm:mb-8">
                                Verify genuine OEM warranty coverage and Annual Maintenance Contract eligibility instantly using your device serial number.
                            </p>

                            <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3 sm:gap-5">
                                <a
                                    href="#warranty-checker"
                                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                                >
                                    Verify Serial Number
                                </a>
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                                >
                                    <span>Contact Technical Desk</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>

                        {/* Right Frosted Hardware Showcase Card */}
                        <div className="lg:col-span-6">
                            <div className="rounded-[18px] sm:rounded-[22px] bg-white/[0.06] backdrop-blur-md border border-white/15 p-2.5 sm:p-3.5 shadow-2xl">
                                <div className="relative aspect-[16/10] w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-[#F5F5F7]">
                                    <Image
                                        src="/partner-products/inflow-security.jpg"
                                        alt="VIROS Enterprise Hardware Protection"
                                        fill
                                        priority
                                        sizes="(max-width: 1023px) 100vw, 50vw"
                                        className="object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/70 via-transparent to-transparent pointer-events-none" />
                                    <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#04163b]/85 backdrop-blur-md border border-white/15 text-white text-xs font-medium">
                                        <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                                        <span>100% Genuine OEM Serial Lookup</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Warm Cream Warranty Serial Lookup Card */}
            <section id="warranty-checker" className="py-10 sm:py-16 lg:py-20 bg-[#F9F7F1] border-b border-gray-200/80">
                <div className="max-w-4xl mx-auto px-4 sm:px-8">
                    <div className="bg-white rounded-[18px] sm:rounded-[22px] border border-gray-200/80 shadow-sm p-5 sm:p-10 lg:p-12 space-y-7">
                        <div className="text-center space-y-2">
                            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                                Instant Verification
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-light text-black">
                                Serial Number Lookup
                            </h2>
                        </div>

                        {/* Subtle Help Info Box */}
                        <div className="bg-[#F5F5F7] border border-gray-200/80 rounded-[14px] p-4 sm:p-5 flex items-start sm:items-center gap-3.5">
                            <div className="w-9 h-9 rounded-[10px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center shrink-0">
                                <HelpCircle className="w-5 h-5" />
                            </div>
                            <p className="text-xs sm:text-sm font-light text-[#262626] leading-relaxed">
                                Need help finding your Serial Number? Check the barcode sticker on the back or bottom panel of your device, or on the original invoice.
                            </p>
                        </div>

                        {/* Search Input & Button */}
                        <form onSubmit={handleCheck} className="space-y-4">
                            <label className="text-xs font-semibold text-[#262626] block">
                                Enter Serial Number <span className="text-red-500">*</span>
                            </label>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <div className="relative flex-1">
                                    <ScanBarcode className="w-5 h-5 text-[#616161] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        required
                                        type="text"
                                        value={serial}
                                        onChange={(e) => setSerial(e.target.value)}
                                        className="w-full min-h-[48px] pl-12 pr-4 py-3 rounded-full sm:rounded-[12px] bg-white border border-gray-300 text-sm sm:text-base font-mono placeholder:font-sans focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none transition-all"
                                        placeholder="Enter device serial number"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={status === "loading"}
                                    className="min-h-[48px] px-8 py-3 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white font-medium text-sm rounded-full transition-all disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                                >
                                    {status === "loading" ? (
                                        <>
                                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span>Verifying...</span>
                                        </>
                                    ) : (
                                        <span>Check Status</span>
                                    )}
                                </button>
                            </div>
                        </form>

                        {/* Status Result Cards */}
                        {status === "active" && resultData && (
                            <div className="bg-emerald-50 border border-emerald-200/80 rounded-[16px] p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 animate-fadeIn">
                                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                    <CheckCircle2 className="w-6 h-6" />
                                </div>
                                <div className="flex-1 text-center sm:text-left space-y-1.5">
                                    <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold uppercase tracking-wider">
                                        Warranty Active
                                    </div>
                                    <h3 className="text-lg sm:text-xl font-medium text-black">
                                        {resultData.product}
                                    </h3>
                                    <div className="flex flex-wrap justify-center sm:justify-start gap-x-5 gap-y-1 text-xs sm:text-sm text-emerald-900/80 pt-1">
                                        <span>
                                            <strong className="font-semibold">Coverage Type:</strong> {resultData.type}
                                        </span>
                                        <span>
                                            <strong className="font-semibold">Valid Until:</strong> {resultData.expiry}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {status === "expired" && resultData && (
                            <div className="bg-amber-50 border border-amber-200/80 rounded-[16px] p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 animate-fadeIn">
                                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                    <AlertCircle className="w-6 h-6" />
                                </div>
                                <div className="flex-1 text-center sm:text-left space-y-1.5">
                                    <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold uppercase tracking-wider">
                                        Warranty Expired
                                    </div>
                                    <h3 className="text-lg sm:text-xl font-medium text-black">
                                        {resultData.product}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-amber-900/80">
                                        Expired on: <strong>{resultData.expiry}</strong>
                                    </p>
                                    <div className="pt-2">
                                        <Link
                                            href="/contact"
                                            className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#0078D4] hover:underline"
                                        >
                                            <span>Request AMC renewal or service support</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        )}

                        {status === "invalid" && (
                            <div className="bg-rose-50 border border-rose-200/80 rounded-[16px] p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 animate-fadeIn">
                                <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                                    <XCircle className="w-6 h-6" />
                                </div>
                                <div className="flex-1 text-center sm:text-left space-y-1">
                                    <h3 className="text-base sm:text-lg font-medium text-rose-900">
                                        Serial Number Not Found
                                    </h3>
                                    <p className="text-xs sm:text-sm text-rose-700 leading-relaxed">
                                        We couldn&apos;t locate a record for &ldquo;<span className="font-mono font-semibold">{serial}</span>&rdquo;. Please double-check the serial number or contact our support desk with your invoice details.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="pt-4 border-t border-gray-100 flex flex-col xs:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-[#616161]">
                            <span>Having trouble verifying your device?</span>
                            <Link
                                href="/contact"
                                className="inline-flex items-center gap-1 font-medium text-[#0078D4] hover:underline"
                            >
                                <span>Contact Support Team</span>
                                <span aria-hidden="true">&rsaquo;</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Coverage Plans Overview */}
            <section className="py-12 sm:py-20 bg-white">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2.5">
                        <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                            Hardware Protection
                        </span>
                        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                            Coverage you can count on
                        </h2>
                        <p className="text-sm sm:text-lg font-light text-[#424242]">
                            Our warranty and AMC plans ensure your business keeps running smoothly with minimal downtime.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                        {COVERAGE_PLANS.map((plan) => {
                            const Icon = plan.icon;
                            return (
                                <div
                                    key={plan.title}
                                    className="p-6 sm:p-8 rounded-[16px] sm:rounded-[20px] bg-[#F5F5F7] border border-gray-200/70 hover:border-[#0078D4]/30 transition-colors space-y-4"
                                >
                                    <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg sm:text-xl font-medium text-black mb-2">
                                            {plan.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                                            {plan.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Bottom Deep Blue AMC CTA Banner */}
            <section className="py-12 sm:py-20 bg-[#F9F7F1] border-t border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="rounded-[16px] sm:rounded-[20px] bg-[#04163b] text-white p-7 sm:p-12 lg:p-14 text-center space-y-5 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(0,120,212,0.25),transparent_55%)] pointer-events-none" />
                        <div className="relative z-10 space-y-4">
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight">
                                Need an Annual Maintenance Contract?
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-white/80 max-w-2xl mx-auto">
                                Protect all your printers, scanners, servers, and workstations under a single responsive SLA with preventive visits.
                            </p>
                            <div className="pt-2 flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center justify-center gap-3 sm:gap-5">
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center min-h-[44px] px-7 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                                >
                                    Request AMC Proposal
                                </Link>
                                <Link
                                    href="/services"
                                    className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                                >
                                    <span>Explore Services</span>
                                    <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

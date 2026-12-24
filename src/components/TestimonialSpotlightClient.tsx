"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Testimonial {
    id?: number;
    name: string;
    role: string;
    company: string;
    content: string;
    rating: number;
}

export default function TestimonialSpotlightClient({ testimonials }: { testimonials: Testimonial[] }) {
    const [activeIdx, setActiveIdx] = useState(0);
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        if (!isAutoPlaying || isHovered || !testimonials || testimonials.length <= 1) return;
        const timer = setInterval(() => {
            setActiveIdx((i) => (i + 1) % testimonials.length);
        }, 4500);
        return () => clearInterval(timer);
    }, [isAutoPlaying, isHovered, testimonials]);

    if (!testimonials || testimonials.length === 0) return null;

    const current = testimonials[activeIdx];
    const avgRating = (
        testimonials.reduce((sum, t) => sum + (Number(t.rating) || 5), 0) / testimonials.length
    ).toFixed(1);

    return (
        <section
            id="testimonial-spotlight"
            className="py-12 sm:py-20 lg:py-28 bg-[#04163b] text-white relative overflow-hidden"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Subtle Dark Hardware Sheen */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_35%,rgba(0,120,212,0.18),transparent_55%)] pointer-events-none" />

            <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14 relative z-10 flex flex-col justify-between min-h-[420px] sm:min-h-[480px] gap-8 sm:gap-12">
                {/* Top-Left Title */}
                <div className="max-w-xl space-y-3 sm:space-y-4">
                    <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
                        Customer Feedback
                    </span>
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight tracking-tight">
                        Built with the future in mind.
                    </h2>
                    <p className="text-sm sm:text-base font-light text-white/75">
                        Hear how enterprise teams transform warehouse and supply chain operations with VIROS.
                    </p>
                </div>

                {/* Bottom Grid: Quote Card (Left) + Executive Trust Summary (Right) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                    {/* Left Frosted Blue Quote Card + Action Bar */}
                    <div className="lg:col-span-8 space-y-3">
                        <div className="bg-[#0b2a66]/80 backdrop-blur-md border border-white/15 rounded-[14px] overflow-hidden">
                            <div className="h-[3px] w-full bg-white/10">
                                <div
                                    key={`testimonial-prog-${activeIdx}-${isHovered}`}
                                    className={`h-full bg-[#0078D4] ${isHovered || !isAutoPlaying ? "w-full" : "animate-accordion-progress"}`}
                                />
                            </div>
                            <div
                                key={activeIdx}
                                className="p-6 sm:p-8 space-y-5 min-h-[200px] flex flex-col justify-between transition-opacity duration-500"
                            >
                                <div className="space-y-4">
                                    <div className="flex items-center gap-1 text-[#0078D4]">
                                        {[...Array(5)].map((_, i) => (
                                            <svg key={i} className={`w-4 h-4 ${i < current.rating ? "fill-current" : "text-white/20 fill-current"}`} viewBox="0 0 20 20">
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                        ))}
                                    </div>
                                    <p className="text-lg sm:text-[22px] font-light text-white leading-relaxed">
                                        &ldquo;{current.content}&rdquo;
                                    </p>
                                </div>
                                <div className="flex items-center gap-3 pt-2">
                                    <div className="w-9 h-9 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 flex items-center justify-center text-xs font-semibold text-[#38bdf8] shrink-0">
                                        {current.name?.[0] || "C"}
                                    </div>
                                    <div className="text-xs sm:text-sm text-white/75 font-light">
                                        <span className="font-medium text-white">{current.name}</span>
                                        {current.role && (
                                            <span className="block sm:inline">
                                                <span className="hidden sm:inline"> &mdash; </span>
                                                {current.role}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Separate Frosted Blue Action Bar */}
                        <div className="bg-[#0b2a66]/80 backdrop-blur-md border border-white/15 rounded-[14px] px-4 py-3.5 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                            <span className="text-base sm:text-xl font-light text-white">
                                Do more with VIROS
                            </span>
                            <Link
                                href="/contact"
                                className="inline-flex w-full xs:w-auto justify-center items-center min-h-[42px] px-5 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                            >
                                Contact our team
                            </Link>
                        </div>
                    </div>

                    {/* Right Side: Executive Satisfaction Card & Quick Story Switcher (Responsive on Mobile & Desktop) */}
                    <div className="lg:col-span-4">
                        <div className="bg-[#0b2a66]/65 backdrop-blur-md border border-white/15 rounded-[14px] p-5 sm:p-6 space-y-4 sm:space-y-5">
                            <div className="flex items-baseline justify-between border-b border-white/10 pb-3.5 sm:pb-4">
                                <div>
                                    <div className="text-3xl sm:text-4xl font-light text-white">{avgRating}</div>
                                    <div className="text-[11px] sm:text-xs text-white/60 mt-0.5 sm:mt-1">Average Client Rating</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-base sm:text-lg font-light text-[#38bdf8]">{testimonials.length}+</div>
                                    <div className="text-[11px] sm:text-xs text-white/60">Verified Reviews</div>
                                </div>
                            </div>

                            {testimonials.length > 1 && (
                                <div className="space-y-2">
                                    <div className="text-[11px] uppercase tracking-wider text-white/50">
                                        Switch Story
                                    </div>
                                    <div className="flex lg:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-0.5">
                                        {testimonials.map((item, idx) => {
                                            const isActive = idx === activeIdx;
                                            return (
                                                <button
                                                    key={item.id || idx}
                                                    type="button"
                                                    title={item.name}
                                                    onClick={() => {
                                                        setActiveIdx(idx);
                                                        setIsAutoPlaying(false);
                                                    }}
                                                    className={`px-3 py-1.5 min-h-[34px] rounded-full text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer border ${isActive
                                                        ? "bg-[#0078D4] border-[#0078D4] text-white font-medium"
                                                        : "bg-white/5 border-white/10 text-white/70 hover:bg-white/15 hover:text-white"
                                                        }`}
                                                >
                                                    {item.name.split(" ")[0]}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

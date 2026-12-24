"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DashboardHeroSlide } from "@/lib/employeeDashboard";
import BirthdayWishCard from "@/components/employee-dashboard/BirthdayWishCard";
import CorporateEventCard from "@/components/admin-dashboard/CorporateEventCard";
import HeroVortexBackground from "@/components/employee-dashboard/HeroVortexBackground";

const HERO_GRADIENT = "linear-gradient(135deg, #04163b 0%, #072357 62%, #0078D4 100%)";

const BIRTHDAY_DOT = {
    "birthday-today": { active: "bg-rose-300", idle: "bg-rose-300/40" },
    "birthday-soon": { active: "bg-violet-300", idle: "bg-violet-300/40" },
} as const;

const BADGE_STYLES = {
    emerald: "border-emerald-400/30 bg-emerald-500/20 text-emerald-200",
    amber: "border-amber-400/35 bg-amber-500/25 text-amber-100",
    cyan: "border-[#38bdf8]/40 bg-[#0078D4]/30 text-[#e0f2fe]",
    rose: "border-white/30 bg-white/20 text-white",
} as const;

const DOT_ACTIVE = "w-6 bg-[#0078D4]";
const DOT_IDLE = "w-2 bg-gray-300";
const AUTO_PLAY_MS = 5000;

const HERO_SECTION_CLASS =
    "relative flex h-full min-h-[9.5rem] flex-col overflow-hidden rounded-[10px] border border-white/10 shadow-sm sm:min-h-[12.25rem]";

function BirthdaySlideLayout({ slide, isActive }: { slide: DashboardHeroSlide; isActive: boolean }) {
    return (
        <BirthdayWishCard
            id={slide.id}
            variant={slide.variant === "birthday-today" ? "birthday-today" : "birthday-soon"}
            vortexActive={isActive}
            eyebrow={slide.eyebrow}
            title={slide.title}
            subtitle={slide.subtitle}
            badgeText={slide.badge?.text ?? ""}
            hint={slide.birthdayHint}
            initials={slide.birthdayInitials ?? "?"}
            profilePhotoUrl={slide.birthdayPhotoUrl}
            className="h-full rounded-[10px]"
        />
    );
}

function DefaultSlideCard({ slide, isActive }: { slide: DashboardHeroSlide; isActive: boolean }) {
    const content = (
        <section
            className={`${HERO_SECTION_CLASS} border-white/10`}
            style={{ background: HERO_GRADIENT }}
        >
            <HeroVortexBackground theme="default" active={isActive} />
            <div className="relative z-10 flex flex-1 flex-col justify-between px-3.5 py-3 sm:px-5 sm:py-4">
                <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8] sm:text-[11px]">
                            {slide.eyebrow}
                        </p>
                        <h2 className="mt-0.5 text-lg font-semibold leading-snug tracking-tight text-white sm:text-2xl">
                            {slide.title}
                        </h2>
                        <p className="mt-0.5 line-clamp-2 text-xs text-white/75 sm:mt-1 sm:text-sm">
                            {slide.subtitle}
                        </p>
                    </div>
                    {slide.badge ? (
                        <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:px-2.5 sm:py-1 sm:text-xs ${BADGE_STYLES[slide.badge.variant]}`}
                        >
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current opacity-90" />
                            {slide.badge.text}
                        </span>
                    ) : null}
                </div>

                {slide.metrics.length > 0 ? (
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:mt-3.5 sm:gap-2.5">
                        {slide.metrics.map((m) => (
                            <div
                                key={m.label}
                                className="min-w-0 rounded-[6px] border border-white/15 bg-white/[0.08] px-1.5 py-2 text-center backdrop-blur-sm sm:px-3 sm:py-2.5"
                            >
                                <p className="truncate text-sm font-bold text-white sm:text-lg">{m.value}</p>
                                <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-wider text-white/60 sm:text-[10px]">
                                    {m.label}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : null}
            </div>
        </section>
    );

    if (slide.href) {
        return (
            <Link href={slide.href} className="block h-full touch-manipulation active:opacity-95">
                {content}
            </Link>
        );
    }

    return content;
}

function HeroSlideCard({ slide, isActive }: { slide: DashboardHeroSlide; isActive: boolean }) {
    if (slide.customContent) {
        return <>{slide.customContent}</>;
    }

    const isBirthday = slide.variant === "birthday-today" || slide.variant === "birthday-soon";

    if (isBirthday) {
        return <BirthdaySlideLayout slide={slide} isActive={isActive} />;
    }

    if (slide.variant === "corporate-event" && slide.corporateEvent) {
        return <CorporateEventCard event={slide.corporateEvent} vortexActive={isActive} className="h-full rounded-[10px]" />;
    }

    return <DefaultSlideCard slide={slide} isActive={isActive} />;
}

function birthdayDotClass(slide: DashboardHeroSlide, isActive: boolean) {
    if (slide.variant === "birthday-today") {
        const d = BIRTHDAY_DOT["birthday-today"];
        return isActive ? `w-6 ${d.active}` : `w-2 ${d.idle}`;
    }
    if (slide.variant === "birthday-soon") {
        const d = BIRTHDAY_DOT["birthday-soon"];
        return isActive ? `w-6 ${d.active}` : `w-2 ${d.idle}`;
    }
    if (slide.variant === "corporate-event") {
        return isActive ? "w-6 bg-cyan-300" : "w-2 bg-cyan-300/40";
    }
    return isActive ? DOT_ACTIVE : DOT_IDLE;
}

type DashboardHeroSliderProps = {
    slides: DashboardHeroSlide[];
};

export default function DashboardHeroSlider({ slides }: DashboardHeroSliderProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const autoPlayPausedRef = useRef(false);
    const [activeIndex, setActiveIndex] = useState(0);

    const syncActiveFromScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el || el.offsetWidth <= 0) return;
        const index = Math.round(el.scrollLeft / el.offsetWidth);
        setActiveIndex(Math.min(Math.max(index, 0), slides.length - 1));
    }, [slides.length]);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        el.addEventListener("scroll", syncActiveFromScroll, { passive: true });
        return () => el.removeEventListener("scroll", syncActiveFromScroll);
    }, [syncActiveFromScroll]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setActiveIndex(0);
            scrollRef.current?.scrollTo({ left: 0 });
        }, 0);
        return () => window.clearTimeout(timer);
    }, [slides]);

    const goToSlide = useCallback(
        (index: number) => {
            const el = scrollRef.current;
            if (!el) return;
            const next = Math.min(Math.max(index, 0), slides.length - 1);
            el.scrollTo({ left: next * el.offsetWidth, behavior: "smooth" });
            setActiveIndex(next);
        },
        [slides.length],
    );

    useEffect(() => {
        if (slides.length <= 1) return;

        const timer = window.setInterval(() => {
            if (autoPlayPausedRef.current) return;
            setActiveIndex((current) => {
                const next = current >= slides.length - 1 ? 0 : current + 1;
                const el = scrollRef.current;
                if (el) {
                    el.scrollTo({ left: next * el.offsetWidth, behavior: "smooth" });
                }
                return next;
            });
        }, AUTO_PLAY_MS);

        return () => window.clearInterval(timer);
    }, [slides.length]);

    const pauseAutoPlay = () => {
        autoPlayPausedRef.current = true;
    };

    const resumeAutoPlay = () => {
        autoPlayPausedRef.current = false;
    };

    const handleManualNav = (index: number) => {
        pauseAutoPlay();
        goToSlide(index);
        window.setTimeout(resumeAutoPlay, AUTO_PLAY_MS);
    };

    if (slides.length === 0) return null;

    const activeSlide = slides[activeIndex];
    const isBirthdayActive =
        activeSlide?.variant === "birthday-today" || activeSlide?.variant === "birthday-soon";

    return (
        <div
            className="relative"
            onMouseEnter={pauseAutoPlay}
            onMouseLeave={resumeAutoPlay}
            onTouchStart={pauseAutoPlay}
            onTouchEnd={resumeAutoPlay}
        >
            <div
                ref={scrollRef}
                className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                aria-roledescription="carousel"
                aria-label="Dashboard highlights"
            >
                {slides.map((slide, index) => (
                    <div
                        key={slide.id}
                        className="flex w-full shrink-0 snap-center snap-always flex-col"
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${index + 1} of ${slides.length}: ${slide.title}`}
                        aria-hidden={activeIndex !== index}
                    >
                        <HeroSlideCard slide={slide} isActive={activeIndex === index} />
                    </div>
                ))}
            </div>

            {slides.length > 1 ? (
                <div className="mt-2.5 flex items-center justify-center gap-1.5">
                    {slides.map((slide, index) => (
                        <button
                            key={slide.id}
                            type="button"
                            onClick={() => handleManualNav(index)}
                            className={`h-2 rounded-full transition-all touch-manipulation ${birthdayDotClass(slide, activeIndex === index)}`}
                            aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                            aria-current={activeIndex === index ? "true" : undefined}
                        />
                    ))}
                </div>
            ) : null}

            {activeIndex > 0 ? (
                <button
                    type="button"
                    onClick={() => handleManualNav(activeIndex - 1)}
                    className={`absolute left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border text-white shadow-lg backdrop-blur-sm transition cursor-pointer sm:flex ${
                        isBirthdayActive
                            ? "border-white/30 bg-black/25 hover:bg-black/40"
                            : "border-white/20 bg-[#04163b]/80 hover:bg-[#0078D4]"
                    }`}
                    aria-label="Previous slide"
                >
                    <ChevronLeft className="h-5 w-5" />
                </button>
            ) : null}
            {activeIndex < slides.length - 1 ? (
                <button
                    type="button"
                    onClick={() => handleManualNav(activeIndex >= slides.length - 1 ? 0 : activeIndex + 1)}
                    className={`absolute right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border text-white shadow-lg backdrop-blur-sm transition cursor-pointer sm:flex ${
                        isBirthdayActive
                            ? "border-white/30 bg-black/25 hover:bg-black/40"
                            : "border-white/20 bg-[#04163b]/80 hover:bg-[#0078D4]"
                    }`}
                    aria-label="Next slide"
                >
                    <ChevronRight className="h-5 w-5" />
                </button>
            ) : null}
        </div>
    );
}

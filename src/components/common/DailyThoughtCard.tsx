"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Quote, Sparkles } from "lucide-react";

type ThoughtData = {
    id: number;
    quote: string;
    author: string;
    category: string;
    date: string;
};

function formatDisplayDate(iso: string): string {
    const parsed = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function DailyThoughtCard({
    compact = false,
    className = "",
}: {
    compact?: boolean;
    className?: string;
}) {
    const [thought, setThought] = useState<ThoughtData | null>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        let active = true;
        fetch("/api/daily-thought", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((data: { thought?: ThoughtData } | null) => {
                if (active && data?.thought) {
                    setThought(data.thought);
                }
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);

    if (!thought) return null;

    const handleCopy = () => {
        if (typeof navigator === "undefined" || !navigator.clipboard) return;
        void navigator.clipboard.writeText(`"${thought.quote}" — ${thought.author}`);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
    };

    return (
        <div
            className={`relative overflow-hidden rounded-[12px] border border-white/15 bg-gradient-to-br from-[#04163b] via-[#072357] to-[#0078D4]/90 text-white shadow-sm ${
                compact ? "p-3.5" : "px-4 py-4 sm:px-6 sm:py-5"
            } ${className}`}
        >
            {/* Ambient glows */}
            <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_12%,rgba(56,189,248,0.28),transparent_52%)]"
                aria-hidden
            />
            <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_92%,rgba(16,232,156,0.12),transparent_48%)]"
                aria-hidden
            />

            {/* Watermark quote icon */}
            <Quote
                className={`pointer-events-none absolute right-4 bottom-2 text-white/[0.06] ${
                    compact ? "h-14 w-14" : "h-20 w-20 sm:h-24 sm:w-24"
                }`}
                aria-hidden
            />

            <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                {/* Top Meta Row */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#38bdf8]/35 bg-[#0078D4]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8] backdrop-blur-xs">
                            <Sparkles className="h-3 w-3" aria-hidden />
                            Thought of the Day
                        </span>
                        <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-white/90">
                            {thought.category}
                        </span>
                        {!compact && thought.date ? (
                            <span className="hidden sm:inline-block text-[11px] font-medium text-white/60">
                                · {formatDisplayDate(thought.date)}
                            </span>
                        ) : null}
                    </div>

                    <button
                        type="button"
                        onClick={handleCopy}
                        title="Copy thought"
                        aria-label="Copy thought of the day"
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white/85 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
                    >
                        {copied ? (
                            <>
                                <Check className="h-3 w-3 text-[#10e89c]" aria-hidden />
                                <span className="text-[#10e89c]">Copied</span>
                            </>
                        ) : (
                            <>
                                <Copy className="h-3 w-3" aria-hidden />
                                <span className={compact ? "hidden" : "hidden sm:inline"}>Copy</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Quote Body */}
                <blockquote
                    className={`border-l-2 border-[#38bdf8]/75 pl-3.5 ${
                        compact ? "space-y-1" : "space-y-1.5"
                    }`}
                >
                    <p
                        className={`font-light leading-relaxed tracking-tight text-white ${
                            compact
                                ? "text-xs sm:text-[13px]"
                                : "text-sm sm:text-lg lg:text-xl"
                        }`}
                    >
                        &ldquo;{thought.quote}&rdquo;
                    </p>
                    <footer className="flex items-center gap-2 pt-0.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#10e89c]" aria-hidden />
                        <cite
                            className={`not-italic font-medium text-white/75 ${
                                compact ? "text-[11px]" : "text-xs sm:text-sm"
                            }`}
                        >
                            {thought.author}
                        </cite>
                    </footer>
                </blockquote>
            </div>
        </div>
    );
}

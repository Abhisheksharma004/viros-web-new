"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import BirthdayWishCard from "@/components/employee-dashboard/BirthdayWishCard";
import DailyThoughtCard from "@/components/common/DailyThoughtCard";
import type { BirthdayWishCardData } from "@/lib/employeeBirthdayCards";

interface WhatsNewItem {
    id: number;
    tag: string;
    tag_color: string;
    title: string;
    description: string;
    link: string;
    link_text: string;
    is_new: boolean | number;
    is_active: boolean | number;
    display_order: number;
}

export default function WhatsNewPanel() {
    const [isOpen, setIsOpen] = useState(false);
    const [items, setItems] = useState<WhatsNewItem[]>([]);
    const [birthdayCards, setBirthdayCards] = useState<BirthdayWishCardData[]>([]);

    useEffect(() => {
        fetch("/api/whats-new")
            .then((r) => r.json())
            .then((data: WhatsNewItem[]) => {
                setItems(Array.isArray(data) ? data.filter((i) => i.is_active) : []);
            })
            .catch(() => {});

        fetch("/api/whats-new/birthdays", { cache: "no-store" })
            .then((r) => {
                if (!r.ok) return { cards: [] as BirthdayWishCardData[] };
                return r.json() as Promise<{ cards: BirthdayWishCardData[] }>;
            })
            .then((data) => {
                setBirthdayCards(Array.isArray(data.cards) ? data.cards : []);
            })
            .catch(() => setBirthdayCards([]));
    }, []);

    const newCount = items.filter((i) => i.is_new).length + birthdayCards.length;

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 z-998 bg-black/40"
                    onClick={() => setIsOpen(false)}
                />
            )}

            <div
                className="fixed z-999 transition-all duration-300"
                style={{
                    right: isOpen ? "min(90vw, 350px)" : "0px",
                    top: "50%",
                    transform: "translateY(-50%)",
                }}
            >
                {newCount > 0 && (
                    <span
                        className="absolute flex items-center justify-center rounded-full text-white font-semibold"
                        style={{
                            background: "#04163b",
                            fontSize: "0.65rem",
                            width: "20px",
                            height: "20px",
                            top: "-7px",
                            left: "-7px",
                            zIndex: 2,
                            boxShadow: "0 0 0 2px #fff",
                        }}
                    >
                        {newCount}
                    </span>
                )}

                <button
                    onClick={() => setIsOpen((prev) => !prev)}
                    className="relative bg-[#0078D4] hover:bg-[#005da6] text-white border border-r-0 border-white/15 shadow-lg transition-colors duration-200 cursor-pointer select-none"
                    style={{
                        writingMode: "vertical-rl",
                        textOrientation: "mixed",
                        padding: "1.1rem 0.55rem",
                        borderRadius: "0 10px 10px 0",
                        fontSize: "0.75rem",
                        fontWeight: 500,
                        letterSpacing: "0.1em",
                        transform: "rotate(180deg)",
                    }}
                    aria-label="Toggle What's New panel"
                >
                    What&apos;s New
                </button>
            </div>

            <div
                className="fixed top-0 right-0 h-[100dvh] z-999 flex flex-col bg-white shadow-2xl border-l border-gray-200 transition-transform duration-300"
                style={{
                    width: "min(90vw, 350px)",
                    transform: isOpen ? "translateX(0)" : "translateX(100%)",
                }}
            >
                <div className="h-[3px] w-full bg-[#0078D4] shrink-0" />
                <div className="flex items-center justify-between px-5 py-4 bg-[#04163b] text-white shrink-0">
                    <div className="flex items-center gap-2.5">
                        <span className="text-white font-light text-lg tracking-tight">
                            What&apos;s New
                        </span>
                        {newCount > 0 && (
                            <span className="flex items-center justify-center rounded-full bg-[#0078D4] text-white font-semibold text-[11px] w-5 h-5">
                                {newCount}
                            </span>
                        )}
                    </div>
                    <button
                        onClick={() => setIsOpen(false)}
                        className="text-white/70 hover:text-white hover:bg-white/10 rounded-full w-8 h-8 flex items-center justify-center transition-colors text-base leading-none cursor-pointer"
                        aria-label="Close panel"
                    >
                        ✕
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain p-4 flex flex-col gap-4">
                    <DailyThoughtCard compact />

                    {birthdayCards.length > 0 ? (
                        <div className="flex flex-col gap-3">
                            {birthdayCards.map((card) => (
                                <BirthdayWishCard key={card.id} {...card} compact />
                            ))}
                        </div>
                    ) : null}

                    {items.length === 0 && birthdayCards.length === 0 && (
                        <p className="text-center text-gray-400 text-sm mt-8">No updates yet.</p>
                    )}

                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="rounded-xl overflow-hidden"
                            style={{
                                border: "1px solid #e5e7eb",
                                boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                            }}
                        >
                            <div
                                className="flex items-center justify-between px-4 py-2"
                                style={{ background: item.tag_color }}
                            >
                                <span className="text-white text-xs font-bold tracking-widest uppercase">
                                    {item.tag}
                                </span>
                                {item.is_new ? (
                                    <span
                                        className="text-xs font-bold rounded-full px-2 py-0.5"
                                        style={{ background: "#f0c040", color: "#0a2a5e" }}
                                    >
                                        NEW
                                    </span>
                                ) : null}
                            </div>

                            <div className="p-4 bg-white">
                                <p className="font-semibold text-gray-800 text-sm mb-1 leading-snug">
                                    {item.title}
                                </p>
                                <p className="text-gray-500 text-xs mb-3 leading-relaxed">
                                    {item.description}
                                </p>
                                <Link
                                    href={item.link}
                                    onClick={() => setIsOpen(false)}
                                    className="inline-block text-xs font-bold px-4 py-1.5 rounded-full transition-all hover:opacity-90"
                                    style={{ background: item.tag_color, color: "#ffffff" }}
                                >
                                    {item.link_text} →
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>

                <div
                    className="px-5 py-3 text-center"
                    style={{ borderTop: "1px solid #e5e7eb" }}
                >
                    <p className="text-gray-400 text-xs">
                        © {new Date().getFullYear()} VIROS — Latest Updates
                    </p>
                </div>
            </div>
        </>
    );
}

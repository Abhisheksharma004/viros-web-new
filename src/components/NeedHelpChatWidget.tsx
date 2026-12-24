"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { MessageSquare, Send, X, Phone } from "lucide-react";

interface ChatMessage {
    id: string;
    sender: "bot" | "user";
    text: string;
    link?: { label: string; href: string };
    showCallbackForm?: boolean;
}

const quickTopics = [
    "Barcode Printers",
    "Barcode Scanners",
    "Labels & Ribbons",
    "AMC & Warranty",
    "Request a Quote",
];

function getAssistantReply(userText: string): Omit<ChatMessage, "id" | "sender"> {
    const q = userText.toLowerCase();

    if (q.includes("printer") || q.includes("zebra") || q.includes("tsc") || q.includes("sato") || q.includes("honeywell")) {
        return {
            text: "We supply industrial, desktop, and mobile barcode printers from Zebra, Honeywell, TSC, and Sato with full OEM warranty. You can browse models or request a bulk quote:",
            link: { label: "Explore Barcode Printers ›", href: "/products" },
        };
    }

    if (q.includes("scanner") || q.includes("rfid") || q.includes("mobile computer") || q.includes("wms")) {
        return {
            text: "We offer 1D/2D handheld & rugged barcode scanners, Android mobile computers, UHF RFID readers, and WMS integration tailored for warehouses and factories.",
            link: { label: "View Solutions & Services ›", href: "/services" },
        };
    }

    if (q.includes("label") || q.includes("ribbon") || q.includes("consumable") || q.includes("tag")) {
        return {
            text: "We manufacture custom-sized thermal transfer & direct thermal labels, wax/resin ribbons, and tamper-evident asset tags for all industrial printers.",
            link: { label: "Browse Consumables ›", href: "/products" },
        };
    }

    if (q.includes("amc") || q.includes("warranty") || q.includes("repair") || q.includes("support") || q.includes("service")) {
        return {
            text: "Our engineering team provides nationwide on-site installation, printhead/roller repair, and Annual Maintenance Contracts (AMC). Check your coverage or raise a request here:",
            link: { label: "Check Warranty & AMC ›", href: "/warranty" },
        };
    }

    if (q.includes("quote") || q.includes("price") || q.includes("cost") || q.includes("buy") || q.includes("call") || q.includes("sales") || q.includes("contact")) {
        return {
            text: "Sure! Share your details below and our sales engineer will reach out shortly with pricing and availability:",
            showCallbackForm: true,
        };
    }

    return {
        text: "Thanks for your message! I can help with Barcode Printers, Scanners, Labels & Ribbons, AMC/Warranty, or connect you with our team for a custom quote.",
        showCallbackForm: true,
    };
}

export default function NeedHelpChatWidget() {
    const [isOpen, setIsOpen] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const [supportPhone, setSupportPhone] = useState("+917290969141");
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: "welcome",
            sender: "bot",
            text: "Hi! Welcome to VIROS Support. Ask me anything about barcode printers, scanners, labels, RFID, or AMC support.",
        },
    ]);

    // Inline callback lead form state
    const [leadName, setLeadName] = useState("");
    const [leadContact, setLeadContact] = useState("");
    const [leadSubmitting, setLeadSubmitting] = useState(false);
    const [leadSent, setLeadSent] = useState(false);

    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (typeof window === "undefined") return;

        try {
            if (sessionStorage.getItem("viros_chat_unlocked") === "true") {
                setIsVisible(true);
                return;
            }
        } catch {
            // ignore
        }

        const unlock = () => {
            setIsVisible(true);
            try {
                sessionStorage.setItem("viros_chat_unlocked", "true");
            } catch {
                // ignore
            }
        };

        // Show after 6 seconds OR 20% scroll
        const timer = setTimeout(unlock, 6000);
        const handleScroll = () => {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? window.scrollY / docHeight : 0;
            if (pct >= 0.2 || window.scrollY >= 220) {
                unlock();
            }
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            clearTimeout(timer);
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isOpen, leadSent]);

    const cleanPhoneDigits = supportPhone.replace(/[^\d]/g, "");
    const telHref = supportPhone ? `tel:${supportPhone.replace(/[^+\d]/g, "")}` : "";
    const whatsappHref = cleanPhoneDigits
        ? `https://wa.me/${cleanPhoneDigits}?text=${encodeURIComponent("Hi VIROS team, I need assistance with AIDC solutions.")}`
        : "";

    const sendUserMessage = (text: string) => {
        const trimmed = text.trim();
        if (!trimmed) return;

        const userMsg: ChatMessage = {
            id: `u-${Date.now()}`,
            sender: "user",
            text: trimmed,
        };
        const replyData = getAssistantReply(trimmed);
        const botMsg: ChatMessage = {
            id: `b-${Date.now() + 1}`,
            sender: "bot",
            ...replyData,
        };

        setMessages((prev) => [...prev, userMsg, botMsg]);
        setInput("");
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        sendUserMessage(input);
    };

    const handleLeadSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!leadName.trim() || !leadContact.trim()) return;

        setLeadSubmitting(true);
        const isEmail = leadContact.includes("@");
        const chatTranscript = messages
            .filter((m) => m.sender === "user")
            .map((m) => m.text)
            .join(" | ");

        try {
            const response = await fetch("/api/inquiry", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: leadName.trim(),
                    email: isEmail ? leadContact.trim() : "chat-lead@virosentrepreneurs.com",
                    phone: isEmail ? "Not provided" : leadContact.trim(),
                    company: null,
                    message: chatTranscript || "Callback requested from live chat widget",
                    source: "lets_chat_widget",
                    subject: `Live Chat Request from ${leadName.trim()}`,
                }),
            });

            if (response.ok) {
                setLeadSent(true);
                setLeadName("");
                setLeadContact("");
                setMessages((prev) => [
                    ...prev,
                    {
                        id: `b-done-${Date.now()}`,
                        sender: "bot",
                        text: "Thank you! Your request has been sent to our team — a specialist will contact you shortly.",
                    },
                ]);
            }
        } catch {
            // Keep form available if network fails
        } finally {
            setLeadSubmitting(false);
        }
    };

    return (
        <>
            {/* Interactive Conversational Chat Drawer */}
            {isOpen && (
                <div className="fixed bottom-[76px] right-3 sm:bottom-24 sm:right-6 z-[1005] w-[calc(100vw-1.5rem)] sm:w-[360px] h-[min(500px,calc(100dvh-100px))] flex flex-col bg-white rounded-[18px] shadow-2xl border border-gray-200 overflow-hidden animate-slideUp">
                    {/* Header */}
                    <div className="bg-[#0078D4] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-white/80 shrink-0 bg-white">
                                <Image
                                    src="/support-avatar.jpg"
                                    alt="VIROS Support Specialist"
                                    fill
                                    className="object-cover"
                                />
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <h3 className="text-sm font-medium leading-tight">VIROS Support</h3>
                                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                </div>
                                <p className="text-[11px] text-white/80">Online &bull; Ask us anything</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            {telHref && (
                                <a
                                    href={telHref}
                                    title="Call Support"
                                    className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
                                >
                                    <Phone className="w-4 h-4" />
                                </a>
                            )}
                            {whatsappHref && (
                                <a
                                    href={whatsappHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Chat on WhatsApp"
                                    className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
                                >
                                    <MessageSquare className="w-4 h-4" />
                                </a>
                            )}
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="p-1.5 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors cursor-pointer"
                                aria-label="Close chat"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Message Thread */}
                    <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-3 bg-[#f8f9fb]">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-[14px] px-3.5 py-2.5 text-xs leading-relaxed ${msg.sender === "user"
                                        ? "bg-[#0078D4] text-white rounded-br-xs"
                                        : "bg-white text-[#1a1a1a] border border-gray-200/80 rounded-bl-xs shadow-2xs"
                                        }`}
                                >
                                    <p>{msg.text}</p>
                                    {msg.link && (
                                        <Link
                                            href={msg.link.href}
                                            onClick={() => setIsOpen(false)}
                                            className="inline-block mt-2 font-semibold text-[#0078D4] hover:underline"
                                        >
                                            {msg.link.label}
                                        </Link>
                                    )}
                                </div>

                                {/* Inline Callback Form inside chat when user asks for quote/sales */}
                                {msg.showCallbackForm && !leadSent && (
                                    <form
                                        onSubmit={handleLeadSubmit}
                                        className="mt-2 w-[88%] bg-white border border-gray-200 rounded-[12px] p-3 space-y-2 shadow-2xs"
                                    >
                                        <input
                                            type="text"
                                            value={leadName}
                                            onChange={(e) => setLeadName(e.target.value)}
                                            required
                                            disabled={leadSubmitting}
                                            placeholder="Your name *"
                                            className="w-full px-2.5 py-1.5 rounded-md border border-gray-300 text-xs focus:border-[#0078D4] outline-none"
                                        />
                                        <input
                                            type="text"
                                            value={leadContact}
                                            onChange={(e) => setLeadContact(e.target.value)}
                                            required
                                            disabled={leadSubmitting}
                                            placeholder="Phone or Email *"
                                            className="w-full px-2.5 py-1.5 rounded-md border border-gray-300 text-xs focus:border-[#0078D4] outline-none"
                                        />
                                        <button
                                            type="submit"
                                            disabled={leadSubmitting}
                                            className="w-full py-1.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium rounded-full transition-colors disabled:opacity-50 cursor-pointer"
                                        >
                                            {leadSubmitting ? "Sending..." : "Request Callback"}
                                        </button>
                                    </form>
                                )}
                            </div>
                        ))}

                        {/* Quick Topic Suggestions */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {quickTopics.map((topic) => (
                                <button
                                    key={topic}
                                    type="button"
                                    onClick={() => sendUserMessage(topic)}
                                    className="px-2.5 py-1 rounded-full bg-white border border-gray-200 hover:border-[#0078D4] hover:text-[#0078D4] text-[11px] text-[#424242] transition-colors cursor-pointer"
                                >
                                    {topic}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Chat Input Bar */}
                    <form
                        onSubmit={handleFormSubmit}
                        className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-2 shrink-0"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type your message..."
                            className="flex-1 min-w-0 px-3 py-2 rounded-full border border-gray-300 text-xs focus:border-[#0078D4] outline-none"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim()}
                            aria-label="Send message"
                            className="w-9 h-9 rounded-full bg-[#0078D4] hover:bg-[#106ebe] disabled:bg-gray-300 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </form>
                </div>
            )}

            {/* Microsoft-Style Floating "Need help? Let's chat" Button (Revealed after 6s or 20% scroll) */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-label="Need help? Let's chat"
                tabIndex={isVisible ? 0 : -1}
                className={`group fixed bottom-3.5 right-3.5 sm:bottom-6 sm:right-6 z-50 bg-[#0078D4] hover:bg-[#106ebe] text-white rounded-[16px] shadow-[0_10px_28px_rgba(0,120,212,0.38)] px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2.5 sm:gap-3 transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] cursor-pointer overflow-visible ${isVisible
                    ? `opacity-100 translate-y-0 pointer-events-auto ${!isOpen ? "animate-float-gentle" : ""}`
                    : "opacity-0 translate-y-4 pointer-events-none"
                    }`}
            >
                {/* Avatar with Pulsing Radar Ring, Double Border & Animated Chat Bubble */}
                <div className="relative shrink-0">
                    {!isOpen && (
                        <span className="absolute inset-0 rounded-full bg-white/35 animate-ping pointer-events-none" style={{ animationDuration: "2.6s" }} />
                    )}
                    <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white ring-2 ring-white/90 ring-offset-2 ring-offset-[#0078D4] overflow-hidden">
                        <Image
                            src="/support-avatar.jpg"
                            alt="Support Specialist"
                            fill
                            className="object-cover"
                        />
                    </div>
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white text-[#0078D4] shadow-sm flex items-center justify-center animate-chat-nudge">
                        <MessageSquare className="w-3 h-3 fill-[#0078D4]" />
                    </span>
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0078D4]" />
                </div>

                {/* Two-Line Text */}
                <div className="text-left leading-tight pr-0.5">
                    <div className="text-xs sm:text-[13px] font-normal text-white/95">Need help?</div>
                    <div className="text-xs sm:text-[13px] font-medium text-white">Let&apos;s chat</div>
                </div>
            </button>
        </>
    );
}

"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import FeedbackPopup from "./FeedbackPopup";

export default function FeedbackButton() {
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
        if (typeof window === "undefined") return;

        try {
            if (sessionStorage.getItem("viros_feedback_unlocked") === "true") {
                setIsVisible(true);
                return;
            }

            // Track visited pages in session; unlock on 2nd page visit
            const raw = sessionStorage.getItem("viros_visited_paths");
            const visited: string[] = raw ? JSON.parse(raw) : [];
            if (pathname && !visited.includes(pathname)) {
                visited.push(pathname);
                sessionStorage.setItem("viros_visited_paths", JSON.stringify(visited));
            }
            if (visited.length >= 2) {
                sessionStorage.setItem("viros_feedback_unlocked", "true");
                setIsVisible(true);
                return;
            }
        } catch {
            // ignore storage errors
        }

        const unlock = () => {
            setIsVisible(true);
            try {
                sessionStorage.setItem("viros_feedback_unlocked", "true");
            } catch {
                // ignore
            }
        };

        const handleScroll = () => {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? window.scrollY / docHeight : 0;
            if (pct >= 0.35 || window.scrollY >= 400) {
                unlock();
            }
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [pathname]);

    return (
        <>
            {/* Feedback Button - Fixed Bottom Left (Revealed after engagement) */}
            <button
                onClick={() => setIsPopupOpen(true)}
                className={`fixed bottom-3.5 left-3.5 sm:bottom-6 sm:left-6 z-50 group cursor-pointer transition-all duration-300 ${isVisible
                    ? "opacity-100 translate-y-0 pointer-events-auto"
                    : "opacity-0 translate-y-4 pointer-events-none"
                    }`}
                aria-label="Send Feedback"
                tabIndex={isVisible ? 0 : -1}
            >
                <div className="flex items-center justify-center gap-2 bg-[#0078D4] hover:bg-[#005da6] active:scale-95 text-white min-w-[44px] min-h-[44px] p-2.5 sm:px-4 sm:py-2.5 rounded-full shadow-lg border border-white/15 transition-all duration-200">
                    {/* Icon */}
                    <svg 
                        className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                    >
                        <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth={1.8} 
                            d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" 
                        />
                    </svg>
                    {/* Text */}
                    <span className="hidden sm:inline font-medium text-sm whitespace-nowrap">
                        Feedback
                    </span>
                </div>
            </button>

            {/* Feedback Popup */}
            <FeedbackPopup 
                isOpen={isPopupOpen}
                onClose={() => setIsPopupOpen(false)}
            />
        </>
    );
}

"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useCookieConsent } from "@/context/CookieContext";

export default function CookieConsentBanner() {
  const { isBannerOpen, acceptAllCookies, declineNonEssentialCookies, openPreferencesModal } = useCookieConsent();

  if (!isBannerOpen) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie Consent Banner"
      className="fixed bottom-0 inset-x-0 z-[1006] transition-transform duration-300"
    >
      <div className="bg-white/98 backdrop-blur-xl text-[#1a1a1a] border-t border-gray-200 shadow-[0_-10px_35px_rgba(4,22,59,0.12)]">
        {/* Top Blue Accent Hairline */}
        <div className="h-[2.5px] w-full bg-[#0078D4]" />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5 lg:gap-8">
            {/* Left Copy Block */}
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="hidden xs:flex w-9 h-9 rounded-[10px] bg-[#0078D4]/10 text-[#0078D4] items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-medium text-black leading-snug">
                  We Value Your Privacy
                </h3>
                <p className="text-xs font-light text-[#424242] mt-0.5 leading-relaxed">
                  We use cookies and similar technologies to ensure essential portal security, analyze traffic, and personalize enterprise content. Read our{" "}
                  <Link href="/cookie-policy" className="text-[#0078D4] font-medium hover:underline">
                    Cookie Policy
                  </Link>{" "}
                  for details.
                </p>
              </div>
            </div>

            {/* Right Actions Bar */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openPreferencesModal}
                className="min-h-[38px] px-3 py-1.5 text-xs sm:text-[13px] font-medium text-[#0078D4] hover:bg-[#0078D4]/8 rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                Manage preferences
              </button>

              <button
                type="button"
                onClick={declineNonEssentialCookies}
                className="flex-1 sm:flex-none min-h-[38px] px-4 py-1.5 text-xs sm:text-[13px] font-medium rounded-full bg-[#F5F5F7] hover:bg-gray-200 text-[#1a1a1a] border border-gray-200/90 transition-colors cursor-pointer whitespace-nowrap"
              >
                Essential Only
              </button>

              <button
                type="button"
                onClick={acceptAllCookies}
                className="flex-1 sm:flex-none min-h-[38px] px-5 py-1.5 text-xs sm:text-[13px] font-medium rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white transition-all cursor-pointer whitespace-nowrap"
              >
                Accept All
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { useCookieConsent } from "@/context/CookieContext";

export default function CookiePreferencesModal() {
  const {
    isModalOpen,
    closePreferencesModal,
    preferences,
    savePreferences,
    acceptAllCookies,
    declineNonEssentialCookies,
  } = useCookieConsent();

  const [analytics, setAnalytics] = useState(preferences.analytics);
  const [functional, setFunctional] = useState(preferences.functional);
  const [marketing, setMarketing] = useState(preferences.marketing);

  useEffect(() => {
    setAnalytics(preferences.analytics);
    setFunctional(preferences.functional);
    setMarketing(preferences.marketing);
  }, [preferences, isModalOpen]);

  if (!isModalOpen) return null;

  const handleSave = () => {
    savePreferences({
      analytics,
      functional,
      marketing,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[1010] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#04163b]/60 backdrop-blur-xs transition-opacity animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cookie-modal-title"
      onClick={closePreferencesModal}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-t-2xl sm:rounded-[20px] shadow-2xl border border-gray-200 max-w-2xl w-full max-h-[92dvh] flex flex-col overflow-hidden animate-slideUp"
      >
        <div className="h-[3px] w-full bg-[#0078D4] shrink-0" />

        {/* Light Surface Header */}
        <div className="bg-[#F5F5F7] border-b border-gray-200/80 px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="cookie-modal-title" className="text-base sm:text-lg font-medium text-black truncate">
                Cookie Preferences
              </h2>
              <p className="text-[11px] sm:text-xs text-[#616161] truncate">
                VIROS Privacy Management Center
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closePreferencesModal}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-full hover:bg-gray-200/70 flex items-center justify-center text-[#616161] hover:text-black transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 flex-1 text-[#262626]">
          <p className="text-xs sm:text-sm font-light leading-relaxed text-[#424242]">
            Customize your cookie settings below. Essential cookies are required for authentication, security, and navigation. Learn more in our{" "}
            <Link
              href="/cookie-policy"
              onClick={closePreferencesModal}
              className="text-[#0078D4] font-medium hover:underline"
            >
              Cookie Policy
            </Link>
            .
          </p>

          <div className="space-y-3">
            {/* Category 1: Strictly Necessary */}
            <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/80 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-medium text-black text-sm sm:text-base">
                    1. Strictly Necessary Cookies
                  </h4>
                  <span className="px-2 py-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-100 rounded-full uppercase tracking-wider">
                    Always Active
                  </span>
                </div>
                <p className="text-xs font-light text-[#424242] leading-relaxed">
                  Required for core platform sessions, security protection, and system stability. Cannot be disabled.
                </p>
              </div>
              <div className="relative inline-flex items-center cursor-not-allowed shrink-0 mt-1">
                <input type="checkbox" checked disabled readOnly className="sr-only peer" />
                <div className="w-11 h-6 bg-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" />
              </div>
            </div>

            {/* Category 2: Analytics & Performance */}
            <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/80 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h4 className="font-medium text-black text-sm sm:text-base">
                  2. Analytics &amp; Performance Cookies
                </h4>
                <p className="text-xs font-light text-[#424242] leading-relaxed">
                  Help us understand how visitors interact with pages, count traffic, and improve navigation speed.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0078D4]" />
              </label>
            </div>

            {/* Category 3: Functional & Preferences */}
            <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/80 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h4 className="font-medium text-black text-sm sm:text-base">
                  3. Functional &amp; Preference Cookies
                </h4>
                <p className="text-xs font-light text-[#424242] leading-relaxed">
                  Remember your inquiry preferences, layout settings, and feedback state across sessions.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input
                  type="checkbox"
                  checked={functional}
                  onChange={(e) => setFunctional(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0078D4]" />
              </label>
            </div>

            {/* Category 4: Marketing & Targeting */}
            <div className="p-4 rounded-[14px] bg-[#F5F5F7] border border-gray-200/80 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h4 className="font-medium text-black text-sm sm:text-base">
                  4. Marketing &amp; Targeting Cookies
                </h4>
                <p className="text-xs font-light text-[#424242] leading-relaxed">
                  Used to deliver relevant promotions and tailor AIDC &amp; enterprise IT hardware updates.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0078D4]" />
              </label>
            </div>
          </div>
        </div>

        {/* Footer Pill Actions */}
        <div className="px-4 sm:px-6 py-4 bg-[#F5F5F7] border-t border-gray-200 flex flex-col xs:flex-row sm:flex-wrap items-stretch xs:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={declineNonEssentialCookies}
              className="flex-1 xs:flex-none min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-full bg-white hover:bg-gray-100 text-[#1a1a1a] border border-gray-300 transition-colors cursor-pointer"
            >
              Reject Optional
            </button>
            <button
              type="button"
              onClick={acceptAllCookies}
              className="flex-1 xs:flex-none min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-full bg-[#04163b] hover:bg-[#0b2a66] text-white transition-colors cursor-pointer"
            >
              Accept All
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="min-h-[40px] px-6 py-2 text-xs sm:text-sm font-medium rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white transition-all cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
